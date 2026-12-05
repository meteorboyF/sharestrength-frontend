import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Banknote, Clock, Briefcase, Star, Play, Pause, Square, MessageCircle, MapPin, Search, Sparkles,
    Inbox, ClipboardList, UserCircle, ShieldCheck, ArrowRight, CalendarClock, Users, BadgeCheck,
} from 'lucide-react';
import api from '../services/api';
import authService from '../services/authService';
import {
    Button, Card, CardHeader, PageHeader, StatCard, StatusBadge, Avatar, Badge, EmptyState, Modal, Skeleton,
    inputCls, money, notify, confirmDialog,
} from '../components/ui';

const fmtClock = (total) => [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60].map(n => String(n).padStart(2, '0')).join(':');

const useElapsed = (startTime, accumulatedSeconds, isRunning) => {
    const calc = () => (accumulatedSeconds || 0) + (isRunning && startTime ? Math.max(0, Math.floor((Date.now() - startTime) / 1000)) : 0);
    const [secs, setSecs] = useState(calc);
    useEffect(() => {
        setSecs(calc());
        if (!isRunning) return;
        const id = setInterval(() => setSecs(calc()), 1000);
        return () => clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [startTime, accumulatedSeconds, isRunning]);
    return secs;
};

const ActiveJob = ({ job, busy, onStart, onPause, onResume, onEnd, onMessage }) => {
    const running = job.status === 'in_progress';
    const secs = useElapsed(job.start_time, job.accumulated_seconds, running);
    const billable = Math.max(0.5, Math.ceil((secs / 3600) * 2) / 2);
    return (
        <div className={`rounded-2xl border p-5 transition ${running ? 'border-primary-200 bg-gradient-to-br from-primary-50 to-white' : 'border-slate-200 bg-white'}`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-neutral-darkest">{job.title}</h3><StatusBadge status={job.status} /></div>
                    <div className="mt-2 flex items-center gap-2">
                        <Avatar src={job.user_photo} name={job.user_name} size="sm" />
                        <p className="text-sm text-neutral-medium">for <span className="font-semibold text-neutral-dark">{job.user_name}</span></p>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-medium">
                        {job.location && <span className="inline-flex items-center gap-1"><MapPin size={12} />{job.location}</span>}
                        {job.rate && <span className="inline-flex items-center gap-1"><Banknote size={12} />{money(job.rate)}/hr</span>}
                    </div>
                </div>
                {job.status !== 'accepted' && (
                    <div className="rounded-xl bg-white px-4 py-3 text-center shadow-soft ring-1 ring-slate-100">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-medium">{running ? 'Running' : 'Paused'}</p>
                        <p className={`font-mono text-2xl font-bold tabular-nums ${running ? 'text-primary' : 'text-amber-600'}`}>{fmtClock(secs)}</p>
                        {job.rate && <p className="text-xs text-neutral-medium">≈ {money(billable * job.rate)} so far</p>}
                    </div>
                )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                {job.status === 'accepted' && <Button size="sm" variant="success" icon={Play} loading={busy === job.id} onClick={() => onStart(job)}>Start task</Button>}
                {running && <Button size="sm" variant="secondary" icon={Pause} loading={busy === job.id} onClick={() => onPause(job)}>Pause</Button>}
                {job.status === 'paused' && <Button size="sm" icon={Play} loading={busy === job.id} onClick={() => onResume(job)}>Resume</Button>}
                {(running || job.status === 'paused') && <Button size="sm" variant="danger-soft" icon={Square} onClick={() => onEnd(job, secs)}>Finish</Button>}
                <Button size="sm" variant="ghost" icon={MessageCircle} onClick={() => onMessage(job)}>Message</Button>
                {job.user_id && <Link to={`/user/${job.user_id}`} className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"><ShieldCheck size={13} />Profile & emergency contacts</Link>}
            </div>
        </div>
    );
};

const HelpMateDashboard = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [availableTasks, setAvailableTasks] = useState([]);
    const [appliedJobs, setAppliedJobs] = useState([]);
    const [offers, setOffers] = useState([]);
    const [activeJobs, setActiveJobs] = useState([]);
    const [payments, setPayments] = useState([]);
    const [user, setUser] = useState(() => {
        const u = authService.getCurrentUser() || { name: 'HelpMate' };
        return { ...u, skills: u.skills ? String(u.skills).split(',').map(s => s.trim()) : [] };
    });
    const [selectedTask, setSelectedTask] = useState(null);
    const [busy, setBusy] = useState(null);
    const [q, setQ] = useState('');
    const [matchOnly, setMatchOnly] = useState(false);

    const loadDashboardData = async () => {
        try {
            const [tasksRes, appsRes] = await Promise.all([api.get('/tasks'), api.get('/applications')]);
            const allTasks = tasksRes.data;
            const myApps = appsRes.data;
            const currentUserId = authService.getCurrentUser()?.id;

            setAppliedJobs(myApps.map(app => ({
                id: app.id, task_id: app.task_id, title: app.task?.title || 'Unknown Task',
                user_name: app.task?.creator?.name || 'Unknown User', status: app.status, budget: app.task?.budget,
            })));

            const appliedTaskIds = new Set(myApps.map(app => app.task_id));
            setAvailableTasks(allTasks
                .filter(t => t.status === 'open' && !appliedTaskIds.has(t.task_id || t.id))
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .map(t => ({
                    ...t, id: t.task_id || t.id, user_id: t.created_by || t.creator?.id, user_name: t.creator?.name || 'Unknown User',
                    user_photo: t.creator?.profile_photo, skill: t.skill_required,
                })));

            setOffers(allTasks.filter(t => t.status === 'requested' && t.caregiver_id == currentUserId).map(t => ({
                id: t.id, title: t.title, description: t.description, location: t.location, urgency: t.urgency,
                user_name: t.creator?.name || 'User', user_photo: t.creator?.profile_photo, hourly_rate: t.budget || t.hourly_rate || 0, status: t.status,
            })));

            setActiveJobs(allTasks
                .filter(t => ['accepted', 'in_progress', 'paused'].includes(t.status) && t.caregiver_id == currentUserId)
                .map(t => ({
                    id: t.task_id || t.id, title: t.title, user_id: t.creator?.id || t.created_by, user_name: t.creator?.name || 'User',
                    user_photo: t.creator?.profile_photo, location: t.location, rate: t.budget,
                    start_time: t.started_at ? new Date(t.started_at).getTime() : null, accumulated_seconds: t.accumulated_seconds || 0, status: t.status,
                })));
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    };

    const fetchPayments = async () => {
        try {
            const res = await api.get('/payments');
            setPayments(res.data);
        } catch (error) {
            console.error('Error loading payments:', error);
        }
    };

    useEffect(() => {
        const init = async () => {
            try {
                const res = await api.get('/me');
                localStorage.setItem('user', JSON.stringify(res.data));
                setUser({ ...res.data, skills: res.data.skills ? String(res.data.skills).split(',').map(s => s.trim()) : [] });
            } catch (e) { console.error(e); }
            await Promise.all([loadDashboardData(), fetchPayments()]);
            setLoading(false);
        };
        init();
        const onStorage = (e) => { if (e.key === 'token' && e.oldValue !== e.newValue) window.location.reload(); };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    const act = async (job, path, success) => {
        setBusy(job.id);
        try {
            await api.put(`/tasks/${job.id}/${path}`);
            if (success) notify.success(success);
            await loadDashboardData();
        } catch (e) {
            notify.error(`Failed to ${path} task: ` + (e.response?.data?.message || e.message));
        } finally {
            setBusy(null);
        }
    };

    const handleEnd = async (job, secs) => {
        const hrs = Math.max(0.5, Math.ceil((secs / 3600) * 2) / 2);
        const ok = await confirmDialog({
            title: 'Finish this task?',
            message: `Time worked: ${fmtClock(secs)}. ${job.user_name} will be billed for ${hrs} hr${hrs === 1 ? '' : 's'}${job.rate ? ` (${money(hrs * job.rate)})` : ''}.`,
            confirmLabel: 'Finish & request payment',
        });
        if (!ok) return;
        await act(job, 'complete', 'Task completed! Payment has been requested.');
        fetchPayments();
    };

    const handleOfferAction = async (offer, action) => {
        if (action === 'accept') {
            setBusy(offer.id);
            try {
                await api.put(`/tasks/${offer.id}/accept`);
                notify.success(`Offer accepted. ${offer.user_name} has been notified.`);
                loadDashboardData();
            } catch (e) {
                notify.error('Failed to accept offer: ' + (e.response?.data?.message || e.message));
            } finally {
                setBusy(null);
            }
        } else {
            const ok = await confirmDialog({ title: 'Decline this offer?', message: `${offer.user_name} will be able to hire someone else.`, confirmLabel: 'Decline', tone: 'danger' });
            if (!ok) return;
            setOffers(offers.filter(o => o.id !== offer.id));
            notify.info('Offer declined.');
        }
    };

    const confirmApply = async () => {
        if (!selectedTask) return;
        setBusy('apply');
        try {
            await api.post('/applications', { task_id: selectedTask.id });
            setAvailableTasks(availableTasks.filter(t => t.id !== selectedTask.id));
            notify.success(`Applied to “${selectedTask.title}”. We'll let you know when ${selectedTask.user_name.split(' ')[0]} responds.`);
            loadDashboardData();
        } catch (err) {
            notify.error('Failed to apply: ' + (err.response?.data?.message || err.message));
        } finally {
            setBusy(null);
            setSelectedTask(null);
        }
    };

    const message = async (job) => {
        try {
            const res = await api.post('/conversations/get-or-create', { other_user_id: job.user_id, other_user_type: 'user', task_id: job.id });
            navigate(`/messages/${res.data.id}`);
        } catch {
            notify.error('Could not start chat. Please try again.');
        }
    };

    const mySkills = useMemo(() => (user.skills || []).map(s => s.toLowerCase()), [user.skills]);
    const isMatch = (t) => {
        const req = [t.skill, ...(t.required_skills || [])].filter(Boolean).map(s => s.toLowerCase());
        return req.some(r => mySkills.some(s => s.includes(r) || r.includes(s)));
    };
    const tasksShown = availableTasks
        .filter(t => !matchOnly || isMatch(t))
        .filter(t => !q || `${t.title} ${t.description} ${t.location} ${t.skill}`.toLowerCase().includes(q.toLowerCase()));

    const paidList = payments.filter(p => p.status === 'paid');
    const totalEarned = paidList.reduce((s, p) => s + Number(p.amount || 0), 0);
    const pendingPayout = payments.filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.amount || 0), 0);
    const pendingApps = appliedJobs.filter(a => a.status === 'pending').length;

    return (
        <>
            <PageHeader
                eyebrow="HelpMate workspace"
                title={`Welcome back, ${(user.name || '').split(' ')[0]}`}
                subtitle={offers.length ? `You have ${offers.length} new offer${offers.length > 1 ? 's' : ''} waiting for you.` : 'Find new tasks and manage your active jobs.'}
                actions={<>
                    <Button variant="secondary" icon={UserCircle} to="/my-profile">Edit profile</Button>
                    <Button icon={Banknote} to="/my-earnings">Earnings</Button>
                </>}
            />

            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Total earned" value={loading ? '–' : money(totalEarned)} icon={Banknote} tone="green" hint={`${paidList.length} paid job${paidList.length === 1 ? '' : 's'}`} to="/my-earnings" />
                <StatCard label="Pending payout" value={loading ? '–' : money(pendingPayout)} icon={Clock} tone="amber" hint="Awaiting client confirmation" />
                <StatCard label="Active jobs" value={loading ? '–' : activeJobs.length} icon={Briefcase} tone="violet" hint={`${pendingApps} application${pendingApps === 1 ? '' : 's'} pending`} />
                <StatCard label="Your rating" value={user.rating ? Number(user.rating).toFixed(1) : 'New'} icon={Star} tone="blue" hint={user.completed_jobs ? `${user.completed_jobs} jobs completed` : 'Complete jobs to earn reviews'} />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    {offers.length > 0 && (
                        <section aria-labelledby="offers-h">
                            <h2 id="offers-h" className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-700"><Sparkles size={16} />New offers for you</h2>
                            <div className="space-y-3">
                                {offers.map(offer => (
                                    <div key={offer.id} className="rounded-2xl bg-gradient-to-r from-emerald-400 to-primary-light p-[2px] shadow-lift">
                                        <div className="rounded-[14px] bg-white p-5">
                                            <div className="flex items-start gap-3">
                                                <Avatar src={offer.user_photo} name={offer.user_name} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm text-neutral-medium"><span className="font-semibold text-neutral-darkest">{offer.user_name}</span> wants to hire you directly</p>
                                                    <h3 className="mt-0.5 text-lg font-bold text-neutral-darkest">{offer.title}</h3>
                                                    {offer.description && <p className="mt-1 line-clamp-2 text-sm text-neutral-medium">{offer.description}</p>}
                                                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-medium">
                                                        {offer.location && <span className="inline-flex items-center gap-1"><MapPin size={12} />{offer.location}</span>}
                                                        {offer.urgency && <span className="inline-flex items-center gap-1"><Clock size={12} />{offer.urgency} urgency</span>}
                                                    </div>
                                                </div>
                                                <p className="text-right"><span className="block text-2xl font-extrabold text-neutral-darkest">{money(offer.hourly_rate)}</span><span className="text-xs text-neutral-medium">per hour</span></p>
                                            </div>
                                            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-4">
                                                <Button size="sm" variant="ghost" onClick={() => handleOfferAction(offer, 'reject')}>Decline</Button>
                                                <Button size="sm" variant="success" loading={busy === offer.id} onClick={() => handleOfferAction(offer, 'accept')}>Accept offer</Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    <Card>
                        <CardHeader title="Active jobs" subtitle="Start, pause and finish. Billing is calculated automatically." icon={Briefcase} />
                        {loading ? <Skeleton className="h-36" /> : activeJobs.length === 0 ? (
                            <EmptyState compact icon={Briefcase} title="No active jobs" description="Accepted jobs appear here with a live timer." />
                        ) : (
                            <div className="space-y-4">
                                {activeJobs.map(job => (
                                    <ActiveJob key={job.id} job={job} busy={busy}
                                        onStart={(j) => act(j, 'start', 'Timer started. Good luck!')}
                                        onPause={(j) => act(j, 'pause', 'Timer paused.')}
                                        onResume={(j) => act(j, 'resume', 'Timer resumed.')}
                                        onEnd={handleEnd} onMessage={message} />
                                ))}
                            </div>
                        )}
                    </Card>

                    <Card>
                        <CardHeader title="Available tasks" subtitle={`${tasksShown.length} open request${tasksShown.length === 1 ? '' : 's'} you can apply to`} icon={Inbox} />
                        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
                            <div className="relative flex-1">
                                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input type="search" aria-label="Search tasks" placeholder="Search by title, area or skill…" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} py-2 pl-10`} />
                            </div>
                            <button onClick={() => setMatchOnly(m => !m)} aria-pressed={matchOnly}
                                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${matchOnly ? 'border-primary bg-primary text-white shadow-glow' : 'border-slate-200 bg-white text-neutral-dark hover:bg-slate-50'}`}>
                                <Sparkles size={16} /> Matches my skills
                            </button>
                        </div>
                        {loading ? (
                            <div className="space-y-3">{[0, 1].map(i => <Skeleton key={i} className="h-36" />)}</div>
                        ) : tasksShown.length === 0 ? (
                            <EmptyState compact icon={Inbox} title="No tasks match right now" description="New requests are posted every day. Check back soon." />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2">
                                {tasksShown.map(task => (
                                    <article key={task.id} className="group flex flex-col rounded-2xl border border-slate-200 p-5 transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lift">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                {task.skill && <Badge tone="violet">{task.skill}</Badge>}
                                                {task.urgency === 'High' && <Badge tone="red" dot>Urgent</Badge>}
                                                {isMatch(task) && <Badge tone="green"><Sparkles size={10} />Match</Badge>}
                                            </div>
                                            <p className="text-right leading-none"><span className="text-xl font-extrabold text-neutral-darkest">{money(task.budget || task.hourly_rate)}</span><span className="text-xs text-neutral-medium">/hr</span></p>
                                        </div>
                                        <h3 className="mt-3 font-bold text-neutral-darkest group-hover:text-primary">{task.title}</h3>
                                        <p className="mt-1 line-clamp-2 flex-1 text-sm text-neutral-medium">{task.description}</p>
                                        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-medium">
                                            <span className="inline-flex items-center gap-1"><MapPin size={12} />{task.location || 'Remote'}</span>
                                            <span className="inline-flex items-center gap-1"><Users size={12} />{task.applications_count || 0} applied</span>
                                        </div>
                                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                                            <Link to={task.user_id ? `/user/${task.user_id}` : '#'} className="flex min-w-0 items-center gap-2">
                                                <Avatar src={task.user_photo} name={task.user_name} size="sm" />
                                                <span className="truncate text-sm font-medium text-neutral-dark hover:text-primary">{task.user_name}</span>
                                            </Link>
                                            <Button size="sm" onClick={() => setSelectedTask(task)}>Apply</Button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>

                <aside className="space-y-6">
                    <Card padded={false} className="overflow-hidden">
                        <div className="h-20 bg-gradient-to-r from-primary to-primary-light" />
                        <div className="-mt-10 px-6 pb-6">
                            <Avatar src={user.profile_photo} name={user.name} size="xl" ring className="!h-20 !w-20" />
                            <div className="mt-3 flex items-center gap-1.5">
                                <h2 className="text-lg font-bold text-neutral-darkest">{user.name}</h2>
                                {user.is_verified && <BadgeCheck size={18} className="text-primary" aria-label="Verified" />}
                            </div>
                            <p className="text-sm text-neutral-medium">{user.location || user.email}</p>
                            <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 rounded-xl bg-slate-50 py-3 text-center">
                                <div><p className="font-bold text-neutral-darkest">{user.rating ? Number(user.rating).toFixed(1) : '–'}</p><p className="text-[11px] text-neutral-medium">Rating</p></div>
                                <div><p className="font-bold text-neutral-darkest">{user.completed_jobs ?? 0}</p><p className="text-[11px] text-neutral-medium">Jobs</p></div>
                                <div><p className="font-bold text-neutral-darkest">{user.hourly_rate ? money(user.hourly_rate) : '–'}</p><p className="text-[11px] text-neutral-medium">Rate/hr</p></div>
                            </div>
                            <p className="mb-2 mt-5 text-xs font-bold uppercase tracking-wider text-neutral-medium">Skills</p>
                            <div className="flex flex-wrap gap-1.5">
                                {user.skills?.length ? user.skills.map(skill => <span key={skill} className="rounded-md bg-primary-50 px-2 py-1 text-xs font-medium text-primary-dark">{skill}</span>)
                                    : <Link to="/my-profile" className="text-xs font-semibold text-primary hover:underline">Add your skills →</Link>}
                            </div>
                            {user.id && <Button variant="secondary" size="sm" className="mt-5 w-full" to={`/profile/helpmate/${user.id}`}>View public profile</Button>}
                        </div>
                    </Card>

                    <Card>
                        <CardHeader title="My applications" icon={ClipboardList} action={pendingApps > 0 && <Badge tone="amber">{pendingApps} pending</Badge>} />
                        {appliedJobs.length === 0 ? (
                            <p className="text-sm text-neutral-medium">You haven't applied to any tasks yet.</p>
                        ) : (
                            <ul className="space-y-2">
                                {appliedJobs.slice(0, 5).map(job => (
                                    <li key={job.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-neutral-darkest">{job.title}</p>
                                            <p className="truncate text-xs text-neutral-medium">{job.user_name}</p>
                                        </div>
                                        <StatusBadge status={job.status} />
                                    </li>
                                ))}
                            </ul>
                        )}
                        <Link to="/task-status" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">View all applications <ArrowRight size={14} /></Link>
                    </Card>
                </aside>
            </div>

            <Modal open={!!selectedTask} onClose={() => setSelectedTask(null)} title="Apply for this task" subtitle="The client will see your profile, rating and reviews."
                footer={<>
                    <Button variant="ghost" onClick={() => setSelectedTask(null)}>Cancel</Button>
                    <Button loading={busy === 'apply'} onClick={confirmApply}>Send application</Button>
                </>}>
                {selectedTask && (
                    <div className="space-y-4">
                        <div>
                            <h3 className="text-lg font-bold text-neutral-darkest">{selectedTask.title}</h3>
                            <p className="mt-1 text-sm text-neutral-medium">{selectedTask.description}</p>
                        </div>
                        <dl className="grid grid-cols-2 gap-3 text-sm">
                            {[
                                ['Rate', `${money(selectedTask.budget || selectedTask.hourly_rate)}/hr`],
                                ['Location', selectedTask.location || 'Remote'],
                                ['Urgency', selectedTask.urgency || '—'],
                                ['When', selectedTask.scheduled_at ? new Date(selectedTask.scheduled_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Flexible'],
                            ].map(([k, v]) => (
                                <div key={k} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-neutral-medium">{k}</dt><dd className="font-semibold text-neutral-darkest">{v}</dd></div>
                            ))}
                        </dl>
                        <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                            <Avatar src={selectedTask.user_photo} name={selectedTask.user_name} />
                            <div><p className="text-xs text-neutral-medium">Posted by</p><p className="font-semibold text-neutral-darkest">{selectedTask.user_name}</p></div>
                            <CalendarClock size={16} className="ml-auto text-slate-400" />
                        </div>
                    </div>
                )}
            </Modal>
        </>
    );
};

export default HelpMateDashboard;
