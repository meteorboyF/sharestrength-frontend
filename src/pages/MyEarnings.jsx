import React, { useState, useEffect, useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import { Banknote, Clock, CheckCircle2, Receipt, TrendingUp, Download } from 'lucide-react';
import api from '../services/api';
import { moneyAxis } from '../lib/charts';
import { Button, Card, CardHeader, PageHeader, StatCard, StatusBadge, Avatar, Tabs, EmptyState, Skeleton, money, notify } from '../components/ui';

const RANGES = { '1m': 1, '6m': 6, '1y': 12 };

const MyEarnings = () => {
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterRange, setFilterRange] = useState('6m');

    useEffect(() => {
        api.get('/payments')
            .then(res => setPayments((res.data.data || res.data).slice().sort((a, b) => new Date(b.paid_at || b.created_at) - new Date(a.paid_at || a.created_at))))
            .catch(err => console.error('Failed to fetch payments:', err))
            .finally(() => setLoading(false));
    }, []);

    const { filtered, stats, chart } = useMemo(() => {
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - RANGES[filterRange]);
        const f = payments.filter(p => new Date(p.paid_at || p.created_at) >= cutoff);
        const sum = (arr) => arr.reduce((s, p) => s + parseFloat(p.amount || 0), 0);
        const paid = f.filter(p => p.status === 'paid');
        const hours = f.reduce((s, p) => s + Number(p.hours_worked || 0), 0);

        // Monthly series across the selected range
        const months = [];
        const d = new Date();
        d.setDate(1);
        for (let i = RANGES[filterRange] - 1; i >= 0; i--) {
            const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
            months.push({ key: `${m.getFullYear()}-${m.getMonth()}`, label: m.toLocaleString('en-US', { month: 'short' }), total: 0 });
        }
        paid.forEach(p => {
            const dt = new Date(p.paid_at || p.created_at);
            const slot = months.find(m => m.key === `${dt.getFullYear()}-${dt.getMonth()}`);
            if (slot) slot.total += Number(p.amount || 0);
        });

        return {
            filtered: f,
            stats: { total: sum(f), paid: sum(paid), pending: sum(f.filter(p => p.status === 'pending')), count: f.length, hours, perHour: hours ? sum(paid) / hours : 0 },
            chart: months,
        };
    }, [payments, filterRange]);

    const lineData = {
        labels: chart.map(m => m.label),
        datasets: [{
            label: 'Earned',
            data: chart.map(m => Math.round(m.total * 100) / 100),
            borderColor: '#10B981',
            backgroundColor: (ctx) => {
                const { chart: c } = ctx;
                if (!c.chartArea) return 'rgba(16,185,129,.1)';
                const g = c.ctx.createLinearGradient(0, c.chartArea.top, 0, c.chartArea.bottom);
                g.addColorStop(0, 'rgba(16,185,129,.28)');
                g.addColorStop(1, 'rgba(16,185,129,0)');
                return g;
            },
            fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: '#fff', pointBorderWidth: 2, borderWidth: 2.5,
        }],
    };

    const exportCsv = () => {
        const rows = [['Date', 'Task', 'Client', 'Hours', 'Rate', 'Amount', 'Status'],
            ...filtered.map(p => [new Date(p.paid_at || p.created_at).toLocaleDateString(), p.task?.title || '', p.payer?.name || '', p.hours_worked || '', p.hourly_rate || '', p.amount, p.status])];
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }));
        a.download = 'sharestrength-earnings.csv';
        a.click();
        URL.revokeObjectURL(a.href);
        notify.success('Earnings exported.');
    };

    return (
        <>
            <PageHeader eyebrow="HelpMate workspace" title="Earnings" subtitle="Your income, payouts and hours at a glance."
                actions={<>
                    <Tabs value={filterRange} onChange={setFilterRange} tabs={[{ value: '1m', label: '1M' }, { value: '6m', label: '6M' }, { value: '1y', label: '1Y' }]} />
                    <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!filtered.length}>Export</Button>
                </>} />

            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Paid out" value={loading ? '–' : money(stats.paid)} icon={CheckCircle2} tone="green" />
                <StatCard label="Pending" value={loading ? '–' : money(stats.pending)} icon={Clock} tone="amber" hint="Waiting for client confirmation" />
                <StatCard label="Hours worked" value={loading ? '–' : stats.hours.toFixed(1)} icon={TrendingUp} tone="blue" hint={stats.perHour ? `${money(stats.perHour)} avg/hr` : undefined} />
                <StatCard label="Jobs paid" value={loading ? '–' : stats.count} icon={Receipt} tone="violet" />
            </div>

            <Card className="mb-6">
                <CardHeader title="Earnings over time" subtitle={`Total for this period: ${money(stats.paid)}`} icon={Banknote} />
                {loading ? <Skeleton className="h-64" /> : <div className="h-64"><Line data={lineData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${money(c.raw)}` } } }, scales: moneyAxis }} /></div>}
            </Card>

            <Card padded={false} className="overflow-hidden">
                <div className="p-5 sm:p-6"><CardHeader className="!mb-0" title="Payment history" icon={Receipt} /></div>
                {loading ? (
                    <div className="space-y-3 px-6 pb-6">{[0, 1, 2].map(i => <Skeleton key={i} className="h-12" />)}</div>
                ) : filtered.length === 0 ? (
                    <div className="px-6 pb-6"><EmptyState compact icon={Receipt} title="No payments in this period" description="Complete tasks to start earning." /></div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-neutral-medium">
                                <tr>
                                    <th scope="col" className="px-5 py-3 font-semibold">Task</th>
                                    <th scope="col" className="hidden px-5 py-3 font-semibold sm:table-cell">Client</th>
                                    <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Date</th>
                                    <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                                    <th scope="col" className="px-5 py-3 text-right font-semibold">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filtered.map(p => (
                                    <tr key={p.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <p className="font-semibold text-neutral-darkest">{p.task?.title || 'Task payment'}</p>
                                            {p.hours_worked && <p className="text-xs text-neutral-medium">{p.hours_worked} hrs × {money(p.hourly_rate)}/hr</p>}
                                        </td>
                                        <td className="hidden px-5 py-3.5 sm:table-cell"><span className="flex items-center gap-2"><Avatar src={p.payer?.profile_photo} name={p.payer?.name} size="sm" />{p.payer?.name || '—'}</span></td>
                                        <td className="hidden whitespace-nowrap px-5 py-3.5 text-neutral-medium md:table-cell">{new Date(p.paid_at || p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                        <td className="px-5 py-3.5"><StatusBadge status={p.status} /></td>
                                        <td className="px-5 py-3.5 text-right font-bold tabular-nums text-neutral-darkest">{money(p.amount)}</td>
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

export default MyEarnings;
