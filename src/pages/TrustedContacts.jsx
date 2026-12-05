import React, { useState, useEffect } from 'react';
import { UserPlus, Phone, Star, Trash2, ShieldCheck, Siren, Users, Heart } from 'lucide-react';
import api from '../services/api';
import { Button, Card, PageHeader, Avatar, Badge, EmptyState, Modal, Field, inputCls, Skeleton, notify, confirmDialog } from '../components/ui';

const RELATIONS = ['Parent', 'Sibling', 'Spouse', 'Child', 'Friend', 'Neighbour', 'Doctor', 'Other'];

const normalize = (c) => ({ ...c, name: c.contact_name || c.name, phone: c.contact_phone || c.phone, relation: c.relation });

const TrustedContacts = () => {
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [newContact, setNewContact] = useState({ name: '', relation: '', phone: '' });

    useEffect(() => {
        api.get('/trusted-contacts')
            .then(res => setContacts(res.data.map(normalize)))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    const handleAddContact = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const response = await api.post('/trusted-contacts', { ...newContact, is_primary: contacts.length === 0 });
            setContacts([...contacts, normalize(response.data)]);
            setNewContact({ name: '', relation: '', phone: '' });
            setShowForm(false);
            notify.success(`${newContact.name} added to your trusted contacts.`);
        } catch (err) {
            notify.error('Failed to add contact: ' + (err.response?.data?.message || err.message));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (contact) => {
        const ok = await confirmDialog({ title: `Remove ${contact.name}?`, message: 'They will no longer be alerted when you trigger an SOS.', confirmLabel: 'Remove', tone: 'danger' });
        if (!ok) return;
        try {
            await api.delete(`/trusted-contacts/${contact.id}`);
        } catch (err) {
            console.warn('Delete endpoint unavailable, removing locally', err);
        }
        setContacts(contacts.filter(c => c.id !== contact.id));
        notify.info(`${contact.name} removed.`);
    };

    const setPrimary = async (contact) => {
        try {
            await api.put(`/trusted-contacts/${contact.id}`, { is_primary: true });
        } catch (err) {
            console.warn('Update endpoint unavailable, updating locally', err);
        }
        setContacts(contacts.map(c => ({ ...c, is_primary: c.id === contact.id })));
        notify.success(`${contact.name} is now your primary contact.`);
    };

    const sorted = [...contacts].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));

    return (
        <>
            <PageHeader eyebrow="Safety" title="Trusted contacts" subtitle="The people we alert, with your location, when you press SOS."
                actions={<Button icon={UserPlus} onClick={() => setShowForm(true)}>Add contact</Button>} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    {loading ? (
                        <div className="grid gap-4 sm:grid-cols-2">{[0, 1].map(i => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>
                    ) : sorted.length === 0 ? (
                        <EmptyState icon={Users} title="No trusted contacts yet" description="Add at least one person you trust. They'll be alerted instantly in an emergency."
                            action={<Button size="sm" icon={UserPlus} onClick={() => setShowForm(true)}>Add your first contact</Button>} />
                    ) : (
                        <ul className="grid gap-4 sm:grid-cols-2">
                            {sorted.map(c => (
                                <li key={c.id}>
                                    <Card className={`h-full ${c.is_primary ? 'ring-2 ring-primary/30 border-primary-200' : ''}`}>
                                        <div className="flex items-start gap-3">
                                            <Avatar name={c.name} size="lg" />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="truncate font-bold text-neutral-darkest">{c.name}</p>
                                                    {c.is_primary && <Badge tone="violet"><Star size={11} fill="currentColor" /> Primary</Badge>}
                                                </div>
                                                <p className="text-sm text-neutral-medium">{c.relation || 'Contact'}</p>
                                                <a href={`tel:${c.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"><Phone size={14} />{c.phone}</a>
                                            </div>
                                        </div>
                                        <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                                            <Button size="xs" variant="secondary" as="a" href={`tel:${c.phone}`} icon={Phone}>Call</Button>
                                            {!c.is_primary && <Button size="xs" variant="soft" icon={Star} onClick={() => setPrimary(c)}>Make primary</Button>}
                                            <Button size="xs" variant="ghost" icon={Trash2} className="ml-auto text-red-600 hover:bg-red-50" onClick={() => handleDelete(c)}>Remove</Button>
                                        </div>
                                    </Card>
                                </li>
                            ))}
                            <li>
                                <button onClick={() => setShowForm(true)} className="flex h-full min-h-[10rem] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-semibold text-neutral-medium transition hover:border-primary-200 hover:bg-primary-50/40 hover:text-primary">
                                    <UserPlus size={22} /> Add another contact
                                </button>
                            </li>
                        </ul>
                    )}
                </div>

                <aside className="space-y-6">
                    <Card className="bg-gradient-to-br from-red-50 via-white to-white">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-600"><Siren size={22} /></span>
                        <h2 className="mt-4 font-bold text-neutral-darkest">How SOS works</h2>
                        <ol className="mt-3 space-y-3 text-sm text-neutral-medium">
                            {['Press the red SOS button at the top of any page.', 'You get 3 seconds to cancel if it was an accident.', 'Every trusted contact and your active HelpMate get your message and location.'].map((s, i) => (
                                <li key={i} className="flex gap-3"><span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-700">{i + 1}</span>{s}</li>
                            ))}
                        </ol>
                    </Card>
                    <Card>
                        <div className="flex gap-3">
                            <ShieldCheck size={20} className="mt-0.5 flex-shrink-0 text-emerald-600" />
                            <p className="text-sm text-neutral-medium"><span className="font-semibold text-neutral-darkest">Your contacts stay private.</span> They're only used for emergency alerts and are never shown to HelpMates.</p>
                        </div>
                    </Card>
                </aside>
            </div>

            <Modal open={showForm} onClose={() => setShowForm(false)} title="Add a trusted contact" subtitle="We'll alert them if you trigger an SOS.">
                <form id="contact-form" onSubmit={handleAddContact} className="space-y-4">
                    <Field label="Full name" htmlFor="c-name" required>
                        <input id="c-name" className={inputCls} value={newContact.name} onChange={(e) => setNewContact({ ...newContact, name: e.target.value })} placeholder="e.g. Farhan Rahman" required autoFocus />
                    </Field>
                    <Field label="Relationship" required>
                        <div className="flex flex-wrap gap-2">
                            {RELATIONS.map(r => (
                                <button type="button" key={r} aria-pressed={newContact.relation === r} onClick={() => setNewContact({ ...newContact, relation: r })}
                                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${newContact.relation === r ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600 hover:bg-primary-50 hover:text-primary'}`}>
                                    {r}
                                </button>
                            ))}
                        </div>
                    </Field>
                    <Field label="Phone number" htmlFor="c-phone" required hint="Include the country code, e.g. +880">
                        <input id="c-phone" type="tel" className={inputCls} value={newContact.phone} onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })} placeholder="+880 1711-000000" required />
                    </Field>
                    {contacts.length === 0 && <p className="flex items-center gap-2 rounded-xl bg-primary-50 p-3 text-xs text-primary-dark"><Heart size={14} /> Your first contact becomes your primary contact.</p>}
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
                        <Button type="submit" loading={saving} disabled={!newContact.relation}>Save contact</Button>
                    </div>
                </form>
            </Modal>
        </>
    );
};

export default TrustedContacts;
