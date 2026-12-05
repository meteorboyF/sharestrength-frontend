import React, { useState, useEffect } from 'react';
import { ClipboardList, MapPin, Banknote, Play, CheckCircle2, CalendarDays, Inbox, Hourglass, XCircle, Trophy } from 'lucide-react';
import api from '../services/api';
import { Button, Card, PageHeader, StatCard, StatusBadge, Tabs, EmptyState, Skeleton, Badge, money, notify, confirmDialog } from '../components/ui';

const Elapsed = ({ startedAt, rate }) => {
    const [secs, setSecs] = useState(() => Math.floor((Date.now() - new Date(startedAt)) / 1000));
    useEffect(() => {
        const id = setInterval(() => setSecs(Math.floor((Date.now() - new Date(startedAt)) / 1000)), 1000);
        return () => clearInterval(id);
    }, [startedAt]);
    const billing = Math.max(0.5, Math.ceil(secs / 1800) * 0.5);
    const clock = [Math.floor(secs / 3600), Math.floor((secs % 3600) / 60), secs % 60].map(n => String(n).padStart(2, '0')).join(':');
    return (
        <div className="mt-4 flex items-center justify-between rounded-xl bg-primary-50 px-4 py-3">
            <div><p className="text-[11px] font-semibold uppercase tracking-wider text-primary">Time elapsed</p><p className="font-mono text-xl font-bold tabular-nums text-primary-dark">{clock}</p></div>
            <div className="text-right"><p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Estimated</p><p className="text-xl font-bold text-emerald-700">{money(billing * (rate || 15))}</p><p className="text-xs text-neutral-medium">{billing} hrs × {money(rate)}/hr</p></div>
        </div>
    );
};

const TaskStatus = () => {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('all');
    const [busy, setBusy] = useState(null);

    const fetchApplications = async () => {
        try {
            const res = await api.get('/applications');
            setApplications(res.data.map(app => ({
                id: app.id,
                task_id: app.task_id,
                task_status: app.task?.status,
                title: app.task?.title || 'Unknown Task',
                user_name: app.task?.creator?.name || 'Unknown User',
                description: app.task?.description || 'No description',
                location: app.task?.location || 'Remote',
                skill: app.task?.required_skills?.[0] || 'General',
                rate: Number(app.task?.budget || 0),
                status: app.status,
                started_at: app.task?.started_at,
                created_at: app.created_at,
            })).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
        } catch (err) {
            console.error('Failed to fetch applications', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchApplications(); }, []);

    const handleTaskAction = async (app, action) => {
        if (action === 'complete') {
            const ok = await confirmDialog({ title: 'Finish this task?', message: `Payment will be requested from ${app.user_name} for the time worked.`, confirmLabel: 'Finish task' });
            if (!ok) return;
        }
        setBusy(app.id);
        try {
            const response = await api.put(`/tasks/${app.task_id}/${action}`);
            if (action === 'complete' && response.data.payment) {
                const { amount, hours_worked } = response.data.payment;
                notify.success(`Task completed: ${hours_worked} hrs, ${money(amount)} requested.`);
            } else {
                notify.success(action === 'start' ? 'Timer started.' : action === 'accept' ? 'Job confirmed.' : 'Done!');
            }
            fetchApplications();
        } catch (err) {
            notify.error(`Failed to ${action} task. ${err.response?.data?.message || err.message || ''}`);
        } finally {
            setBusy(null);
        }
    };

    const counts = {
        all: applications.length,
        pending: applications.filter(a => a.status === 'pending').length,
        accepted: applications.filter(a => a.status === 'accepted').length,
        rejected: applications.filter(a => a.status === 'rejected').length,
    };
    const shown = applications.filter(a => tab === 'all' || a.status === tab);
    const winRate = counts.all ? Math.round((counts.accepted / counts.all) * 100) : 0;

    return (
        <>
            <PageHeader eyebrow="HelpMate workspace" title="My applications" subtitle="Track every task you've applied for, from waiting to hired." actions={<Button icon={Inbox} to="/helper-dashboard">Browse tasks</Button>} />

            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Total applications" value={loading ? '–' : counts.all} icon={ClipboardList} tone="violet" />
                <StatCard label="Waiting" value={loading ? '–' : counts.pending} icon={Hourglass} tone="amber" />
                <StatCard label="Hired" value={loading ? '–' : counts.accepted} icon={CheckCircle2} tone="green" />
                <StatCard label="Success rate" value={loading ? '–' : `${winRate}%`} icon={Trophy} tone="blue" hint={`${counts.rejected} declined`} />
            </div>

            <div className="mb-5">
                <Tabs value={tab} onChange={setTab} tabs={[
                    { value: 'all', label: 'All', count: counts.all },
                    { value: 'pending', label: 'Waiting', count: counts.pending },
                    { value: 'accepted', label: 'Hired', count: counts.accepted },
                    { value: 'rejected', label: 'Declined', count: counts.rejected },
                ]} />
            </div>

            {loading ? (
                <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-48 rounded-2xl" />)}</div>
            ) : shown.length === 0 ? (
                <EmptyState icon={tab === 'rejected' ? XCircle : ClipboardList} title="Nothing here yet" description="Apply to tasks from your dashboard to see them here." action={<Button size="sm" to="/helper-dashboard">Browse tasks</Button>} />
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {shown.map(app => {
                        const hired = app.status === 'accepted';
                        return (
                            <Card key={app.id} className={`flex flex-col ${hired && ['accepted', 'in_progress'].includes(app.task_status) ? 'ring-2 ring-emerald-200' : ''}`}>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="mb-2 flex flex-wrap gap-1.5"><StatusBadge status={app.status} />{hired && app.task_status && <Badge tone="gray">Task: {app.task_status.replace('_', ' ')}</Badge>}</div>
                                        <h3 className="font-bold text-neutral-darkest">{app.title}</h3>
                                        <p className="text-sm text-neutral-medium">for {app.user_name}</p>
                                    </div>
                                    <p className="text-right leading-none"><span className="text-lg font-extrabold text-neutral-darkest">{money(app.rate)}</span><span className="text-xs text-neutral-medium">/hr</span></p>
                                </div>
                                <p className="mt-3 line-clamp-2 flex-1 text-sm text-neutral-medium">{app.description}</p>
                                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-medium">
                                    <span className="inline-flex items-center gap-1"><MapPin size={12} />{app.location}</span>
                                    <span className="inline-flex items-center gap-1"><Banknote size={12} />{app.skill}</span>
                                    {app.created_at && <span className="inline-flex items-center gap-1"><CalendarDays size={12} />Applied {new Date(app.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>}
                                </div>
                                {hired && app.task_status === 'in_progress' && app.started_at && <Elapsed startedAt={app.started_at} rate={app.rate} />}
                                {hired && (app.task_status === 'requested' || app.task_status === 'accepted' || app.task_status === 'in_progress') && (
                                    <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
                                        {app.task_status === 'requested' && <Button size="sm" variant="success" loading={busy === app.id} icon={CheckCircle2} onClick={() => handleTaskAction(app, 'accept')}>Confirm job</Button>}
                                        {app.task_status === 'accepted' && <Button size="sm" variant="success" loading={busy === app.id} icon={Play} onClick={() => handleTaskAction(app, 'start')}>Start task</Button>}
                                        {app.task_status === 'in_progress' && <Button size="sm" variant="danger-soft" loading={busy === app.id} icon={CheckCircle2} onClick={() => handleTaskAction(app, 'complete')}>Finish task</Button>}
                                    </div>
                                )}
                            </Card>
                        );
                    })}
                </div>
            )}
        </>
    );
};

export default TaskStatus;
