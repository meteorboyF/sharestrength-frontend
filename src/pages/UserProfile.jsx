import React, { useState, useEffect, useRef } from 'react';
import { Camera, Save, User, Phone, MapPin, FileText, Sparkles, Eye, CheckCircle2, Circle, Banknote, HeartPulse, Mail } from 'lucide-react';
import api from '../services/api';
import { roleOf } from '../components/AppShell';
import { Button, Card, CardHeader, PageHeader, Avatar, Field, inputCls, Skeleton, notify } from '../components/ui';

const SKILL_SUGGESTIONS = ['Mobility Support', 'Physical Assistance', 'Transport & Errands', 'Driving', 'Household Help', 'Cooking', 'Companionship', 'Reading Assistance', 'Tech & Admin', 'Sign Language', 'Nursing'];

/** Account settings for members and HelpMates (route: /my-profile). */
const UserProfile = () => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({});
    const [selectedImage, setSelectedImage] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        api.get('/me')
            .then(res => { setUser(res.data); setFormData(res.data); localStorage.setItem('user', JSON.stringify(res.data)); })
            .catch(err => { console.error('Failed to fetch user:', err); notify.error('Failed to load profile data.'); })
            .finally(() => setLoading(false));
    }, []);

    const role = roleOf(user);
    const isHelper = role === 'helpmate';
    const set = (name, value) => setFormData(prev => ({ ...prev, [name]: value }));
    const handleChange = (e) => set(e.target.name, e.target.value);
    const skills = String(formData.skills || '').split(',').map(s => s.trim()).filter(Boolean);
    const toggleSkill = (s) => set('skills', (skills.includes(s) ? skills.filter(x => x !== s) : [...skills, s]).join(', '));

    const fields = ['name', 'phone', 'location', 'bio', ...(isHelper ? ['skills', 'hourly_rate'] : ['address', 'disability_type'])];
    const editable = ['name', 'email', ...fields.filter(f => f !== 'name')];
    const dirty = !!selectedImage || (user && editable.some(k => String(formData[k] ?? '') !== String(user[k] ?? '')));
    const checklist = [
        ['Profile photo', !!(previewImage || formData.profile_photo)],
        ...fields.map(f => [{ name: 'Full name', phone: 'Phone number', location: 'Area', bio: 'About you', skills: 'Skills', hourly_rate: 'Hourly rate', address: 'Home address', disability_type: 'Support needs' }[f], !!String(formData[f] ?? '').trim()]),
    ];
    const pct = Math.round((checklist.filter(c => c[1]).length / checklist.length) * 100);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setSelectedImage(file);
        setPreviewImage(URL.createObjectURL(file));
    };

    const reset = () => {
        setFormData(user);
        setSelectedImage(null);
        setPreviewImage(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const submitData = new FormData();
            submitData.append('_method', 'PUT');
            editable.forEach(key => {
                if (formData[key] !== null && formData[key] !== undefined) submitData.append(key, formData[key]);
            });
            if (selectedImage) submitData.append('profile_photo', selectedImage);
            const response = await api.post('/me', submitData, { headers: { 'Content-Type': 'multipart/form-data' } });
            const updated = response.data.user;
            setUser(updated);
            setFormData(updated);
            setSelectedImage(null);
            setPreviewImage(null);
            localStorage.setItem('user', JSON.stringify({ ...updated, account_type: updated.account_type || user.account_type }));
            window.dispatchEvent(new Event('user:updated'));
            notify.success('Profile saved.');
        } catch (error) {
            notify.error(error.response?.data?.message || 'Failed to update profile.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <><Skeleton className="mb-6 h-10 w-64" /><div className="grid gap-6 lg:grid-cols-3"><Skeleton className="h-80 rounded-2xl" /><Skeleton className="h-[30rem] rounded-2xl lg:col-span-2" /></div></>;
    if (!user) return null;

    return (
        <form onSubmit={handleSubmit}>
            <PageHeader eyebrow="Account" title="Profile & settings" subtitle={isHelper ? 'A complete profile helps members choose you with confidence.' : 'Keep your details up to date so HelpMates can support you well.'}
                actions={<>
                    <Button variant="secondary" icon={Eye} to={isHelper ? `/profile/helpmate/${user.id}` : `/profile/user/${user.id}`}>Preview public profile</Button>
                </>} />

            <div className="grid gap-6 lg:grid-cols-3">
                <aside className="space-y-6">
                    <Card className="text-center">
                        <div className="relative mx-auto w-fit">
                            <Avatar src={previewImage || formData.profile_photo_url || formData.profile_photo} name={formData.name} size="xl" className="!h-28 !w-28 shadow-lift" />
                            <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-glow ring-4 ring-white transition hover:bg-primary-dark" aria-label="Change profile photo">
                                <Camera size={18} />
                            </button>
                            <input ref={fileInputRef} type="file" accept="image/*" className="sr-only" onChange={handleImageChange} />
                        </div>
                        <p className="mt-4 font-bold text-neutral-darkest">{formData.name}</p>
                        <p className="text-sm text-neutral-medium">{formData.email}</p>
                        {previewImage && <p className="mt-2 text-xs font-medium text-primary">New photo selected. Save to apply.</p>}
                    </Card>

                    <Card>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="font-bold text-neutral-darkest">Profile strength</h2>
                            <span className={`text-sm font-bold ${pct === 100 ? 'text-emerald-600' : 'text-primary'}`}>{pct}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-primary to-primary-light'}`} style={{ width: `${pct}%` }} /></div>
                        <ul className="mt-4 space-y-2 text-sm">
                            {checklist.map(([label, ok]) => (
                                <li key={label} className={`flex items-center gap-2 ${ok ? 'text-neutral-medium line-through decoration-slate-300' : 'text-neutral-dark'}`}>
                                    {ok ? <CheckCircle2 size={16} className="text-emerald-500" /> : <Circle size={16} className="text-slate-300" />}{label}
                                </li>
                            ))}
                        </ul>
                    </Card>
                </aside>

                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader title="Personal details" icon={User} />
                        <div className="grid gap-5 sm:grid-cols-2">
                            <Field label="Full name" htmlFor="p-name" required><input id="p-name" name="name" className={inputCls} value={formData.name || ''} onChange={handleChange} required autoComplete="name" /></Field>
                            <Field label="Email" htmlFor="p-email" required>
                                <div className="relative"><Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input id="p-email" name="email" type="email" className={`${inputCls} pl-10`} value={formData.email || ''} onChange={handleChange} required autoComplete="email" /></div>
                            </Field>
                            <Field label="Phone" htmlFor="p-phone">
                                <div className="relative"><Phone size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input id="p-phone" name="phone" type="tel" className={`${inputCls} pl-10`} value={formData.phone || ''} onChange={handleChange} autoComplete="tel" /></div>
                            </Field>
                            <Field label="Area" htmlFor="p-location" hint="Shown on your public profile">
                                <div className="relative"><MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input id="p-location" name="location" className={`${inputCls} pl-10`} value={formData.location || ''} onChange={handleChange} placeholder="e.g. Dhanmondi, Dhaka" /></div>
                            </Field>
                            {!isHelper && (
                                <Field label="Home address" htmlFor="p-address" hint="Only shared with HelpMates you hire" className="sm:col-span-2"><input id="p-address" name="address" className={inputCls} value={formData.address || ''} onChange={handleChange} autoComplete="street-address" /></Field>
                            )}
                            <Field label="About you" htmlFor="p-bio" hint={`${String(formData.bio || '').length}/400`} className="sm:col-span-2">
                                <textarea id="p-bio" name="bio" rows="4" maxLength={400} className={inputCls} value={formData.bio || ''} onChange={handleChange} placeholder={isHelper ? 'Your experience, certifications and what you enjoy helping with…' : 'A little about you and the kind of help you look for…'} />
                            </Field>
                        </div>
                    </Card>

                    {isHelper ? (
                        <Card>
                            <CardHeader title="Work profile" subtitle="Used to match you with the right tasks" icon={Sparkles} />
                            <p className="mb-2 text-sm font-semibold text-neutral-dark">Skills</p>
                            <div className="flex flex-wrap gap-2">
                                {[...new Set([...SKILL_SUGGESTIONS, ...skills])].map(s => {
                                    const on = skills.includes(s);
                                    return (
                                        <button type="button" key={s} onClick={() => toggleSkill(s)} aria-pressed={on}
                                            className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${on ? 'bg-primary text-white shadow-glow' : 'bg-slate-100 text-slate-600 hover:bg-primary-50 hover:text-primary'}`}>
                                            {on && '✓ '}{s}
                                        </button>
                                    );
                                })}
                            </div>
                            <Field label="Hourly rate (USD)" htmlFor="p-rate" hint="Members see this on your profile" className="mt-5 sm:w-60">
                                <div className="relative"><Banknote size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input id="p-rate" name="hourly_rate" type="number" min="5" max="200" className={`${inputCls} pl-10`} value={formData.hourly_rate || ''} onChange={handleChange} /></div>
                            </Field>
                        </Card>
                    ) : (
                        <Card>
                            <CardHeader title="Support needs" subtitle="Helps HelpMates prepare. Only shown to people you work with." icon={HeartPulse} />
                            <Field label="Describe your disability or access needs" htmlFor="p-needs">
                                <textarea id="p-needs" name="disability_type" rows="3" className={inputCls} value={formData.disability_type || ''} onChange={handleChange} placeholder="e.g. Wheelchair user; need step-free access and help with transfers" />
                            </Field>
                        </Card>
                    )}

                    <div className={`sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-2xl border bg-white/95 p-3 pl-5 shadow-lift backdrop-blur transition ${dirty ? 'border-primary-200 opacity-100' : 'pointer-events-none border-slate-200 opacity-0'}`} aria-hidden={!dirty}>
                        <p className="flex items-center gap-2 text-sm font-medium text-neutral-dark"><FileText size={16} className="text-primary" />You have unsaved changes</p>
                        <div className="flex gap-2">
                            <Button type="button" variant="ghost" onClick={reset} tabIndex={dirty ? 0 : -1}>Discard</Button>
                            <Button type="submit" icon={Save} loading={saving} tabIndex={dirty ? 0 : -1}>Save changes</Button>
                        </div>
                    </div>
                </div>
            </div>
        </form>
    );
};

export default UserProfile;
