import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, CalendarDays, CalendarRange, Clock, Download, Search, BarChart3, Receipt } from 'lucide-react';
import api from '../services/api';
import {
    Button, Card, PageHeader, StatCard, StatusBadge, Avatar, EmptyState, Tabs, Skeleton, inputCls, money, notify, confirmDialog,
} from '../components/ui';

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

const PaymentHistory = () => {
    const [summary, setSummary] = useState(null);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('all');
    const [q, setQ] = useState('');
    const [busy, setBusy] = useState(null);

    const load = async () => {
        try {
            const [ins, pay] = await Promise.all([api.get('/payments/insights'), api.get('/payments')]);
            setSummary(ins.data.spending_summary);
            setPayments((pay.data || []).slice().sort((a, b) => new Date(b.paid_at || b.created_at) - new Date(a.paid_at || a.created_at)));
        } catch (err) {
            console.error(err);
            notify.error('Could not load your payments.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const filtered = useMemo(() => payments
        .filter(p => tab === 'all' || p.status === tab)
        .filter(p => !q || `${p.task?.title} ${p.payee?.name}`.toLowerCase().includes(q.toLowerCase())), [payments, tab, q]);

    const pendingTotal = payments.filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.amount || 0), 0);

    const pay = async (p) => {
        const ok = await confirmDialog({ title: `Pay ${money(p.amount)}?`, message: `Confirm payment to ${p.payee?.name || 'your HelpMate'} for “${p.task?.title || 'this task'}”.`, confirmLabel: 'Confirm & pay' });
        if (!ok) return;
        setBusy(p.id);
        try {
            await api.put(`/payments/${p.id}`, { status: 'paid' });
            notify.success('Payment sent.');
            load();
        } catch (err) {
            notify.error('Payment failed: ' + (err.response?.data?.message || err.message));
        } finally {
            setBusy(null);
        }
    };

    const exportCsv = () => {
        const rows = [['Date', 'Task', 'HelpMate', 'Hours', 'Rate', 'Amount', 'Status'],
            ...filtered.map(p => [fmtDate(p.paid_at || p.created_at), p.task?.title || '', p.payee?.name || '', p.hours_worked || '', p.hourly_rate || '', p.amount, p.status])];
        const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        a.download = 'sharestrength-payments.csv';
        a.click();
        URL.revokeObjectURL(a.href);
        notify.success(`Exported ${filtered.length} payment${filtered.length === 1 ? '' : 's'}.`);
    };

    const counts = { all: payments.length, paid: payments.filter(p => p.status === 'paid').length, pending: payments.filter(p => p.status === 'pending').length };

    return (
        <>
            <PageHeader eyebrow="Money" title="Payments" subtitle="Every payment to your HelpMates, in one place."
                actions={<>
                    <Button variant="secondary" icon={BarChart3} to="/payment-insights">Insights</Button>
                    <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!filtered.length}>Export CSV</Button>
                </>} />

            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Last 30 days" value={loading ? '–' : money(summary?.last_1_month)} icon={CalendarDays} tone="violet" />
                <StatCard label="Last 6 months" value={loading ? '–' : money(summary?.last_6_months)} icon={CalendarRange} tone="blue" />
                <StatCard label="Last 12 months" value={loading ? '–' : money(summary?.last_1_year)} icon={Wallet} tone="green" />
                <StatCard label="Awaiting payment" value={loading ? '–' : money(pendingTotal)} icon={Clock} tone="amber" hint={`${counts.pending} pending`} />
            </div>

            <Card padded={false} className="overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <Tabs value={tab} onChange={setTab} tabs={[
                        { value: 'all', label: 'All', count: counts.all },
                        { value: 'paid', label: 'Paid', count: counts.paid },
                        { value: 'pending', label: 'Pending', count: counts.pending },
                    ]} />
                    <div className="relative sm:w-72">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="search" aria-label="Search payments" placeholder="Search task or HelpMate…" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} py-2 pl-10`} />
                    </div>
                </div>

                {loading ? (
                    <div className="space-y-3 p-5">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-12" />)}</div>
                ) : filtered.length === 0 ? (
                    <div className="p-5"><EmptyState icon={Receipt} title="No payments found" description={q ? 'Try a different search.' : 'Payments appear here once a HelpMate completes a task.'} /></div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-neutral-medium">
                                <tr>
                                    <th scope="col" className="px-5 py-3 font-semibold">Task</th>
                                    <th scope="col" className="px-5 py-3 font-semibold">HelpMate</th>
                                    <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Date</th>
                                    <th scope="col" className="hidden px-5 py-3 font-semibold sm:table-cell">Status</th>
                                    <th scope="col" className="px-5 py-3 text-right font-semibold">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filtered.map(p => (
                                    <tr key={p.id} className="transition hover:bg-slate-50/60">
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-neutral-darkest">{p.task?.title || 'Task payment'}</p>
                                            {p.hours_worked && p.hourly_rate && <p className="text-xs text-neutral-medium">{p.hours_worked} hrs × {money(p.hourly_rate)}/hr</p>}
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-2.5">
                                                <Avatar src={p.payee?.profile_photo} name={p.payee?.name} size="sm" />
                                                {p.payee?.id ? <Link to={`/profile/helpmate/${p.payee.id}`} className="font-medium text-neutral-dark hover:text-primary">{p.payee?.name}</Link> : <span>{p.payee?.name || '—'}</span>}
                                            </div>
                                        </td>
                                        <td className="hidden whitespace-nowrap px-5 py-4 text-neutral-medium md:table-cell">{fmtDate(p.paid_at || p.created_at)}</td>
                                        <td className="hidden px-5 py-4 sm:table-cell"><StatusBadge status={p.status} /></td>
                                        <td className="px-5 py-4 text-right">
                                            <p className="font-bold text-neutral-darkest">{money(p.amount)}</p>
                                            {p.status === 'pending' && <Button size="xs" variant="success" className="mt-1.5" loading={busy === p.id} onClick={() => pay(p)}>Pay now</Button>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </>
    );
};

export default PaymentHistory;
