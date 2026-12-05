import React, { useState, useEffect } from 'react';
import { Star, Trash2, Search, MessageSquareQuote } from 'lucide-react';
import api from '../../services/api';
import { Button, Card, PageHeader, Avatar, EmptyState, Skeleton, inputCls, notify, confirmDialog } from '../../components/ui';

const Stars = ({ n, size = 14 }) => (
    <span className="inline-flex text-amber-400" aria-label={`${n} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map(i => <Star key={i} size={size} fill={i <= n ? 'currentColor' : 'none'} className={i <= n ? '' : 'text-slate-200'} />)}
    </span>
);

const ReviewManagement = () => {
    const [all, setAll] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRating, setFilterRating] = useState('all');

    const fetchReviews = async () => {
        try {
            const response = await api.get('/admin/reviews');
            setAll(response.data.data || response.data);
        } catch (error) {
            console.error('Failed to fetch reviews:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchReviews(); }, []);

    const handleDelete = async (review) => {
        const ok = await confirmDialog({ title: 'Delete this review?', message: `The ${review.rating}-star review for ${review.reviewee?.name || 'this HelpMate'} will be removed and their rating recalculated.`, confirmLabel: 'Delete review', tone: 'danger' });
        if (!ok) return;
        try {
            await api.delete(`/admin/reviews/${review.id}`);
            notify.success('Review deleted.');
            fetchReviews();
        } catch {
            notify.error('Failed to delete review.');
        }
    };

    const avg = all.length ? all.reduce((s, r) => s + Number(r.rating), 0) / all.length : 0;
    const dist = [5, 4, 3, 2, 1].map(n => ({ n, count: all.filter(r => Number(r.rating) === n).length }));
    const shown = all
        .filter(r => filterRating === 'all' || String(r.rating) === filterRating)
        .filter(r => !searchTerm || `${r.comment} ${r.reviewer?.name} ${r.reviewee?.name} ${r.task?.title}`.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <>
            <PageHeader eyebrow="Administration" title="Reviews" subtitle="Moderate feedback left for HelpMates. Remove anything abusive or fake." />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card className="h-fit">
                    <p className="text-sm font-medium text-neutral-medium">Average rating</p>
                    <div className="mt-1 flex items-end gap-3">
                        <p className="text-5xl font-extrabold tracking-tight text-neutral-darkest">{avg.toFixed(1)}</p>
                        <div className="pb-2"><Stars n={Math.round(avg)} size={18} /><p className="text-xs text-neutral-medium">{all.length} reviews</p></div>
                    </div>
                    <div className="mt-6 space-y-2">
                        {dist.map(({ n, count }) => (
                            <button key={n} onClick={() => setFilterRating(filterRating === String(n) ? 'all' : String(n))} aria-pressed={filterRating === String(n)}
                                className={`flex w-full items-center gap-3 rounded-lg px-2 py-1 text-sm transition ${filterRating === String(n) ? 'bg-primary-50' : 'hover:bg-slate-50'}`}>
                                <span className="w-8 font-semibold text-neutral-dark">{n} ★</span>
                                <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${all.length ? (count / all.length) * 100 : 0}%` }} /></span>
                                <span className="w-6 text-right tabular-nums text-neutral-medium">{count}</span>
                            </button>
                        ))}
                    </div>
                    {filterRating !== 'all' && <Button size="xs" variant="ghost" className="mt-3" onClick={() => setFilterRating('all')}>Clear filter</Button>}
                </Card>

                <div className="space-y-4 lg:col-span-2">
                    <div className="relative">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="search" aria-label="Search reviews" placeholder="Search comments, people or tasks…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`${inputCls} pl-10`} />
                    </div>
                    {loading ? [0, 1, 2].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />) : shown.length === 0 ? (
                        <EmptyState icon={MessageSquareQuote} title="No reviews found" />
                    ) : shown.map(r => (
                        <Card key={r.id}>
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <Avatar src={r.reviewer?.profile_photo} name={r.reviewer?.name} />
                                    <div>
                                        <p className="text-sm"><span className="font-semibold text-neutral-darkest">{r.reviewer?.name || 'Member'}</span> <span className="text-neutral-medium">reviewed</span> <span className="font-semibold text-neutral-darkest">{r.reviewee?.name || 'HelpMate'}</span></p>
                                        <div className="flex items-center gap-2"><Stars n={Number(r.rating)} /><span className="text-xs text-neutral-medium">{r.created_at && new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
                                    </div>
                                </div>
                                <Button size="xs" variant="ghost" icon={Trash2} className="text-red-600 hover:bg-red-50" onClick={() => handleDelete(r)} aria-label="Delete review">Delete</Button>
                            </div>
                            {r.comment && <p className="mt-3 text-sm leading-relaxed text-neutral-dark">“{r.comment}”</p>}
                            {r.task?.title && <p className="mt-3 text-xs text-neutral-medium">Task: {r.task.title}</p>}
                        </Card>
                    ))}
                </div>
            </div>
        </>
    );
};

export default ReviewManagement;
