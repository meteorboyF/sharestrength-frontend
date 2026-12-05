import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, MessageCircle, Briefcase, Star, MapPin, Mail, Phone, CalendarDays, BadgeCheck, Pencil, UserX, Banknote, Quote,
} from 'lucide-react';
import api from '../services/api';
import authService from '../services/authService';
import { Button, Card, CardHeader, Avatar, Badge, EmptyState, Skeleton, money, notify } from '../components/ui';

const Stars = ({ n, size = 14 }) => (
  <span className="inline-flex text-amber-400" aria-label={`${n} out of 5`}>
    {[1, 2, 3, 4, 5].map(i => <Star key={i} size={size} fill={i <= Math.round(n) ? 'currentColor' : 'none'} className={i <= Math.round(n) ? '' : 'text-slate-200'} />)}
  </span>
);

const ProfileView = () => {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const currentUser = authService.getCurrentUser();
  const currentIsHelper = ['helpmate', 'caregiver'].includes(currentUser?.account_type || currentUser?.role);
  const currentIsPwd = !currentIsHelper && (currentUser?.account_type || currentUser?.role) !== 'admin';
  const isOwnProfile = currentUser && currentUser.id === parseInt(id) && currentIsHelper === (type === 'helpmate');

  useEffect(() => {
    setLoading(true);
    api.get(type === 'helpmate' ? `/helpers/${id}` : `/users/${id}`)
      .then(res => setProfile(res.data))
      .catch(err => { console.error('Error fetching profile:', err); setProfile(null); })
      .finally(() => setLoading(false));
  }, [id, type]);

  const startConversation = async () => {
    try {
      const res = await api.post('/conversations/get-or-create', { other_user_id: Number(id), other_user_type: type === 'helpmate' ? 'helper' : 'user' });
      navigate(`/messages/${res.data.id}`);
    } catch (err) {
      notify.error('Could not start a conversation: ' + (err.response?.data?.message || err.message));
    }
  };

  if (loading) {
    return <div className="space-y-6"><Skeleton className="h-56 rounded-3xl" /><div className="grid gap-6 lg:grid-cols-3"><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-64 rounded-2xl lg:col-span-2" /></div></div>;
  }

  if (!profile) {
    return <Card><EmptyState icon={UserX} title="Profile not found" description="This person may have left the platform." action={<Button size="sm" variant="secondary" onClick={() => navigate(-1)}>Go back</Button>} /></Card>;
  }

  const isHelper = type === 'helpmate' || ['caregiver', 'helpmate'].includes(profile.role);
  const skills = profile.skills ? String(profile.skills).split(',').map(s => s.trim()).filter(Boolean) : [];
  const reviews = profile.reviews || [];
  const memberSince = profile.created_at ? new Date(profile.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : null;

  return (
    <>
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-medium hover:text-primary"><ArrowLeft size={16} />Back</button>

      <Card padded={false} className="mb-6 overflow-hidden">
        <div className="relative h-36 bg-gradient-to-r from-primary-dark via-primary to-primary-light sm:h-44">
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,.35) 0, transparent 40%), radial-gradient(circle at 80% 20%, rgba(52,211,153,.5) 0, transparent 35%)' }} />
        </div>
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="-mt-14 flex flex-col gap-4 sm:flex-row sm:items-end">
            <Avatar src={profile.profile_photo_url || profile.profile_photo} name={profile.name} size="xl" className="!h-28 !w-28 ring-4 ring-white shadow-lift" />
            <div className="pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-neutral-darkest">{profile.name}</h1>
                {(profile.is_verified || profile.verification_status === 'verified') && <BadgeCheck size={22} className="text-primary" aria-label="Verified" />}
                <Badge tone={isHelper ? 'green' : 'violet'}>{isHelper ? 'HelpMate' : 'Member'}</Badge>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-medium">
                {profile.location && <span className="inline-flex items-center gap-1"><MapPin size={14} />{profile.location}</span>}
                {memberSince && <span className="inline-flex items-center gap-1"><CalendarDays size={14} />Joined {memberSince}</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {isOwnProfile ? (
              <Button icon={Pencil} to="/my-profile">Edit profile</Button>
            ) : (
              <>
                <Button variant="secondary" icon={MessageCircle} onClick={startConversation}>Message</Button>
                {isHelper && currentIsPwd && <Button icon={Briefcase} to={`/post-task?helper=${id}`}>Hire {profile.name.split(' ')[0]}</Button>}
              </>
            )}
          </div>
        </div>
        {isHelper && (
          <div className="grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100">
            <div className="p-4 text-center"><p className="text-xl font-extrabold text-neutral-darkest">{profile.rating ? Number(profile.rating).toFixed(1) : 'New'}</p><div className="flex justify-center"><Stars n={profile.rating || 0} size={12} /></div></div>
            <div className="p-4 text-center"><p className="text-xl font-extrabold text-neutral-darkest">{profile.completed_jobs ?? 0}</p><p className="text-xs text-neutral-medium">Jobs completed</p></div>
            <div className="p-4 text-center"><p className="text-xl font-extrabold text-neutral-darkest">{profile.hourly_rate ? money(profile.hourly_rate) : '—'}</p><p className="text-xs text-neutral-medium">Per hour</p></div>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <aside className="space-y-6">
          <Card>
            <CardHeader title="Contact" />
            <ul className="space-y-3 text-sm">
              {profile.email && <li className="flex items-center gap-3"><Mail size={16} className="text-slate-400" /><a href={`mailto:${profile.email}`} className="truncate text-neutral-dark hover:text-primary">{profile.email}</a></li>}
              {profile.phone && <li className="flex items-center gap-3"><Phone size={16} className="text-slate-400" /><a href={`tel:${profile.phone}`} className="text-neutral-dark hover:text-primary">{profile.phone}</a></li>}
              {profile.location && <li className="flex items-center gap-3"><MapPin size={16} className="text-slate-400" /><span className="text-neutral-dark">{profile.location}</span></li>}
            </ul>
          </Card>
          {isHelper && skills.length > 0 && (
            <Card>
              <CardHeader title="Skills" />
              <div className="flex flex-wrap gap-2">{skills.map(s => <span key={s} className="rounded-lg bg-primary-50 px-2.5 py-1 text-sm font-medium text-primary-dark">{s}</span>)}</div>
            </Card>
          )}
          {!isHelper && profile.disability_type && (
            <Card>
              <CardHeader title="Support needs" />
              <p className="text-sm text-neutral-dark">{profile.disability_type}</p>
            </Card>
          )}
        </aside>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="About" />
            <p className="leading-relaxed text-neutral-dark">{profile.bio || `${profile.name.split(' ')[0]} hasn't written a bio yet.`}</p>
          </Card>

          {isHelper && (
            <Card>
              <CardHeader title="Reviews" subtitle={reviews.length ? `${reviews.length} review${reviews.length === 1 ? '' : 's'} from members` : undefined} icon={Star} />
              {reviews.length === 0 ? (
                <EmptyState compact icon={Quote} title="No reviews yet" description="Reviews appear after completed tasks." />
              ) : (
                <ul className="space-y-4">
                  {reviews.map(r => (
                    <li key={r.id} className="rounded-2xl bg-slate-50 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={r.reviewer?.profile_photo} name={r.reviewer?.name} size="sm" />
                          <div><p className="text-sm font-semibold text-neutral-darkest">{r.reviewer?.name || 'Member'}</p><Stars n={r.rating} size={12} /></div>
                        </div>
                        <span className="text-xs text-neutral-medium">{r.created_at && new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                      {r.comment && <p className="mt-3 text-sm leading-relaxed text-neutral-dark">“{r.comment}”</p>}
                      {r.task?.title && <p className="mt-2 inline-flex items-center gap-1 text-xs text-neutral-medium"><Banknote size={12} />{r.task.title}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
};

export default ProfileView;
