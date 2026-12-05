import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { inputCls } from './ui';

export const passwordScore = (pw = '') => {
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return Math.min(4, s);
};

/** Password field with a show/hide toggle and optional strength meter. */
const PasswordInput = ({ id, name, value, onChange, showStrength, autoComplete = 'current-password', placeholder, required = true }) => {
    const [visible, setVisible] = useState(false);
    const score = passwordScore(value);
    const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['bg-red-400', 'bg-red-400', 'bg-amber-400', 'bg-emerald-400', 'bg-emerald-500'];
    return (
        <div>
            <div className="relative">
                <input id={id} name={name} type={visible ? 'text' : 'password'} value={value} onChange={onChange} required={required} autoComplete={autoComplete} placeholder={placeholder} className={`${inputCls} pr-11`} />
                <button type="button" onClick={() => setVisible(v => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-neutral-dark" aria-label={visible ? 'Hide password' : 'Show password'}>
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
            {showStrength && value && (
                <div className="mt-2 flex items-center gap-3" aria-live="polite">
                    <div className="flex flex-1 gap-1">{[0, 1, 2, 3].map(i => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < score ? colors[score] : 'bg-slate-200'}`} />)}</div>
                    <span className="text-xs font-medium text-neutral-medium">{labels[value.length < 8 ? 0 : score]}</span>
                </div>
            )}
        </div>
    );
};

export default PasswordInput;
