import React, { useEffect, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { TrendingUp, Receipt, Award, CalendarCheck, Wallet, PieChart } from 'lucide-react';
import api from '../services/api';
import { PALETTE, barGradient, moneyAxis } from '../lib/charts';
import { Button, Card, CardHeader, PageHeader, StatCard, EmptyState, Skeleton, money } from '../components/ui';

const PaymentInsights = () => {
    const [insights, setInsights] = useState(null);

    useEffect(() => {
        api.get('/payments/insights')
            .then(res => setInsights(res.data))
            .catch(err => { console.error('Failed to load insights', err); setInsights({ monthly: { labels: [], values: [] }, helpers: [], tasks: [] }); });
    }, []);

    if (!insights) {
        return (
            <>
                <PageHeader eyebrow="Money" title="Spending insights" />
                <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
                <Skeleton className="h-80 rounded-2xl" />
            </>
        );
    }

    const monthly = insights.monthly || { labels: [], values: [] };
    const helpers = insights.helpers || [];
    const tasks = insights.tasks || [];
    const total = helpers.reduce((s, h) => s + Number(h.amount), 0);
    const avgTask = tasks.length ? tasks.reduce((s, t) => s + t.fee, 0) / tasks.length : 0;
    const peakIdx = monthly.values.length ? monthly.values.indexOf(Math.max(...monthly.values)) : -1;
    const last = monthly.values.at(-1) || 0;
    const prev = monthly.values.at(-2) || 0;
    const trend = prev ? Math.round(((last - prev) / prev) * 100) : null;

    const barData = {
        labels: monthly.labels,
        datasets: [{ label: 'Spent', data: monthly.values, backgroundColor: barGradient, hoverBackgroundColor: '#5B21B6', borderRadius: 8, borderSkipped: false, maxBarThickness: 44 }],
    };
    const doughnutData = {
        labels: helpers.map(h => h.name),
        datasets: [{ data: helpers.map(h => h.amount), backgroundColor: PALETTE, borderWidth: 3, borderColor: '#fff', hoverOffset: 6 }],
    };

    return (
        <>
            <PageHeader eyebrow="Money" title="Spending insights" subtitle="Understand where your care budget goes, by month, HelpMate and task."
                actions={<Button variant="secondary" icon={Receipt} to="/payment">All payments</Button>} />

            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Total spent" value={money(total)} icon={Wallet} tone="violet" hint={`${tasks.length} paid tasks`} />
                <StatCard label="Avg. per task" value={money(avgTask)} icon={Receipt} tone="blue" />
                <StatCard label="Top HelpMate" value={helpers[0]?.name?.split(' ')[0] || '—'} icon={Award} tone="amber" hint={helpers[0] ? `${money(helpers[0].amount)} total` : ''} />
                <StatCard label="This month" value={money(last)} icon={TrendingUp} tone="green"
                    hint={trend == null ? 'First month' : `${trend >= 0 ? '▲' : '▼'} ${Math.abs(trend)}% vs last month`} />
            </div>

            <Card className="mb-6">
                <CardHeader title="Monthly spending" subtitle={peakIdx >= 0 ? `Highest month: ${monthly.labels[peakIdx]} (${money(monthly.values[peakIdx])})` : undefined} icon={CalendarCheck} />
                {monthly.values.length ? (
                    <div className="h-72"><Bar data={barData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${money(c.raw)}` } } }, scales: moneyAxis }} /></div>
                ) : <EmptyState compact icon={CalendarCheck} title="No spending yet" />}
            </Card>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                <Card className="lg:col-span-2">
                    <CardHeader title="By HelpMate" icon={PieChart} />
                    {helpers.length ? (
                        <>
                            <div className="relative mx-auto mb-6 h-52 w-52">
                                <Doughnut data={doughnutData} options={{ cutout: '72%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${money(c.raw)}` } } } }} />
                                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-xs text-neutral-medium">Total</span>
                                    <span className="text-xl font-extrabold text-neutral-darkest">{money(total)}</span>
                                </div>
                            </div>
                            <ul className="space-y-3">
                                {helpers.map((h, i) => {
                                    const pct = total ? Math.round((h.amount / total) * 100) : 0;
                                    return (
                                        <li key={h.name}>
                                            <div className="mb-1 flex items-center justify-between text-sm">
                                                <span className="flex items-center gap-2 font-medium text-neutral-dark"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{h.name}</span>
                                                <span className="font-semibold text-neutral-darkest">{money(h.amount)} <span className="font-normal text-neutral-medium">· {pct}%</span></span>
                                            </div>
                                            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: PALETTE[i % PALETTE.length] }} /></div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </>
                    ) : <EmptyState compact icon={PieChart} title="No data yet" />}
                </Card>

                <Card padded={false} className="overflow-hidden lg:col-span-3">
                    <div className="p-5 sm:p-6"><CardHeader className="!mb-0" title="Recent paid tasks" subtitle="Your 20 most recent payments" icon={Receipt} /></div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-neutral-medium">
                                <tr>
                                    <th scope="col" className="px-5 py-3 font-semibold">Task</th>
                                    <th scope="col" className="px-5 py-3 font-semibold">HelpMate</th>
                                    <th scope="col" className="px-5 py-3 text-right font-semibold">Fee</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {tasks.map((t, i) => (
                                    <tr key={i} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5"><p className="font-semibold text-neutral-darkest">{t.title}</p><p className="text-xs text-neutral-medium">{new Date(t.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p></td>
                                        <td className="px-5 py-3.5 text-neutral-dark">{t.helper}</td>
                                        <td className="px-5 py-3.5 text-right font-bold tabular-nums text-neutral-darkest">{money(t.fee)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </>
    );
};

export default PaymentInsights;
