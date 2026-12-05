import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Ban, RotateCcw, Users, HeartHandshake, Star, MapPin, Mail } from 'lucide-react';
import api from '../../services/api';
import { Button, Card, PageHeader, Avatar, Badge, EmptyState, Skeleton, Tabs, inputCls, notify, confirmDialog } from '../../components/ui';

const CONFIG = {
    user: {
        title: 'Users', noun: 'user', endpoint: '/admin/users', icon: Users, profile: (m) => `/profile/user/${m.id}`,
        subtitle: 'People with disabilities using ShareStrength. Verify identities and manage access.',
        isVerified: (m) => m.verification_status === 'verified',
        verifyParams: (v) => (v === 'all' ? {} : { verification_status: v === 'verified' ? 'verified' : 'pending' }),
    },
    helper: {
        title: 'HelpMates', noun: 'HelpMate', endpoint: '/admin/helpers', icon: HeartHandshake, profile: (m) => `/profile/helpmate/${m.id}`,
        subtitle: 'Caregivers offering help. Only verified HelpMates appear in search results.',
        isVerified: (m) => !!m.is_verified,
        verifyParams: (v) => (v === 'all' ? {} : { is_verified: v === 'verified' }),
    },
};

/** Shared admin table for users and HelpMates: search, filters, verify and suspend. */
const MemberManagement = ({ kind }) => {
    const cfg = CONFIG[kind];
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [verified, setVerified] = useState('all');
    const [suspended, setSuspended] = useState('all');
    const [busy, setBusy] = useState(null);

    useEffect(() => {
        const id = setTimeout(() => setQuery(search), 250);
        return () => clearTimeout(id);
    }, [search]);

    const fetchMembers = async () => {
        try {
            const params = { ...cfg.verifyParams(verified) };
            if (query) params.search = query;
            if (suspended !== 'all') params.is_suspended = suspended === 'suspended';
            const res = await api.get(cfg.endpoint, { params });
            setMembers(res.data.data || res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMembers();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, verified, suspended, kind]);

    const verify = async (m) => {
        const ok = await confirmDialog({ title: `Verify ${m.name}?`, message: kind === 'helper' ? 'They will appear in search results and can be hired.' : 'Their account will be marked as identity-verified.', confirmLabel: 'Verify' });
        if (!ok) return;
        setBusy(m.id);
        try {
            await api.put(`${cfg.endpoint}/${m.id}/verify`);
            notify.success(`${m.name} is now verified.`);
            fetchMembers();
        } catch {
            notify.error(`Failed to verify ${cfg.noun}.`);
        } finally {
            setBusy(null);
        }
    };

    const suspend = async (m, shouldSuspend) => {
        const ok = await confirmDialog({
            title: `${shouldSuspend ? 'Suspend' : 'Reinstate'} ${m.name}?`,
            message: shouldSuspend ? 'They will lose access to the platform until reinstated.' : 'They will regain full access.',
            confirmLabel: shouldSuspend ? 'Suspend' : 'Reinstate', tone: shouldSuspend ? 'danger' : 'primary',
        });
        if (!ok) return;
        setBusy(m.id);
        try {
            await api.put(`${cfg.endpoint}/${m.id}/suspend`, { suspend: shouldSuspend });
            notify.success(`${m.name} ${shouldSuspend ? 'suspended' : 'reinstated'}.`);
            fetchMembers();
        } catch {
            notify.error('Action failed.');
        } finally {
            setBusy(null);
        }
    };

    return (
        <>
            <PageHeader eyebrow="Administration" title={cfg.title} subtitle={cfg.subtitle} />
            <Card padded={false} className="overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center sm:p-5">
                    <div className="relative flex-1">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="search" aria-label={`Search ${cfg.title}`} placeholder="Search by name, email or skill…" value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputCls} py-2 pl-10`} />
                    </div>
                    <Tabs value={verified} onChange={setVerified} tabs={[{ value: 'all', label: 'All' }, { value: 'verified', label: 'Verified' }, { value: 'pending', label: 'Unverified' }]} />
                    <Tabs value={suspended} onChange={setSuspended} tabs={[{ value: 'all', label: 'Any status' }, { value: 'active', label: 'Active' }, { value: 'suspended', label: 'Suspended' }]} />
                </div>

                {loading ? (
                    <div className="space-y-3 p-5">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}</div>
                ) : members.length === 0 ? (
                    <div className="p-5"><EmptyState icon={cfg.icon} title={`No ${cfg.title.toLowerCase()} found`} description="Try adjusting the search or filters." /></div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-neutral-medium">
                                <tr>
                                    <th scope="col" className="px-5 py-3 font-semibold">{cfg.noun}</th>
                                    <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">{kind === 'helper' ? 'Skills & rating' : 'Location'}</th>
                                    <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                                    <th scope="col" className="px-5 py-3 text-right font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {members.map(m => {
                                    const isVerified = cfg.isVerified(m);
                                    return (
                                        <tr key={m.id} className={`transition hover:bg-slate-50/60 ${m.is_suspended ? 'bg-red-50/30' : ''}`}>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <Avatar src={m.profile_photo} name={m.name} />
                                                    <div className="min-w-0">
                                                        <Link to={cfg.profile(m)} className="font-semibold text-neutral-darkest hover:text-primary">{m.name}</Link>
                                                        <p className="flex items-center gap-1 truncate text-xs text-neutral-medium"><Mail size={11} />{m.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="hidden px-5 py-3.5 md:table-cell">
                                                {kind === 'helper' ? (
                                                    <div>
                                                        <p className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600"><Star size={12} fill="currentColor" />{m.rating ? Number(m.rating).toFixed(1) : 'New'}{m.completed_jobs != null && <span className="font-normal text-neutral-medium"> · {m.completed_jobs} jobs</span>}</p>
                                                        <p className="max-w-[260px] truncate text-xs text-neutral-medium">{m.skills}</p>
                                                    </div>
                                                ) : <span className="inline-flex items-center gap-1 text-neutral-medium"><MapPin size={13} />{m.location || m.address || '—'}</span>}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex flex-wrap gap-1.5">
                                                    {isVerified ? <Badge tone="green" dot>Verified</Badge> : <Badge tone="amber" dot>Unverified</Badge>}
                                                    {m.is_suspended && <Badge tone="red" dot>Suspended</Badge>}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex justify-end gap-2">
                                                    {!isVerified && <Button size="xs" variant="success" icon={ShieldCheck} loading={busy === m.id} onClick={() => verify(m)}>Verify</Button>}
                                                    {m.is_suspended
                                                        ? <Button size="xs" variant="secondary" icon={RotateCcw} onClick={() => suspend(m, false)}>Reinstate</Button>
                                                        : <Button size="xs" variant="ghost" icon={Ban} className="text-red-600 hover:bg-red-50" onClick={() => suspend(m, true)}>Suspend</Button>}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
                {!loading && members.length > 0 && <p className="border-t border-slate-100 px-5 py-3 text-xs text-neutral-medium">{members.length} {members.length === 1 ? cfg.noun : cfg.title.toLowerCase()}</p>}
            </Card>
        </>
    );
};

export default MemberManagement;
