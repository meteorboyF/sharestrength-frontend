import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

/*
 * Lightweight, dependency-free toasts and confirm dialogs.
 *   notify('Saved!')                       -> success/error is inferred from the text
 *   notify.success('…') / notify.error('…') / notify.info('…')
 *   if (!(await confirmDialog({ title, message, confirmLabel, tone: 'danger' }))) return;
 * <FeedbackHost /> must be mounted once (App.jsx).
 */

let listeners = [];
let toasts = [];
let dialog = null;
let nextId = 1;

const emit = () => listeners.forEach(l => l({ toasts: [...toasts], dialog }));

const ERROR_RE = /(fail|error|could not|couldn't|unable|invalid|denied|not allowed|please (select|enter|fill|choose|provide))/i;

const push = (message, type) => {
    const id = nextId++;
    toasts = [...toasts, { id, message: String(message ?? ''), type }].slice(-4);
    emit();
    setTimeout(() => dismiss(id), type === 'error' ? 6000 : 4000);
};

const dismiss = (id) => {
    toasts = toasts.filter(t => t.id !== id);
    emit();
};

export const notify = (message) => push(message, ERROR_RE.test(String(message)) ? 'error' : 'success');
notify.success = (m) => push(m, 'success');
notify.error = (m) => push(m, 'error');
notify.info = (m) => push(m, 'info');

export const confirmDialog = ({ title = 'Are you sure?', message = '', confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary' } = {}) =>
    new Promise(resolve => {
        dialog = { title, message, confirmLabel, cancelLabel, tone, resolve };
        emit();
    });

const closeDialog = (value) => {
    dialog?.resolve(value);
    dialog = null;
    emit();
};

const TOAST_STYLE = {
    success: { icon: CheckCircle2, ring: 'border-emerald-200', iconCls: 'text-emerald-600 bg-emerald-50' },
    error: { icon: AlertTriangle, ring: 'border-red-200', iconCls: 'text-red-600 bg-red-50' },
    info: { icon: Info, ring: 'border-primary-200', iconCls: 'text-primary bg-primary-50' },
};

export const FeedbackHost = () => {
    const [state, setState] = useState({ toasts, dialog });
    const confirmRef = useRef(null);

    useEffect(() => {
        listeners.push(setState);
        return () => { listeners = listeners.filter(l => l !== setState); };
    }, []);

    useEffect(() => {
        if (!state.dialog) return;
        confirmRef.current?.focus();
        const onKey = (e) => { if (e.key === 'Escape') closeDialog(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [state.dialog]);

    const d = state.dialog;

    return (
        <>
            <div className="fixed top-4 right-4 z-[200] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" role="status" aria-live="polite">
                {state.toasts.map(t => {
                    const s = TOAST_STYLE[t.type];
                    const Icon = s.icon;
                    return (
                        <div key={t.id} className={`flex items-start gap-3 rounded-xl border ${s.ring} bg-white/95 backdrop-blur p-3.5 shadow-lift animate-toast-in`}>
                            <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${s.iconCls}`}><Icon size={18} /></span>
                            <p className="flex-1 pt-1 text-sm font-medium text-neutral-darkest">{t.message}</p>
                            <button onClick={() => dismiss(t.id)} className="rounded-md p-1 text-neutral-medium hover:bg-neutral-light hover:text-neutral-darkest" aria-label="Dismiss notification"><X size={16} /></button>
                        </div>
                    );
                })}
            </div>

            {d && (
                <div className="fixed inset-0 z-[210] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDialog(false); }}>
                    <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl animate-scale-in">
                        <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${d.tone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-primary-50 text-primary'}`}>
                            {d.tone === 'danger' ? <AlertTriangle size={22} /> : <Info size={22} />}
                        </div>
                        <h2 id="confirm-title" className="text-lg font-bold text-neutral-darkest">{d.title}</h2>
                        {d.message && <p className="mt-1.5 text-sm leading-relaxed text-neutral-medium">{d.message}</p>}
                        <div className="mt-6 flex justify-end gap-2">
                            <button onClick={() => closeDialog(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-neutral-dark hover:bg-neutral-light">{d.cancelLabel}</button>
                            <button ref={confirmRef} onClick={() => closeDialog(true)} className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm ${d.tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-primary hover:bg-primary-dark'}`}>{d.confirmLabel}</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
