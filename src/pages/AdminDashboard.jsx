import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Bar } from 'react-chartjs-2';
import {
    Users, HeartHandshake, ClipboardList, DollarSign, Siren, CheckCircle2, MapPin, ArrowRight, Activity,
    UserCheck, CreditCard, Star, FolderOpen, Phone, Clock,
} from 'lucide-react';
import api from '../services/api';
import { barGradient, moneyAxis } from '../lib/charts';
import { Button, Card, CardHeader, PageHeader, StatCard, StatusBadge, Avatar, Badge, EmptyState, Skeleton, money, notify, statusLabel } from '../components/ui';

const PIPELINE = [
    ['open', 'bg-emerald-500'], ['requested', 'bg-amber-400'], ['accepted', 'bg-blue-500'],
    ['in_progress', 'bg-primary'], ['paused', 'bg-orange-400'], ['completed', 'bg-slate-400'],
];

const timeAgo = (iso) => {
    const m = Math.floor((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    return h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`;
};

const AdminDashboard = () => {
    const [loading, setLoading] = useState(true);
    const [users, setUsers] = useState([]);
    const [helpers, setHelpers] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [payments, setPayments] = useState([]);
    const [sosAlerts, setSosAlerts] = useState([]);

    const fetchSos = async () => {
        try {
            const res = await api.get('/admin/sos');
            setSosAlerts(Array.isArray(res.data) ? res.data : []);
        } catch {
            setSosAlerts([]);
        }
    };

    useEffect(() => {
        const load = async () => {
            const list = (r) => (Array.isArray(r.data) ? r.data : r.data?.data || []);
            const [u, h, t, p] = await Promise.all([
                api.get('/admin/users').catch(() => ({ data: [] })),
                api.get('/admin/helpers').catch(() => ({ data: [] })),
                api.get('/tasks').catch(() => ({ data: [] })),
                api.get('/admin/payments').catch(() => ({ data: [] })),
            ]);
            setUsers(list(u)); setHelpers(list(h)); setTasks(list(t)); setPayments(list(p));
            await fetchSos();
            setLoading(false);
        };
        load();
        const id = setInterval(fetchSos, 8000);
        return () => clearInterval(id);
    }, []);

    const resolveSos = async (alert) => {
        try {
            await api.put(`/sos/${alert.id}/resolve`);
            notify.success(`Alert from ${alert.user?.name || 'user'} marked as resolved.`);
            fetchSos();
        } catch (e) {
            notify.error('Could not resolve alert. ' + (e.response?.data?.message || ''));
        }
    };

    const paid = payments.filter(p => p.status === 'paid');
    const volume = paid.reduce((s, p) => s + Number(p.amount || 0), 0);
    const pendingPayments = payments.filter(p => p.status === 'pending');
    const unverifiedUsers = users.filter(u => u.verification_status !== 'verified').length;
    const unverifiedHelpers = helpers.filter(h => !h.is_verified).length;
    const activeSos = sosAlerts.filter(a => a.status === 'active');
    const pipeline = tasks.reduce((acc, t) => ({ ...acc, [t.status]: (acc[t.status] || 0) + 1 }), {});
    const maxPipe = Math.max(1, ...Object.values(pipeline));

    const revenue = useMemo(() => {
        const months = [];
        const d = new Date();
        for (let i = 5; i >= 0; i--) {
            const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
            months.push({ key: `${m.getFullYear()}-${m.getMonth()}`, label: m.toLocaleString('en-US', { month: 'short' }), total: 0 });
        }
        paid.forEach(p => {
            const dt = new Date(p.paid_at || p.created_at);
            const slot = months.find(m => m.key === `${dt.getFullYear()}-${dt.getMonth()}`);
            if (slot) slot.total += Number(p.amount || 0);
        });
        return months;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [payments]);

    const queue = [
        { label: 'Users awaiting verification', count: unverifiedUsers, to: '/admin/users', icon: UserCheck, tone: 'violet' },
        { label: 'HelpMates awaiting verification', count: unverifiedHelpers, to: '/admin/helpers', icon: HeartHandshake, tone: 'green' },
        { label: 'Payments pending', count: pendingPayments.length, to: '/admin/payments', icon: CreditCard, tone: 'amber' },
    ];

    return (
        <>
            <PageHeader eyebrow="Administration" title="Platform overview" subtitle="Monitor safety, verify members and keep the marketplace healthy."
                actions={<Badge tone={activeSos.length ? 'red' : 'green'} dot className="!px-3 !py-1.5 !text-sm">{activeSos.length ? `${activeSos.length} active SOS` : 'All clear'}</Badge>} />

            {activeSos.length > 0 && (
                <div className="mb-6 space-y-3" role="alert">
                    {activeSos.map(a => (
                        <div key={a.id} className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 to-white p-5 shadow-card sm:flex-row sm:items-center">
                            <span className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-red-600 text-white">
                                <Siren size={24} />
                                <span className="absolute inset-0 animate-ping rounded-2xl bg-red-500 opacity-30" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold uppercase tracking-wider text-red-700">Emergency SOS · {timeAgo(a.created_at)}</p>
                                <p className="font-bold text-neutral-darkest">{a.user?.name || 'User'}: “{a.message}”</p>
                                <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-neutral-medium">
                                    <span className="inline-flex items-center gap-1"><MapPin size={13} />{a.location || 'Location unavailable'}</span>
                                    {a.notified?.length > 0 && <span>{a.notified.length} contact{a.notified.length > 1 ? 's' : ''} notified</span>}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                {a.user?.phone && <Button size="sm" variant="secondary" icon={Phone} as="a" href={`tel:${a.user.phone}`}>Call</Button>}
                                <Button size="sm" variant="danger" icon={CheckCircle2} onClick={() => resolveSos(a)}>Resolve</Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Members" value={loading ? '–' : users.length} icon={Users} tone="violet" hint={`${unverifiedUsers} unverified`} to="/admin/users" />
                <StatCard label="HelpMates" value={loading ? '–' : helpers.length} icon={HeartHandshake} tone="green" hint={`${helpers.filter(h => h.is_verified).length} verified`} to="/admin/helpers" />
                <StatCard label="Tasks" value={loading ? '–' : tasks.length} icon={ClipboardList} tone="blue" hint={`${(pipeline.in_progress || 0) + (pipeline.accepted || 0)} active now`} />
                <StatCard label="Payment volume" value={loading ? '–' : money(volume)} icon={DollarSign} tone="amber" hint={`${paid.length} paid transactions`} to="/admin/payments" />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader title="Payment volume" subtitle="Paid to HelpMates, last 6 months" icon={DollarSign} />
                        {loading ? <Skeleton className="h-64" /> : (
                            <div className="h-64"><Bar data={{ labels: revenue.map(m => m.label), datasets: [{ data: revenue.map(m => Math.round(m.total)), backgroundColor: barGradient, borderRadius: 8, borderSkipped: false, maxBarThickness: 40 }] }}
                                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${money(c.raw)}` } } }, scales: moneyAxis }} /></div>
                        )}
                    </Card>

                    <Card>
                        <CardHeader title="Task pipeline" subtitle="Where every request currently sits" icon={Activity} />
                        <div className="space-y-3.5">
                            {PIPELINE.map(([status, color]) => (
                                <div key={status} className="flex items-center gap-3">
                                    <span className="w-24 flex-shrink-0 text-sm font-medium text-neutral-dark">{statusLabel(status)}</span>
                                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                        <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${((pipeline[status] || 0) / maxPipe) * 100}%` }} />
                                    </div>
                                    <span className="w-8 text-right text-sm font-bold tabular-nums text-neutral-darkest">{pipeline[status] || 0}</span>
                                </div>
                            ))}
                        </div>
                    </Card>

                    <Card padded={false} className="overflow-hidden">
                        <div className="p-5 sm:p-6"><CardHeader className="!mb-0" title="Recent payments" icon={CreditCard} action={<Link to="/admin/payments" className="text-sm font-semibold text-primary hover:underline">View all</Link>} /></div>
                        <ul className="divide-y divide-slate-100 border-t border-slate-100">
                            {payments.slice(0, 5).map(p => (
                                <li key={p.id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                                    <Avatar src={p.payee?.profile_photo} name={p.payee?.name} size="sm" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-neutral-darkest">{p.task?.title || 'Task payment'}</p>
                                        <p className="truncate text-xs text-neutral-medium">{p.payer?.name} → {p.payee?.name}</p>
                                    </div>
                                    <StatusBadge status={p.status} />
                                    <span className="w-20 text-right text-sm font-bold tabular-nums text-neutral-darkest">{money(p.amount)}</span>
                                </li>
                            ))}
                        </ul>
                    </Card>
                </div>

                <aside className="space-y-6">
                    <Card>
                        <CardHeader title="Needs attention" icon={Clock} />
                        <ul className="space-y-2">
                            {queue.map(q => (
                                <li key={q.label}>
                                    <Link to={q.to} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-primary-200 hover:bg-primary-50/40">
                                        <q.icon size={18} className="text-slate-400 group-hover:text-primary" />
                                        <span className="flex-1 text-sm font-medium text-neutral-dark">{q.label}</span>
                                        <Badge tone={q.count ? q.tone : 'gray'}>{q.count}</Badge>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Card>

                    <Card>
                        <CardHeader title="SOS history" icon={Siren} />
                        {sosAlerts.length === 0 ? (
                            <EmptyState compact icon={CheckCircle2} title="No SOS alerts" description="Emergency alerts from members appear here in real time." />
                        ) : (
                            <ul className="space-y-3">
                                {sosAlerts.slice(0, 6).map(a => (
                                    <li key={a.id} className="flex items-start gap-3">
                                        <span className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${a.status === 'active' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-neutral-darkest">{a.user?.name || 'User'}</p>
                                            <p className="truncate text-xs text-neutral-medium">{a.message} · {timeAgo(a.created_at)}</p>
                                        </div>
                                        <StatusBadge status={a.status} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>

                    <Card>
                        <CardHeader title="Manage" />
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                ['/admin/users', 'Users', Users], ['/admin/helpers', 'HelpMates', HeartHandshake],
                                ['/admin/reviews', 'Reviews', Star], ['/admin/resources', 'Resources', FolderOpen],
                            ].map(([to, label, Icon]) => (
                                <Link key={to} to={to} className="group flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm font-semibold text-neutral-dark transition hover:border-primary-200 hover:bg-primary-50/40">
                                    <span className="flex items-center gap-2"><Icon size={16} className="text-slate-400 group-hover:text-primary" />{label}</span>
                                    <ArrowRight size={14} className="text-slate-300 group-hover:text-primary" />
                                </Link>
                            ))}
                        </div>
                    </Card>
                </aside>
            </div>
        </>
    );
};

export default AdminDashboard;
