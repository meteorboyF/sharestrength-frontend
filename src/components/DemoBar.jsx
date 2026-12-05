import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlaskConical, RotateCcw, ChevronUp, ChevronDown, User, HeartHandshake, Shield } from 'lucide-react';
import authService from '../services/authService';
import { resetDemoData } from '../demo/mockServer';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../demo/seed';

const ICONS = { pwd: User, helpmate: HeartHandshake, admin: Shield };
const LABELS = { pwd: 'User (PWD)', helpmate: 'HelpMate', admin: 'Admin' };

/**
 * Floating presenter toolbar shown in demo mode: jump between the three
 * account types in one click and reset the sample data before a demo.
 */
const DemoBar = () => {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const current = authService.getCurrentUser();
    const currentType = current?.account_type || current?.role;

    const switchTo = async (acc) => {
        setBusy(true);
        try {
            await authService.login({ email: acc.email, password: DEMO_PASSWORD });
            setOpen(false);
            navigate(authService.homePath());
            window.scrollTo(0, 0);
        } finally {
            setBusy(false);
        }
    };

    const reset = () => {
        if (!window.confirm('Reset all demo data to its original state?')) return;
        resetDemoData();
        window.location.reload();
    };

    return (
        <div className="fixed bottom-24 left-4 z-50 print:hidden">
            {open && (
                <div className="mb-2 w-60 bg-neutral-darkest/95 backdrop-blur text-white rounded-2xl shadow-2xl p-3 space-y-2 animate-fade-in-up">
                    <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold px-1">View the app as</p>
                    {DEMO_ACCOUNTS.map(acc => {
                        const Icon = ICONS[acc.role];
                        const active = currentType === acc.role;
                        return (
                            <button
                                key={acc.role}
                                disabled={busy}
                                onClick={() => switchTo(acc)}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition ${active ? 'bg-primary' : 'hover:bg-white/10'}`}
                            >
                                <Icon size={18} />
                                <span className="flex-1">
                                    <span className="block text-sm font-semibold">{LABELS[acc.role]}</span>
                                    <span className="block text-[11px] text-white/60">{acc.name}</span>
                                </span>
                                {active && <span className="text-[10px] font-bold bg-white/20 px-1.5 py-0.5 rounded">ACTIVE</span>}
                            </button>
                        );
                    })}
                    <button onClick={reset} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-white/70 hover:text-white hover:bg-white/10 border border-white/10">
                        <RotateCcw size={14} /> Reset demo data
                    </button>
                </div>
            )}
            <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 rounded-full bg-neutral-darkest text-white pl-3 pr-4 py-2 text-xs font-bold shadow-xl hover:bg-black transition"
                aria-expanded={open}
                aria-label="Demo controls"
            >
                <FlaskConical size={16} className="text-secondary-light" />
                Demo
                {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
        </div>
    );
};

export default DemoBar;
