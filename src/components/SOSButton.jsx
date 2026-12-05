import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Siren, Phone, MapPin, X, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

const QUICK_MESSAGES = ['I have fallen and need help', 'Medical emergency', 'I feel unsafe', 'My wheelchair broke down'];

/**
 * Emergency SOS: alerts the user's trusted contacts (and any active HelpMate)
 * with a message and current location.
 */
const SOSButton = () => {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState(QUICK_MESSAGES[0]);
    const [contacts, setContacts] = useState([]);
    const [location, setLocation] = useState(null);
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState(null);
    const [countdown, setCountdown] = useState(null);

    useEffect(() => {
        if (!open) return;
        setResult(null);
        api.get('/trusted-contacts').then(res => setContacts(res.data || [])).catch(() => setContacts([]));
        if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(
                (pos) => setLocation(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`),
                () => setLocation(null),
                { timeout: 5000 }
            );
        }
    }, [open]);

    // 3-second cancellable countdown before the alert is sent.
    useEffect(() => {
        if (countdown === null) return;
        if (countdown === 0) {
            setCountdown(null);
            send();
            return;
        }
        const id = setTimeout(() => setCountdown(c => c - 1), 1000);
        return () => clearTimeout(id);
    }, [countdown]);

    const send = async () => {
        setSending(true);
        try {
            const res = await api.post('/sos', { message, location });
            setResult(res.data);
        } catch (err) {
            alert('Could not send SOS: ' + (err.response?.data?.message || err.message));
        } finally {
            setSending(false);
        }
    };

    const close = () => { setOpen(false); setCountdown(null); };

    return (
        <>
            <button
                onClick={() => setOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-red-500 to-red-600 px-4 text-sm font-bold text-white shadow-md shadow-red-200 hover:from-red-600 hover:to-red-700 transition animate-pulse-slow"
                aria-label="Emergency SOS"
            >
                <Siren size={18} /> SOS
            </button>

            {open && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="sos-title">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up">
                        <div className="bg-gradient-to-r from-red-600 to-rose-500 text-white p-5 flex items-start justify-between">
                            <div>
                                <h2 id="sos-title" className="text-xl font-extrabold flex items-center gap-2"><Siren /> Emergency SOS</h2>
                                <p className="text-sm text-red-100 mt-1">Instantly alert your trusted contacts and active HelpMate.</p>
                            </div>
                            <button onClick={close} className="p-1 rounded-full hover:bg-white/20" aria-label="Close"><X size={20} /></button>
                        </div>

                        {result ? (
                            <div className="p-6 text-center space-y-4">
                                <CheckCircle2 className="mx-auto text-green-500" size={56} />
                                <h3 className="text-lg font-bold text-neutral-darkest">Help is on the way</h3>
                                <p className="text-sm text-neutral-medium">
                                    Alert sent to {result.notified.length} trusted contact{result.notified.length === 1 ? '' : 's'} with your location.
                                </p>
                                <ul className="text-left space-y-2">
                                    {result.notified.map((c, i) => (
                                        <li key={i} className="flex items-center justify-between bg-neutral-50 rounded-lg px-3 py-2">
                                            <span className="text-sm"><span className="font-semibold">{c.name}</span> <span className="text-neutral-medium">· {c.relation}</span></span>
                                            <a href={`tel:${c.phone}`} className="text-xs font-bold text-green-700 bg-green-100 px-2 py-1 rounded-full flex items-center gap-1"><Phone size={12} /> Call</a>
                                        </li>
                                    ))}
                                </ul>
                                <a href="tel:999" className="block w-full bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 transition">Call national emergency (999)</a>
                                <button onClick={close} className="text-sm font-semibold text-neutral-medium hover:text-neutral-dark">Close</button>
                            </div>
                        ) : (
                            <div className="p-6 space-y-5">
                                <div>
                                    <p className="text-sm font-semibold text-neutral-dark mb-2">What's happening?</p>
                                    <div className="flex flex-wrap gap-2">
                                        {QUICK_MESSAGES.map(m => (
                                            <button key={m} onClick={() => setMessage(m)} className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition ${message === m ? 'bg-red-600 text-white border-red-600' : 'border-neutral-300 text-neutral-dark hover:border-red-400'}`}>{m}</button>
                                        ))}
                                    </div>
                                    <textarea value={message} onChange={e => setMessage(e.target.value)} rows={2} className="mt-3 w-full border border-neutral-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500" aria-label="Emergency message" />
                                </div>

                                <div className="flex items-center gap-2 text-xs text-neutral-medium">
                                    <MapPin size={14} className="text-red-500" />
                                    {location ? `Sharing live location: ${location}` : 'Sharing your saved home address'}
                                </div>

                                <div>
                                    <p className="text-sm font-semibold text-neutral-dark mb-2">Will notify</p>
                                    {contacts.length === 0 ? (
                                        <p className="text-sm text-neutral-medium">No trusted contacts yet. <Link to="/trusted-contacts" className="text-primary font-semibold">Add one</Link>.</p>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            {contacts.map(c => (
                                                <span key={c.id} className="text-xs bg-neutral-100 text-neutral-dark px-2.5 py-1 rounded-full">{c.contact_name || c.name} · {c.relation}</span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {countdown !== null ? (
                                    <button onClick={() => setCountdown(null)} className="w-full bg-neutral-800 text-white font-bold py-4 rounded-xl">
                                        Sending in {countdown}… tap to cancel
                                    </button>
                                ) : (
                                    <button onClick={() => setCountdown(3)} disabled={sending} className="w-full bg-red-600 text-white font-extrabold text-lg py-4 rounded-xl hover:bg-red-700 transition shadow-lg shadow-red-200 disabled:opacity-60">
                                        {sending ? 'Sending…' : 'SEND SOS ALERT'}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default SOSButton;
