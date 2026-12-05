import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Star, BadgeCheck, Briefcase, MessageCircle, X, SlidersHorizontal } from 'lucide-react';
import api from '../services/api';
import { Button, Card, PageHeader, Avatar, EmptyState, Skeleton, inputCls, money, notify } from '../components/ui';

const SKILL_CHIPS = ['Mobility Support', 'Transport & Errands', 'Household Help', 'Companionship', 'Tech & Admin', 'Sign Language', 'Nursing'];

const FindHelper = () => {
    const navigate = useNavigate();
    const [helpers, setHelpers] = useState([]);
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [skillFilter, setSkillFilter] = useState('');
    const [sort, setSort] = useState('rating');
    const [loading, setLoading] = useState(true);

    // Debounce typing so we don't refetch on every keystroke.
    useEffect(() => {
        const id = setTimeout(() => setQuery(search), 250);
        return () => clearTimeout(id);
    }, [search]);

    useEffect(() => {
        let alive = true;
        setLoading(true);
        const params = {};
        if (query) params.search = query;
        if (skillFilter) params.skill = skillFilter;
        api.get('/helpers', { params })
            .then(res => { if (alive) setHelpers(res.data); })
            .catch(err => console.error('Failed to fetch helpers:', err))
            .finally(() => { if (alive) setLoading(false); });
        return () => { alive = false; };
    }, [query, skillFilter]);

    const sorted = [...helpers].sort((a, b) => {
        if (sort === 'price') return (a.hourly_rate || 0) - (b.hourly_rate || 0);
        if (sort === 'jobs') return (b.completed_jobs || 0) - (a.completed_jobs || 0);
        return (b.rating || 0) - (a.rating || 0);
    });

    const message = async (helper) => {
        try {
            const res = await api.post('/conversations/get-or-create', { other_user_id: helper.id, other_user_type: 'helper' });
            navigate(`/messages/${res.data.id}`);
        } catch {
            notify.error('Could not start chat. Please try again.');
        }
    };

    const skillsOf = (h) => (h.skills ? String(h.skills).split(',').map(s => s.trim()).filter(Boolean) : []);

    return (
        <>
            <PageHeader eyebrow="Community" title="Find a HelpMate" subtitle="Browse verified caregivers, check their reviews, and hire directly." />

            <Card className="mb-6">
                <div className="flex flex-col gap-3 md:flex-row">
                    <div className="relative flex-1">
                        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="search" aria-label="Search HelpMates" placeholder="Search by name, skill, location or keyword…" className={`${inputCls} pl-11`} value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <div className="relative md:w-56">
                        <SlidersHorizontal size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className={`${inputCls} pl-10`}>
                            <option value="rating">Top rated</option>
                            <option value="jobs">Most experienced</option>
                            <option value="price">Lowest rate</option>
                        </select>
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    {SKILL_CHIPS.map(s => {
                        const active = skillFilter === s;
                        return (
                            <button key={s} onClick={() => setSkillFilter(active ? '' : s)} aria-pressed={active}
                                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${active ? 'bg-primary text-white shadow-glow' : 'bg-slate-100 text-slate-600 hover:bg-primary-50 hover:text-primary'}`}>
                                {s}{active && <X size={12} />}
                            </button>
                        );
                    })}
                </div>
            </Card>

            <p className="mb-4 text-sm text-neutral-medium" aria-live="polite">
                {loading ? 'Searching…' : `${sorted.length} HelpMate${sorted.length === 1 ? '' : 's'} available`}
            </p>

            {loading ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-72 rounded-2xl" />)}</div>
            ) : sorted.length === 0 ? (
                <EmptyState icon={Search} title="No HelpMates match your search" description="Try a different keyword or clear the skill filter."
                    action={<Button variant="secondary" size="sm" onClick={() => { setSearch(''); setSkillFilter(''); }}>Clear filters</Button>} />
            ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {sorted.map(helper => (
                        <Card key={helper.id} padded={false} className="group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lift">
                            <div className="h-16 bg-gradient-to-r from-primary-100 via-violet-50 to-emerald-50" />
                            <div className="-mt-9 flex-1 px-5 pb-5">
                                <div className="flex items-end justify-between">
                                    <Avatar src={helper.profile_photo} name={helper.name} size="lg" ring className="!h-16 !w-16" />
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                                        <Star size={12} fill="currentColor" />{helper.rating ? Number(helper.rating).toFixed(1) : 'New'}
                                    </span>
                                </div>
                                <div className="mt-3 flex items-center gap-1.5">
                                    <h3 className="text-lg font-bold text-neutral-darkest">{helper.name}</h3>
                                    {helper.is_verified && <BadgeCheck size={18} className="text-primary" aria-label="Verified" />}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-medium">
                                    <span className="inline-flex items-center gap-1"><MapPin size={12} />{helper.location || 'Remote'}</span>
                                    {helper.completed_jobs != null && <span className="inline-flex items-center gap-1"><Briefcase size={12} />{helper.completed_jobs} jobs</span>}
                                </div>
                                {helper.bio && <p className="mt-3 line-clamp-2 text-sm text-neutral-medium">{helper.bio}</p>}
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {skillsOf(helper).slice(0, 3).map(skill => (
                                        <span key={skill} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{skill}</span>
                                    ))}
                                    {skillsOf(helper).length > 3 && <span className="rounded-md px-1 py-0.5 text-xs text-slate-400">+{skillsOf(helper).length - 3}</span>}
                                </div>
                            </div>
                            <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                                <div className="mr-auto">
                                    {helper.hourly_rate && <p className="text-sm"><span className="text-lg font-extrabold text-neutral-darkest">{money(helper.hourly_rate)}</span><span className="text-neutral-medium">/hr</span></p>}
                                </div>
                                <Button size="sm" variant="ghost" onClick={() => message(helper)} aria-label={`Message ${helper.name}`}><MessageCircle size={16} /></Button>
                                <Button size="sm" variant="secondary" to={`/profile/helpmate/${helper.id}`}>Profile</Button>
                                <Button size="sm" to={`/post-task?helper=${helper.id}`}>Hire</Button>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </>
    );
};

export default FindHelper;
