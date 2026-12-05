import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../services/api';

const timeAgo = (iso) => {
    const s = Math.floor((Date.now() - new Date(iso)) / 1000);
    if (s < 60) return 'just now';
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
};

/** Header bell that lists in-app notifications (applications, hires, payments, SOS…). */
const NotificationBell = ({ tone = 'light' }) => {
    const navigate = useNavigate();
    const [items, setItems] = useState([]);
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    const load = async () => {
        try {
            const res = await api.get('/notifications');
            setItems(Array.isArray(res.data) ? res.data : []);
        } catch {
            // Notifications are optional — silently ignore if unavailable.
        }
    };

    useEffect(() => {
        load();
        const id = setInterval(load, 5000);
        return () => clearInterval(id);
    }, []);

    useEffect(() => {
        const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, []);

    const unread = items.filter(n => !n.is_read).length;

    const markAllRead = async () => {
        try {
            await api.put('/notifications/read-all');
            setItems(items.map(n => ({ ...n, is_read: true })));
        } catch { /* ignore */ }
    };

    return (
        <div className="relative" ref={ref}>
            <button
                onClick={() => setOpen(!open)}
                className={`relative p-2 rounded-full transition ${tone === 'dark' ? 'text-white/80 hover:text-white hover:bg-white/10' : 'text-neutral-dark hover:text-primary hover:bg-neutral-100'}`}
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
                aria-expanded={open}
            >
                <Bell size={22} />
                {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full ring-2 ring-white">
                        {unread > 9 ? '9+' : unread}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden z-50 animate-fade-in-up text-left">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100">
                        <h3 className="font-bold text-neutral-darkest">Notifications</h3>
                        {unread > 0 && (
                            <button onClick={markAllRead} className="text-xs font-semibold text-primary hover:text-primary-dark flex items-center gap-1">
                                <CheckCheck size={14} /> Mark all read
                            </button>
                        )}
                    </div>
                    <ul className="max-h-96 overflow-y-auto divide-y divide-neutral-100">
                        {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-neutral-medium">You're all caught up 🎉</li>}
                        {items.map(n => (
                            <li key={n.id}>
                                <button
                                    onClick={() => { setOpen(false); if (n.link) navigate(n.link); }}
                                    className={`w-full text-left px-4 py-3 hover:bg-neutral-50 transition flex gap-3 ${n.is_read ? '' : 'bg-primary/5'}`}
                                >
                                    <span className={`mt-1.5 h-2 w-2 rounded-full flex-shrink-0 ${n.is_read ? 'bg-transparent' : 'bg-primary'}`} />
                                    <span className="flex-1 min-w-0">
                                        <span className="block text-sm font-semibold text-neutral-darkest">{n.title}</span>
                                        <span className="block text-xs text-neutral-medium mt-0.5">{n.body}</span>
                                        <span className="block text-[11px] text-neutral-400 mt-1">{timeAgo(n.created_at)}</span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
