import React, { useState, useEffect } from 'react';
import { PlayCircle, Headphones, BookOpen, Search, X, Library, Star } from 'lucide-react';
import api from '../services/api';
import { PageHeader, EmptyState, Skeleton, Badge, inputCls } from '../components/ui';

const CAT = {
    video: { label: 'Videos', icon: PlayCircle, grad: 'from-violet-500 to-primary', tone: 'violet', action: 'Watch' },
    audio: { label: 'Audio', icon: Headphones, grad: 'from-cyan-500 to-sky-600', tone: 'cyan', action: 'Listen' },
    tutorial: { label: 'Guides', icon: BookOpen, grad: 'from-amber-400 to-orange-500', tone: 'amber', action: 'Read' },
};

const Resources = () => {
    const [filter, setFilter] = useState('all');
    const [q, setQ] = useState('');
    const [selected, setSelected] = useState(null);
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/resources')
            .then(res => setResources(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!selected) return;
        const onKey = (e) => { if (e.key === 'Escape') setSelected(null); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selected]);

    const shown = resources
        .filter(r => filter === 'all' || r.category === filter)
        .filter(r => !q || `${r.title} ${r.description}`.toLowerCase().includes(q.toLowerCase()));
    const featured = resources.find(r => r.is_featured) || resources[0];

    return (
        <>
            <PageHeader eyebrow="Learn" title="Resource library" subtitle="Sign-language lessons, audiobooks and step-by-step guides, all in accessible formats." />

            {featured && filter === 'all' && !q && (
                <button onClick={() => setSelected(featured)} className={`group relative mb-8 flex w-full flex-col overflow-hidden rounded-3xl bg-gradient-to-br ${CAT[featured.category]?.grad || CAT.video.grad} p-6 text-left text-white shadow-lift sm:flex-row sm:items-center sm:gap-8 sm:p-8`}>
                    <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
                    <span className="relative mb-4 flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur transition group-hover:scale-110 sm:mb-0">
                        {React.createElement(CAT[featured.category]?.icon || PlayCircle, { size: 32 })}
                    </span>
                    <span className="relative">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider"><Star size={11} fill="currentColor" />Featured</span>
                        <span className="mt-2 block text-2xl font-extrabold">{featured.title}</span>
                        <span className="mt-1 block max-w-2xl text-white/85">{featured.description}</span>
                    </span>
                </button>
            )}

            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by type">
                    {[['all', 'All', Library], ...Object.entries(CAT).map(([k, v]) => [k, v.label, v.icon])].map(([k, label, Icon]) => (
                        <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k}
                            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${filter === k ? 'bg-neutral-darkest text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-primary hover:ring-primary-200'}`}>
                            <Icon size={15} />{label}
                            <span className={`text-xs ${filter === k ? 'text-white/60' : 'text-slate-400'}`}>{k === 'all' ? resources.length : resources.filter(r => r.category === k).length}</span>
                        </button>
                    ))}
                </div>
                <div className="relative sm:w-72">
                    <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="search" aria-label="Search resources" placeholder="Search the library…" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} py-2 pl-10`} />
                </div>
            </div>

            {loading ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-64 rounded-2xl" />)}</div>
            ) : shown.length === 0 ? (
                <EmptyState icon={Library} title="Nothing found" description="Try a different search or filter." />
            ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {shown.map(r => {
                        const c = CAT[r.category] || CAT.tutorial;
                        return (
                            <button key={r.id} onClick={() => setSelected(r)} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left shadow-card transition hover:-translate-y-1 hover:shadow-lift focus-visible:ring-4 focus-visible:ring-primary/20">
                                <div className={`relative flex h-36 items-center justify-center bg-gradient-to-br ${c.grad}`}>
                                    {r.category === 'tutorial' && r.url && <img src={r.url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
                                    <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur transition group-hover:scale-110"><c.icon size={28} /></span>
                                </div>
                                <div className="flex flex-1 flex-col p-5">
                                    <div className="flex items-center justify-between"><Badge tone={c.tone}>{c.label.replace(/s$/, '')}</Badge>{r.file_size && r.file_size !== '—' && <span className="text-xs text-slate-400">{r.file_size}</span>}</div>
                                    <h3 className="mt-3 font-bold text-neutral-darkest group-hover:text-primary">{r.title}</h3>
                                    <p className="mt-1 line-clamp-2 flex-1 text-sm text-neutral-medium">{r.description}</p>
                                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary"><c.icon size={16} />{c.action} now</span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {selected && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
                    <div role="dialog" aria-modal="true" aria-label={selected.title} className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-scale-in">
                        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
                            <div>
                                <h2 className="font-bold text-neutral-darkest">{selected.title}</h2>
                                <p className="line-clamp-1 text-sm text-neutral-medium">{selected.description}</p>
                            </div>
                            <button onClick={() => setSelected(null)} className="rounded-lg p-1.5 text-neutral-medium hover:bg-slate-100" aria-label="Close"><X size={20} /></button>
                        </div>
                        <div className="flex flex-grow items-center justify-center overflow-auto bg-slate-950 p-4 sm:p-6">
                            {selected.category === 'video' && (
                                <video controls autoPlay className="max-h-[70vh] max-w-full rounded-lg"><source src={selected.url} type={selected.file_type || 'video/mp4'} />Your browser does not support video.</video>
                            )}
                            {selected.category === 'audio' && (
                                <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-8">
                                    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-lg"><Headphones size={40} /></span>
                                    <p className="text-center font-semibold text-white">{selected.title}</p>
                                    <audio controls autoPlay className="w-full"><source src={selected.url} type={selected.file_type || 'audio/mpeg'} />Your browser does not support audio.</audio>
                                </div>
                            )}
                            {selected.category === 'tutorial' && <img src={selected.url} alt={selected.title} className="max-h-[70vh] max-w-full rounded-lg object-contain" />}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default Resources;
