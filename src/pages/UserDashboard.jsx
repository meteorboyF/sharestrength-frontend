import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    PlusCircle, Search, ClipboardList, Users, Wallet, CheckCircle2, MapPin, Clock, MessageCircle,
    Trash2, RotateCcw, ChevronDown, Star, ShieldCheck, ShoppingBag, X, BookOpen, ArrowRight, Timer as TimerIcon,
} from 'lucide-react';
import authService from '../services/authService';
import api from '../services/api';
import {
    Button, Card, CardHeader, PageHeader, StatCard, StatusBadge, Avatar, EmptyState, Tabs, Modal, Skeleton,
    notify, confirmDialog, money, Badge,
} from '../components/ui';

const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

// --- Live elapsed timer for in-progress tasks ---
const Timer = ({ startTime }) => {
    const fmt = (ms) => {
        const t = Math.max(0, Math.floor(ms / 1000));
        return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map(n => String(n).padStart(2, '0')).join(':');
    };
    const [elapsed, setElapsed] = useState(() => fmt(Date.now() - startTime));
    useEffect(() => {
        const id = setInterval(() => setElapsed(fmt(Date.now() - startTime)), 1000);
        return () => clearInterval(id);
    }, [startTime]);
    return <span className="font-mono tabular-nums">{elapsed}</span>;
};

const URGENCY_TONE = { High: 'red', Medium: 'amber', Low: 'gray' };

const UserDashboard = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [openApplicantTask, setOpenApplicantTask] = useState(null);
    const [showPromo, setShowPromo] = useState(() => localStorage.getItem('ss_hide_shop_promo') !== '1');
    const [tasks, setTasks] = useState([]);
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [reviewData, setReviewData] = useState({ taskId: null, helperId: null, helperName: '', rating: 5, comment: '' });
    const [user, setUser] = useState(authService.getCurrentUser() || { name: 'User' });
    const [tasksWithApplicants, setTasksWithApplicants] = useState([]);
    const [taskTab, setTaskTab] = useState('active');
    const [pendingPayments, setPendingPayments] = useState([]);
    const [busy, setBusy] = useState(null);

    const fetchTasks = async () => {
        try {
            const response = await api.get('/my-tasks');
            setTasks(response.data.data || response.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchApplications = async () => {
        try {
            const res = await api.get('/applications/received');
            const grouped = {};
            res.data.forEach(app => {
                if (app.status === 'rejected') return;
                const tId = app.task_id;
                if (!grouped[tId]) {
                    grouped[tId] = { id: tId, title: app.task?.title || 'Unknown Task', task: app.task, applicant_count: 0, applicants: [] };
                }
                grouped[tId].applicants.push({
                    id: app.applicant?.helper_id || app.applicant?.id,
                    type: app.applicant_type,
                    application_id: app.application_id || app.id,
                    name: app.applicant?.name || 'Applicant',
                    photo: app.applicant?.profile_photo,
                    rating: app.applicant?.rating || 'New',
                    skills: app.applicant?.skills,
                    status: app.status,
                });
                grouped[tId].applicant_count++;
            });
            const list = Object.values(grouped);
            setTasksWithApplicants(list);
            setOpenApplicantTask(prev => prev ?? list.find(t => t.applicants.some(a => a.status === 'pending'))?.id ?? null);
        } catch (err) {
            console.error('Failed to fetch applications', err);
        }
    };

    const fetchPayments = async () => {
        try {
            const res = await api.get('/payments');
            setPendingPayments(res.data.filter(p => p.status === 'pending'));
        } catch (err) {
            console.error('Failed to fetch payments', err);
        }
    };

    useEffect(() => {
        const load = async () => {
            try {
                const response = await api.get('/me');
                setUser(response.data);
                localStorage.setItem('user', JSON.stringify(response.data));
            } catch {
                const cached = authService.getCurrentUser();
                if (cached) setUser(cached);
            }
            await Promise.all([fetchTasks(), fetchApplications(), fetchPayments()]);
            setLoading(false);
        };
        load();

        const handleStorageChange = (e) => {
            if (e.key === 'token' && e.oldValue !== e.newValue) window.location.reload();
        };
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    const handlePayment = async (paymentId) => {
        const payment = pendingPayments.find(p => p.id === paymentId);
        const ok = await confirmDialog({
            title: `Pay ${money(payment?.amount)}?`,
            message: `This confirms payment to ${payment?.payee?.name || 'your HelpMate'} for “${payment?.task?.title || 'this task'}”.`,
            confirmLabel: 'Confirm & pay',
        });
        if (!ok) return;
        setBusy(`pay-${paymentId}`);
        try {
            await api.put(`/payments/${paymentId}`, { status: 'paid' });
            notify.success('Payment sent. Thanks! Please rate your HelpMate.');
            fetchPayments();
            if (payment?.payee_id) {
                setReviewData({ taskId: payment.task_id, helperId: payment.payee_id, helperName: payment.payee?.name || 'your HelpMate', rating: 5, comment: '' });
                setReviewModalOpen(true);
            }
        } catch (err) {
            notify.error('Payment failed: ' + (err.response?.data?.message || err.message));
        } finally {
            setBusy(null);
        }
    };

    const submitReview = async () => {
        try {
            await api.post('/reviews', {
                task_id: reviewData.taskId,
                reviewee_id: reviewData.helperId,
                rating: reviewData.rating,
                comment: reviewData.comment,
            });
            notify.success('Review submitted. Thank you!');
            setReviewModalOpen(false);
        } catch (err) {
            notify.error('Failed to submit review: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleApplicationAction = async (applicationId, status, name) => {
        setBusy(`app-${applicationId}`);
        try {
            await api.put(`/applications/${applicationId}`, { status });
            if (status === 'accepted') notify.success(`${name} is hired! They'll confirm shortly.`);
            else notify.info(`${name}'s application was declined.`);
            fetchApplications();
            fetchTasks();
        } catch (err) {
            notify.error('Could not update the application. ' + (err.response?.data?.message || err.message));
        } finally {
            setBusy(null);
        }
    };

    const handleDeleteTask = async (task) => {
        const ok = await confirmDialog({ title: 'Delete this task?', message: `“${task.title}” will be removed. This cannot be undone.`, confirmLabel: 'Delete task', tone: 'danger' });
        if (!ok) return;
        try {
            await api.delete(`/tasks/${task.id}`);
            notify.success('Task deleted.');
            fetchTasks();
        } catch (err) {
            notify.error('Failed to delete task. ' + (err.response?.data?.message || ''));
        }
    };

    const handleRepostTask = async (taskId) => {
        try {
            await api.post(`/tasks/${taskId}/repost`);
            notify.success('Task reposted. HelpMates can apply again.');
            fetchTasks();
        } catch (err) {
            notify.error('Failed to repost task. ' + (err.response?.data?.message || ''));
        }
    };

    const handleMessage = async (otherUserId, otherUserType, taskId) => {
        try {
            const response = await api.post('/conversations/get-or-create', { other_user_id: otherUserId, other_user_type: otherUserType, task_id: taskId });
            navigate(`/messages/${response.data.id}`);
        } catch {
            notify.error('Could not start chat. Please try again.');
        }
    };

    const closed = ['completed', 'cancelled'];
    const activeTasks = tasks.filter(t => !closed.includes(t.status));
    const doneTasks = tasks.filter(t => closed.includes(t.status));
    const visibleTasks = taskTab === 'active' ? activeTasks : taskTab === 'done' ? doneTasks : tasks;
    const pendingApplicants = tasksWithApplicants.reduce((n, t) => n + t.applicants.filter(a => a.status === 'pending').length, 0);
    const pendingTotal = pendingPayments.reduce((n, p) => n + Number(p.amount || 0), 0);
    const inProgress = tasks.find(t => t.status === 'in_progress');
    const firstName = (user?.name || '').split(' ')[0];

    return (
        <>
            <PageHeader
                eyebrow={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                title={`${greeting()}, ${firstName} 👋`}
                subtitle="Here's what's happening with your care today."
                actions={<>
                    <Button variant="secondary" icon={Search} to="/find-helper">Find HelpMates</Button>
                    <Button icon={PlusCircle} to="/post-task">Post a task</Button>
                </>}
            />

            {/* Live task banner */}
            {inProgress && (
                <div className="mb-6 flex flex-col gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-primary-dark via-primary to-primary-light p-5 text-white shadow-lift sm:flex-row sm:items-center">
                    <div className="flex flex-1 items-center gap-4">
                        <span className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-white/15">
                            <TimerIcon size={24} />
                            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-primary" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wider text-violet-200">Happening now</p>
                            <p className="truncate text-lg font-bold">{inProgress.title}</p>
                            <p className="text-sm text-violet-100">with {inProgress.caregiver?.name || 'your HelpMate'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {inProgress.started_at && (
                            <div className="rounded-xl bg-white/15 px-4 py-2 text-center">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-200">Elapsed</p>
                                <p className="text-xl font-bold"><Timer startTime={new Date(inProgress.started_at).getTime()} /></p>
                            </div>
                        )}
                        {inProgress.caregiver && (
                            <Button variant="secondary" icon={MessageCircle} onClick={() => handleMessage(inProgress.caregiver.id, 'helper', inProgress.id)}>Message</Button>
                        )}
                    </div>
                </div>
            )}

            {/* Stats */}
            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Active tasks" value={loading ? '–' : activeTasks.length} icon={ClipboardList} tone="violet" hint={inProgress ? '1 in progress now' : 'Open, offered or booked'} />
                <StatCard label="Applicants waiting" value={loading ? '–' : pendingApplicants} icon={Users} tone="blue" hint="Review and hire below" />
                <StatCard label="Payments due" value={loading ? '–' : money(pendingTotal)} icon={Wallet} tone="amber" hint={`${pendingPayments.length} pending`} />
                <StatCard label="Tasks completed" value={loading ? '–' : doneTasks.length} icon={CheckCircle2} tone="green" hint="All time" to="/payment" />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    {/* Tasks */}
                    <Card>
                        <CardHeader
                            title="Your tasks"
                            subtitle="Track every request from posting to completion"
                            action={<Tabs value={taskTab} onChange={setTaskTab} tabs={[
                                { value: 'active', label: 'Active', count: activeTasks.length },
                                { value: 'done', label: 'Past', count: doneTasks.length },
                            ]} />}
                        />
                        {loading ? (
                            <div className="space-y-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-24" />)}</div>
                        ) : visibleTasks.length === 0 ? (
                            <EmptyState icon={ClipboardList} title={taskTab === 'active' ? 'No active tasks' : 'No past tasks yet'}
                                description="Post a task and verified HelpMates nearby will apply within minutes."
                                action={<Button size="sm" icon={PlusCircle} to="/post-task">Post a task</Button>} />
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {visibleTasks.map(task => (
                                    <li key={task.id} className="group flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-neutral-darkest">{task.title}</h3>
                                                <StatusBadge status={task.status} />
                                                {task.urgency && task.status === 'open' && <Badge tone={URGENCY_TONE[task.urgency]}>{task.urgency} urgency</Badge>}
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-sm text-neutral-medium">{task.description}</p>
                                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-medium">
                                                {task.location && <span className="inline-flex items-center gap-1"><MapPin size={13} />{task.location}</span>}
                                                {task.budget && <span className="inline-flex items-center gap-1"><Wallet size={13} />{money(task.budget)}/hr</span>}
                                                {task.status === 'open' && <span className="inline-flex items-center gap-1"><Users size={13} />{task.applications_count || 0} applicant{task.applications_count === 1 ? '' : 's'}</span>}
                                                {task.status === 'in_progress' && task.started_at && (
                                                    <span className="inline-flex items-center gap-1 font-semibold text-primary"><Clock size={13} /><Timer startTime={new Date(task.started_at).getTime()} /></span>
                                                )}
                                            </div>
                                            {task.caregiver && (
                                                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-slate-50 py-1 pl-1 pr-3 ring-1 ring-slate-200">
                                                    <Avatar src={task.caregiver.profile_photo} name={task.caregiver.name} size="sm" className="!h-6 !w-6 !text-[10px]" />
                                                    <Link to={`/profile/helpmate/${task.caregiver.id}`} className="text-xs font-semibold text-neutral-dark hover:text-primary">{task.caregiver.name}</Link>
                                                    {task.caregiver.rating && <span className="inline-flex items-center gap-0.5 text-xs text-amber-600"><Star size={11} fill="currentColor" />{Number(task.caregiver.rating).toFixed(1)}</span>}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex flex-shrink-0 gap-2 sm:flex-col sm:items-end">
                                            {task.caregiver && !closed.includes(task.status) && (
                                                <Button size="xs" variant="soft" icon={MessageCircle} onClick={() => handleMessage(task.caregiver.id, 'helper', task.id)}>Message</Button>
                                            )}
                                            {closed.includes(task.status) && (
                                                <Button size="xs" variant="secondary" icon={RotateCcw} onClick={() => handleRepostTask(task.id)}>Repost</Button>
                                            )}
                                            {['open', 'in_progress', 'requested'].includes(task.status) && (
                                                <Button size="xs" variant="ghost" icon={Trash2} className="text-red-600 hover:bg-red-50" onClick={() => handleDeleteTask(task)} aria-label={`Delete ${task.title}`}>Delete</Button>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>

                    {/* Applicants */}
                    <Card>
                        <CardHeader title="Review applicants" subtitle="HelpMates who want to help with your open tasks" icon={Users}
                            action={pendingApplicants > 0 && <Badge tone="violet">{pendingApplicants} new</Badge>} />
                        {tasksWithApplicants.length === 0 ? (
                            <EmptyState compact icon={Users} title="No applicants right now" description="When HelpMates apply to your tasks, you'll see them here." />
                        ) : (
                            <div className="space-y-3">
                                {tasksWithApplicants.map(task => {
                                    const isOpen = openApplicantTask === task.id;
                                    return (
                                        <div key={task.id} className={`overflow-hidden rounded-xl border transition ${isOpen ? 'border-primary-200 bg-primary-50/40' : 'border-slate-200'}`}>
                                            <button onClick={() => setOpenApplicantTask(isOpen ? null : task.id)} aria-expanded={isOpen}
                                                className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50/60">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex -space-x-2">
                                                        {task.applicants.slice(0, 3).map(a => <Avatar key={a.application_id} src={a.photo} name={a.name} size="sm" ring />)}
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-neutral-darkest">{task.title}</p>
                                                        <p className="text-sm text-primary">{task.applicant_count} HelpMate{task.applicant_count === 1 ? '' : 's'} applied</p>
                                                    </div>
                                                </div>
                                                <ChevronDown size={18} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                            </button>
                                            {isOpen && (
                                                <ul className="space-y-2 border-t border-primary-100 p-3">
                                                    {task.applicants.map(app => (
                                                        <li key={app.application_id} className="flex flex-col gap-3 rounded-xl bg-white p-3 shadow-soft ring-1 ring-slate-100 sm:flex-row sm:items-center">
                                                            <div className="flex flex-1 items-center gap-3">
                                                                <Avatar src={app.photo} name={app.name} />
                                                                <div className="min-w-0">
                                                                    <Link to={`/profile/helpmate/${app.id}`} className="font-semibold text-neutral-darkest hover:text-primary">{app.name}</Link>
                                                                    <p className="flex items-center gap-2 text-xs text-neutral-medium">
                                                                        {app.rating === 'New' ? <Badge tone="cyan">New</Badge> : <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600"><Star size={12} fill="currentColor" />{Number(app.rating).toFixed(1)}</span>}
                                                                        {app.skills && <span className="truncate">{Array.isArray(app.skills) ? app.skills.slice(0, 2).join(' · ') : String(app.skills).split(',').slice(0, 2).join(' · ')}</span>}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            {app.status === 'pending' ? (
                                                                <div className="flex gap-2">
                                                                    <Button size="xs" variant="ghost" onClick={() => handleApplicationAction(app.application_id, 'rejected', app.name)} disabled={busy === `app-${app.application_id}`}>Decline</Button>
                                                                    <Button size="xs" variant="soft" icon={MessageCircle} onClick={() => handleMessage(app.id, app.type, task.id)}>Message</Button>
                                                                    <Button size="xs" variant="success" icon={CheckCircle2} loading={busy === `app-${app.application_id}`} onClick={() => handleApplicationAction(app.application_id, 'accepted', app.name)}>Hire</Button>
                                                                </div>
                                                            ) : <StatusBadge status={app.status === 'accepted' ? 'accepted' : app.status} />}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </Card>
                </div>

                {/* Right column */}
                <aside className="space-y-6">
                    <Card>
                        <CardHeader title="Payments due" icon={Wallet} action={pendingPayments.length > 0 && <span className="text-sm font-bold text-neutral-darkest">{money(pendingTotal)}</span>} />
                        {pendingPayments.length === 0 ? (
                            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                                <CheckCircle2 size={20} className="flex-shrink-0" /> You're all paid up.
                            </div>
                        ) : (
                            <ul className="space-y-3">
                                {pendingPayments.map(pay => (
                                    <li key={pay.id} className="rounded-xl border border-slate-200 p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-neutral-darkest">{pay.task?.title || 'Task payment'}</p>
                                                <p className="text-xs text-neutral-medium">to {pay.payee?.name || 'HelpMate'}</p>
                                                {pay.hours_worked && pay.hourly_rate && (
                                                    <p className="mt-1 text-xs text-neutral-medium">{pay.hours_worked} hrs × {money(pay.hourly_rate)}/hr</p>
                                                )}
                                            </div>
                                            <span className="text-lg font-extrabold text-neutral-darkest">{money(pay.amount)}</span>
                                        </div>
                                        <Button size="sm" variant="success" className="mt-3 w-full" loading={busy === `pay-${pay.id}`} onClick={() => handlePayment(pay.id)}>Confirm & pay</Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <Link to="/payment" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Payment history <ArrowRight size={14} /></Link>
                    </Card>

                    <Card className="bg-gradient-to-br from-red-50 to-white">
                        <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600"><ShieldCheck size={20} /></span>
                            <div>
                                <h2 className="font-bold text-neutral-darkest">Stay safe</h2>
                                <p className="mt-1 text-sm text-neutral-medium">The <span className="font-semibold text-red-600">SOS</span> button at the top alerts your trusted contacts and active HelpMate with your location.</p>
                                <Link to="/trusted-contacts" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:underline">Manage trusted contacts <ArrowRight size={14} /></Link>
                            </div>
                        </div>
                    </Card>

                    <Card>
                        <CardHeader title="Shortcuts" />
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                { to: '/messages', label: 'Messages', icon: MessageCircle },
                                { to: '/payment-insights', label: 'Insights', icon: Wallet },
                                { to: '/resources', label: 'Resources', icon: BookOpen },
                                { to: `/profile/user/${user?.id}`, label: 'My profile', icon: Users },
                            ].map(s => (
                                <Link key={s.label} to={s.to} className="group flex flex-col items-start gap-2 rounded-xl border border-slate-200 p-3 text-sm font-semibold text-neutral-dark transition hover:border-primary-200 hover:bg-primary-50/50">
                                    <s.icon size={18} className="text-slate-400 group-hover:text-primary" />{s.label}
                                </Link>
                            ))}
                        </div>
                    </Card>

                    {showPromo && (
                        <div className="relative overflow-hidden rounded-2xl bg-neutral-darkest p-6 text-white shadow-card">
                            <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-primary/40 blur-2xl" aria-hidden="true" />
                            <button onClick={() => { setShowPromo(false); localStorage.setItem('ss_hide_shop_promo', '1'); }} className="absolute right-3 top-3 rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white" aria-label="Dismiss"><X size={16} /></button>
                            <ShoppingBag size={24} className="relative text-violet-300" />
                            <h2 className="relative mt-3 font-bold">Assistive marketplace</h2>
                            <p className="relative mt-1 text-sm text-slate-300">Wheelchairs, hearing aids, walkers and more, from trusted vendors.</p>
                            <Link to="/marketplace" className="relative mt-4 inline-flex items-center gap-1 rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-neutral-darkest hover:bg-slate-100">Browse products <ArrowRight size={14} /></Link>
                        </div>
                    )}
                </aside>
            </div>

            <Modal open={reviewModalOpen} onClose={() => setReviewModalOpen(false)} title={`Rate ${reviewData.helperName}`} subtitle="Your review helps others find great HelpMates."
                footer={<>
                    <Button variant="ghost" onClick={() => setReviewModalOpen(false)}>Skip</Button>
                    <Button onClick={submitReview}>Submit review</Button>
                </>}>
                <div className="mb-5 flex justify-center gap-1" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map(star => (
                        <button key={star} role="radio" aria-checked={reviewData.rating === star} aria-label={`${star} star${star > 1 ? 's' : ''}`}
                            onClick={() => setReviewData({ ...reviewData, rating: star })}
                            className={`rounded-lg p-1 transition hover:scale-110 ${star <= reviewData.rating ? 'text-amber-400' : 'text-slate-200'}`}>
                            <Star size={36} fill="currentColor" />
                        </button>
                    ))}
                </div>
                <p className="mb-4 text-center text-sm font-semibold text-neutral-dark">{['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent!'][reviewData.rating]}</p>
                <textarea className="block w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                    rows="3" placeholder="What went well? (optional)" value={reviewData.comment}
                    onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })} />
            </Modal>
        </>
    );
};

export default UserDashboard;
