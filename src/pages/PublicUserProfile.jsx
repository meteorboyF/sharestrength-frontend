import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Mail, Phone, MapPin, ArrowLeft, ShieldAlert, MessageCircle, CalendarDays, HeartPulse, UserX, Star } from 'lucide-react';
import api from '../services/api';
import { Button, Card, CardHeader, Avatar, Badge, EmptyState, Skeleton, notify } from '../components/ui';

/** Member profile as seen by a HelpMate — includes emergency contacts for safety. */
const PublicUserProfile = () => {
    const { userId } = useParams();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        api.get(`/users/${userId}`)
            .then(res => setUser(res.data))
            .catch(err => { console.error('Failed to fetch user profile:', err); setUser(null); })
            .finally(() => setLoading(false));
    }, [userId]);

    const message = async () => {
        try {
            const res = await api.post('/conversations/get-or-create', { other_user_id: Number(userId), other_user_type: 'user' });
            navigate(`/messages/${res.data.id}`);
        } catch {
            notify.error('Could not start chat. Please try again.');
        }
    };

    if (loading) return <div className="grid gap-6 lg:grid-cols-3"><Skeleton className="h-80 rounded-2xl" /><Skeleton className="h-80 rounded-2xl lg:col-span-2" /></div>;
    if (!user) return <Card><EmptyState icon={UserX} title="Member not found" action={<Button size="sm" variant="secondary" onClick={() => navigate(-1)}>Go back</Button>} /></Card>;

    const contacts = user.trusted_contacts || [];
    const phone = user.phone || user.phone_number;

    return (
        <>
            <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-medium hover:text-primary"><ArrowLeft size={16} />Back</button>
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="h-fit text-center">
                    <Avatar src={user.profile_photo_url || user.profile_photo} name={user.name} size="xl" className="mx-auto !h-28 !w-28 shadow-lift" />
                    <h1 className="mt-4 text-xl font-extrabold text-neutral-darkest">{user.name}</h1>
                    <div className="mt-2 flex justify-center gap-2"><Badge tone="violet">Member</Badge>{user.verification_status === 'verified' && <Badge tone="green" dot>Verified</Badge>}</div>
                    <ul className="mt-6 space-y-3 text-left text-sm">
                        {user.email && <li className="flex items-center gap-3"><Mail size={16} className="text-slate-400" /><span className="truncate">{user.email}</span></li>}
                        {phone && <li className="flex items-center gap-3"><Phone size={16} className="text-slate-400" /><a href={`tel:${phone}`} className="hover:text-primary">{phone}</a></li>}
                        {(user.address || user.location) && <li className="flex items-start gap-3"><MapPin size={16} className="mt-0.5 text-slate-400" /><span>{user.address || user.location}</span></li>}
                        {user.created_at && <li className="flex items-center gap-3"><CalendarDays size={16} className="text-slate-400" />Member since {new Date(user.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</li>}
                    </ul>
                    <div className="mt-6 flex gap-2">
                        <Button className="flex-1" icon={MessageCircle} onClick={message}>Message</Button>
                        {phone && <Button variant="secondary" icon={Phone} as="a" href={`tel:${phone}`} aria-label={`Call ${user.name}`} />}
                    </div>
                </Card>

                <div className="space-y-6 lg:col-span-2">
                    {user.disability_type && (
                        <Card>
                            <CardHeader title="Support needs" subtitle="Please read before starting a task" icon={HeartPulse} />
                            <p className="leading-relaxed text-neutral-dark">{user.disability_type}</p>
                        </Card>
                    )}

                    <Card className="border-red-100">
                        <CardHeader title="Emergency contacts" subtitle="Call these people if something goes wrong during a task" icon={ShieldAlert} />
                        {contacts.length === 0 ? (
                            <EmptyState compact icon={ShieldAlert} title="No emergency contacts listed" />
                        ) : (
                            <ul className="grid gap-3 sm:grid-cols-2">
                                {contacts.map(c => {
                                    const name = c.contact_name || c.name;
                                    const tel = c.contact_phone || c.phone;
                                    return (
                                        <li key={c.id} className={`rounded-2xl border p-4 ${c.is_primary ? 'border-red-200 bg-red-50/50' : 'border-slate-200'}`}>
                                            <div className="flex items-start gap-3">
                                                <Avatar name={name} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="flex items-center gap-1.5 font-semibold text-neutral-darkest">{name}{c.is_primary && <Star size={13} className="text-red-500" fill="currentColor" aria-label="Primary contact" />}</p>
                                                    <p className="text-sm text-neutral-medium">{c.relation || 'Contact'}</p>
                                                </div>
                                            </div>
                                            {tel && <Button size="sm" variant={c.is_primary ? 'danger' : 'secondary'} icon={Phone} as="a" href={`tel:${tel}`} className="mt-3 w-full">{tel}</Button>}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Card>
                </div>
            </div>
        </>
    );
};

export default PublicUserProfile;
