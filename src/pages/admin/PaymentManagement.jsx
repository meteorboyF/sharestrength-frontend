import React, { useState, useEffect } from 'react';
import { CreditCard, CheckCircle2, Clock, DollarSign, Search, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { Button, Card, PageHeader, StatCard, StatusBadge, Avatar, EmptyState, Skeleton, Tabs, inputCls, money, notify, confirmDialog } from '../../components/ui';

const PaymentManagement = () => {
    const [all, setAll] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('all');
    const [q, setQ] = useState('');
    const [busy, setBusy] = useState(null);

    const fetchPayments = async () => {
        try {
            const response = await api.get('/admin/payments');
            setAll(response.data.data || response.data);
        } catch (error) {
            console.error('Failed to fetch payments:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchPayments(); }, []);

    const approve = async (p) => {
        const ok = await confirmDialog({ title: `Mark ${money(p.amount)} as paid?`, message: `Use this when ${p.payer?.name || 'the member'} has paid ${p.payee?.name || 'the HelpMate'} outside the app.`, confirmLabel: 'Mark as paid' });
        if (!ok) return;
        setBusy(p.id);
        try {
            await api.put(`/admin/payments/${p.id}/approve`);
            notify.success('Payment marked as paid.');
            fetchPayments();
        } catch {
            notify.error('Could not update the payment.');
        } finally {
            setBusy(null);
        }
    };

    const sum = (arr) => arr.reduce((s, p) => s + Number(p.amount || 0), 0);
    const paid = all.filter(p => p.status === 'paid');
    const pending = all.filter(p => p.status === 'pending');
    const shown = all
        .filter(p => filterStatus === 'all' || p.status === filterStatus)
        .filter(p => !q || `${p.task?.title} ${p.payer?.name} ${p.payee?.name}`.toLowerCase().includes(q.toLowerCase()));

    return (
        <>
            <PageHeader eyebrow="Administration" title="Payments" subtitle="Every transaction between members and HelpMates." />
            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Total volume" value={loading ? '–' : money(sum(all))} icon={DollarSign} tone="violet" />
                <StatCard label="Paid" value={loading ? '–' : money(sum(paid))} icon={CheckCircle2} tone="green" hint={`${paid.length} transactions`} />
                <StatCard label="Pending" value={loading ? '–' : money(sum(pending))} icon={Clock} tone="amber" hint={`${pending.length} awaiting payment`} />
                <StatCard label="Avg. payment" value={loading ? '–' : money(all.length ? sum(all) / all.length : 0)} icon={CreditCard} tone="blue" />
            </div>

            <Card padded={false} className="overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <Tabs value={filterStatus} onChange={setFilterStatus} tabs={[
                        { value: 'all', label: 'All', count: all.length }, { value: 'paid', label: 'Paid', count: paid.length }, { value: 'pending', label: 'Pending', count: pending.length },
                    ]} />
                    <div className="relative sm:w-72">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="search" aria-label="Search payments" placeholder="Search task or person…" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} py-2 pl-10`} />
                    </div>
                </div>
                {loading ? (
                    <div className="space-y-3 p-5">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-12" />)}</div>
                ) : shown.length === 0 ? (
                    <div className="p-5"><EmptyState icon={CreditCard} title="No payments found" /></div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-neutral-medium">
                                <tr>
                                    <th scope="col" className="px-5 py-3 font-semibold">Task</th>
                                    <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">From → To</th>
                                    <th scope="col" className="hidden px-5 py-3 font-semibold lg:table-cell">Date</th>
                                    <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                                    <th scope="col" className="px-5 py-3 text-right font-semibold">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {shown.map(p => (
                                    <tr key={p.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <p className="font-semibold text-neutral-darkest">{p.task?.title || 'Task payment'}</p>
                                            <p className="text-xs text-neutral-medium">#{String(p.id).padStart(5, '0')}{p.hours_worked ? ` · ${p.hours_worked} hrs` : ''}</p>
                                        </td>
                                        <td className="hidden px-5 py-3.5 md:table-cell">
                                            <div className="flex items-center gap-2 text-neutral-dark">
                                                <Avatar src={p.payer?.profile_photo} name={p.payer?.name} size="sm" />
                                                <span className="max-w-[100px] truncate">{p.payer?.name || '—'}</span>
                                                <ArrowRight size={14} className="text-slate-300" />
                                                <Avatar src={p.payee?.profile_photo} name={p.payee?.name} size="sm" />
                                                <span className="max-w-[100px] truncate">{p.payee?.name || '—'}</span>
                                            </div>
                                        </td>
                                        <td className="hidden whitespace-nowrap px-5 py-3.5 text-neutral-medium lg:table-cell">{new Date(p.paid_at || p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                        <td className="px-5 py-3.5"><StatusBadge status={p.status} /></td>
                                        <td className="px-5 py-3.5 text-right">
                                            <p className="font-bold tabular-nums text-neutral-darkest">{money(p.amount)}</p>
                                            {p.status === 'pending' && <Button size="xs" variant="soft" className="mt-1" loading={busy === p.id} onClick={() => approve(p)}>Mark paid</Button>}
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

export default PaymentManagement;
