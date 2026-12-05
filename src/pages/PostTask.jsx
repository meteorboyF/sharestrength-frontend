import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    Accessibility, Car, Home, Smile, Laptop, MoreHorizontal, MapPin, CalendarClock, Send, Star,
    Lightbulb, ShieldCheck, BadgeDollarSign, X, Users,
} from 'lucide-react';
import api from '../services/api';
import { Button, Card, PageHeader, Field, inputCls, Avatar, Badge, money, notify } from '../components/ui';

const SKILLS = [
    { name: 'Physical Assistance', icon: Accessibility, hint: 'Mobility, exercises, transfers' },
    { name: 'Transport & Errands', icon: Car, hint: 'Rides, shopping, appointments' },
    { name: 'Household Help', icon: Home, hint: 'Cleaning, cooking, laundry' },
    { name: 'Companionship', icon: Smile, hint: 'Reading, outings, conversation' },
    { name: 'Tech & Admin', icon: Laptop, hint: 'Devices, forms, paperwork' },
    { name: 'Other Support', icon: MoreHorizontal, hint: 'Interpreting and anything else' },
];

const URGENCY = [
    { level: 'Low', desc: 'This week', cls: 'peer-checked:border-slate-400 peer-checked:bg-slate-50' },
    { level: 'Medium', desc: 'In 1–2 days', cls: 'peer-checked:border-amber-400 peer-checked:bg-amber-50' },
    { level: 'High', desc: 'Today', cls: 'peer-checked:border-red-400 peer-checked:bg-red-50' },
];

const PostTask = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const directHelperId = searchParams.get('helper');
    const [directHelper, setDirectHelper] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [skillError, setSkillError] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        skill_required: '',
        urgency: 'Medium',
        hourly_rate: 25,
        location: '',
        scheduled_at: '',
        hours: 2,
    });

    useEffect(() => {
        if (!directHelperId) { setDirectHelper(null); return; }
        api.get(`/helpers/${directHelperId}`).then(res => setDirectHelper(res.data)).catch(() => setDirectHelper(null));
    }, [directHelperId]);

    const set = (name, value) => setFormData(f => ({ ...f, [name]: value }));
    const handleChange = (e) => set(e.target.name, e.target.value);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.skill_required) {
            setSkillError(true);
            notify.error('Please choose a category for your task.');
            document.getElementById('skill-group')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        setSubmitting(true);
        try {
            await api.post('/tasks', {
                title: formData.title,
                description: formData.description,
                location: formData.location || 'Remote',
                budget: Math.max(10, Number(formData.hourly_rate) || 10),
                urgency: formData.urgency,
                required_skills: [formData.skill_required],
                scheduled_at: formData.scheduled_at ? new Date(formData.scheduled_at).toISOString() : new Date().toISOString(),
                ...(directHelperId ? { helper_id: Number(directHelperId) } : {}),
            });
            notify.success(directHelper ? `Offer sent to ${directHelper.name}. They'll be notified to accept it.` : 'Task posted! HelpMates nearby can now apply.');
            navigate('/dashboard');
        } catch (err) {
            notify.error('Failed to post task: ' + (err.response?.data?.message || err.message));
        } finally {
            setSubmitting(false);
        }
    };

    const skill = SKILLS.find(s => s.name === formData.skill_required);
    const estimate = (Number(formData.hourly_rate) || 0) * (Number(formData.hours) || 0);

    return (
        <>
            <PageHeader
                eyebrow={directHelper ? 'Direct hire' : 'New request'}
                title={directHelper ? `Send a task to ${directHelper.name.split(' ')[0]}` : 'Post a task'}
                subtitle="Describe what you need. Verified HelpMates nearby will apply, usually within minutes."
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-3" noValidate={false}>
                    {directHelper && (
                        <div className="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                            <Avatar src={directHelper.profile_photo} name={directHelper.name} size="lg" ring />
                            <div className="flex-1">
                                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Direct hire</p>
                                <p className="text-sm text-neutral-dark">This task goes straight to <span className="font-bold">{directHelper.name}</span>
                                    {directHelper.rating && <span className="ml-1 inline-flex items-center gap-0.5 font-semibold text-amber-600"><Star size={12} fill="currentColor" />{Number(directHelper.rating).toFixed(1)}</span>} as an offer.</p>
                            </div>
                            <Link to="/post-task" className="rounded-lg p-2 text-neutral-medium hover:bg-white hover:text-red-600" aria-label="Remove direct hire"><X size={18} /></Link>
                        </div>
                    )}

                    <Card>
                        <h2 className="mb-5 flex items-center gap-2 text-base font-bold text-neutral-darkest"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">1</span>What do you need?</h2>
                        <div className="space-y-5">
                            <Field label="Task title" htmlFor="title" required>
                                <input id="title" name="title" value={formData.title} onChange={handleChange} className={inputCls} placeholder="e.g. Help with weekly grocery shopping" maxLength={80} required />
                            </Field>
                            <Field label="Description" htmlFor="description" required hint={`${formData.description.length}/500 · Include times, access needs and anything the HelpMate should bring.`}>
                                <textarea id="description" name="description" rows="4" value={formData.description} onChange={handleChange} maxLength={500} className={inputCls} placeholder="Describe the task in detail…" required />
                            </Field>
                            <div id="skill-group">
                                <p className="mb-1.5 text-sm font-semibold text-neutral-dark">Category<span className="ml-0.5 text-red-500">*</span></p>
                                <div role="radiogroup" aria-label="Category" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    {SKILLS.map(({ name, icon: Icon, hint }) => {
                                        const active = formData.skill_required === name;
                                        return (
                                            <button type="button" role="radio" aria-checked={active} key={name}
                                                onClick={() => { set('skill_required', name); setSkillError(false); }}
                                                className={`flex flex-col items-start gap-2 rounded-xl border-2 p-3.5 text-left transition ${active ? 'border-primary bg-primary-50 ring-4 ring-primary/10' : skillError ? 'border-red-200 hover:border-red-300' : 'border-slate-200 hover:border-primary-200 hover:bg-slate-50'}`}>
                                                <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${active ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500'}`}><Icon size={18} /></span>
                                                <span>
                                                    <span className={`block text-sm font-semibold ${active ? 'text-primary-dark' : 'text-neutral-darkest'}`}>{name}</span>
                                                    <span className="block text-xs text-neutral-medium">{hint}</span>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {skillError && <p className="mt-2 text-xs font-medium text-red-600">Choose the category that fits best.</p>}
                            </div>
                        </div>
                    </Card>

                    <Card>
                        <h2 className="mb-5 flex items-center gap-2 text-base font-bold text-neutral-darkest"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">2</span>When and where?</h2>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <Field label="Location" htmlFor="location" hint="Leave empty for remote help">
                                <div className="relative">
                                    <MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input id="location" name="location" value={formData.location} onChange={handleChange} className={`${inputCls} pl-10`} placeholder="e.g. Dhanmondi, Dhaka" />
                                </div>
                            </Field>
                            <Field label="Date & time" htmlFor="scheduled_at" hint="Leave empty for as soon as possible">
                                <input id="scheduled_at" name="scheduled_at" type="datetime-local" value={formData.scheduled_at} onChange={handleChange} className={inputCls} />
                            </Field>
                        </div>
                        <fieldset className="mt-5">
                            <legend className="mb-1.5 text-sm font-semibold text-neutral-dark">Urgency</legend>
                            <div className="grid grid-cols-3 gap-3">
                                {URGENCY.map(u => (
                                    <label key={u.level} className="cursor-pointer">
                                        <input type="radio" name="urgency" value={u.level} checked={formData.urgency === u.level} onChange={handleChange} className="peer sr-only" />
                                        <span className={`block rounded-xl border-2 border-slate-200 p-3 text-center transition hover:bg-slate-50 peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20 ${u.cls}`}>
                                            <span className="block text-sm font-bold text-neutral-darkest">{u.level}</span>
                                            <span className="block text-xs text-neutral-medium">{u.desc}</span>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    </Card>

                    <Card>
                        <h2 className="mb-5 flex items-center gap-2 text-base font-bold text-neutral-darkest"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">3</span>Budget</h2>
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                            <Field label={`Hourly rate: ${money(formData.hourly_rate)}/hr`} htmlFor="hourly_rate" hint="Most tasks like this pay $18–$30/hr">
                                <input id="hourly_rate" name="hourly_rate" type="range" min="10" max="60" step="1" value={formData.hourly_rate} onChange={handleChange} className="w-full accent-primary" />
                                <div className="mt-1 flex justify-between text-xs text-slate-400"><span>$10</span><span>$60</span></div>
                            </Field>
                            <Field label="Estimated hours" htmlFor="hours" hint="Only used for the estimate. You pay for actual time.">
                                <div className="flex items-center gap-2">
                                    {[1, 2, 3, 4].map(h => (
                                        <button type="button" key={h} onClick={() => set('hours', h)} aria-pressed={Number(formData.hours) === h}
                                            className={`h-10 flex-1 rounded-xl border-2 text-sm font-bold transition ${Number(formData.hours) === h ? 'border-primary bg-primary-50 text-primary' : 'border-slate-200 text-neutral-dark hover:bg-slate-50'}`}>{h}h</button>
                                    ))}
                                </div>
                            </Field>
                        </div>
                    </Card>

                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <Button variant="ghost" to="/dashboard">Cancel</Button>
                        <Button type="submit" size="lg" icon={Send} loading={submitting}>{directHelper ? `Send offer to ${directHelper.name.split(' ')[0]}` : 'Post task'}</Button>
                    </div>
                </form>

                {/* Live preview */}
                <aside className="lg:col-span-2">
                    <div className="space-y-6 lg:sticky lg:top-24">
                        <div>
                            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-medium">Preview: what HelpMates see</p>
                            <Card className="relative overflow-hidden">
                                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary to-primary-light" />
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary">{skill ? <skill.icon size={20} /> : <Users size={20} />}</span>
                                        <div>
                                            <p className="font-bold text-neutral-darkest">{formData.title || 'Your task title'}</p>
                                            <p className="text-xs text-neutral-medium">{formData.skill_required || 'Category'}</p>
                                        </div>
                                    </div>
                                    <Badge tone={formData.urgency === 'High' ? 'red' : formData.urgency === 'Medium' ? 'amber' : 'gray'}>{formData.urgency}</Badge>
                                </div>
                                <p className="mt-4 line-clamp-4 min-h-[3rem] text-sm text-neutral-medium">{formData.description || 'Your description will appear here.'}</p>
                                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-4 text-xs text-neutral-medium">
                                    <span className="inline-flex items-center gap-1"><MapPin size={13} />{formData.location || 'Remote'}</span>
                                    <span className="inline-flex items-center gap-1"><CalendarClock size={13} />{formData.scheduled_at ? new Date(formData.scheduled_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'As soon as possible'}</span>
                                </div>
                                <div className="mt-4 flex items-end justify-between rounded-xl bg-slate-50 p-4">
                                    <div>
                                        <p className="text-xs text-neutral-medium">Rate</p>
                                        <p className="text-xl font-extrabold text-neutral-darkest">{money(formData.hourly_rate)}<span className="text-sm font-medium text-neutral-medium">/hr</span></p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-neutral-medium">Est. total ({formData.hours}h)</p>
                                        <p className="text-xl font-extrabold text-primary">{money(estimate)}</p>
                                    </div>
                                </div>
                            </Card>
                        </div>

                        <Card className="bg-primary-50/50">
                            <ul className="space-y-4 text-sm">
                                {[
                                    [Lightbulb, 'Be specific', 'Times, access needs and what to bring help HelpMates decide fast.'],
                                    [BadgeDollarSign, 'Fair, transparent pay', 'Billing is by actual time, rounded up to the nearest half hour.'],
                                    [ShieldCheck, 'Verified community', 'Every HelpMate is identity-checked by our team.'],
                                ].map(([Icon, title, text]) => (
                                    <li key={title} className="flex gap-3">
                                        <Icon size={18} className="mt-0.5 flex-shrink-0 text-primary" />
                                        <span><span className="font-semibold text-neutral-darkest">{title}.</span> <span className="text-neutral-medium">{text}</span></span>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    </div>
                </aside>
            </div>
        </>
    );
};

export default PostTask;
