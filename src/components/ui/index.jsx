import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Loader2 } from 'lucide-react';

export { notify, confirmDialog } from './feedback';

const cx = (...c) => c.filter(Boolean).join(' ');

/* ---------- Button ---------- */
const BTN_VARIANTS = {
    primary: 'bg-primary text-white hover:bg-primary-dark shadow-sm hover:shadow-glow',
    secondary: 'bg-white text-neutral-darkest border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-soft',
    success: 'bg-secondary text-white hover:bg-secondary-dark shadow-sm',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
    'danger-soft': 'bg-red-50 text-red-700 hover:bg-red-100',
    soft: 'bg-primary-50 text-primary hover:bg-primary-100',
    ghost: 'text-neutral-dark hover:bg-slate-100',
};
const BTN_SIZES = {
    xs: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
    sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-lg',
    md: 'h-11 px-5 text-sm gap-2 rounded-xl',
    lg: 'h-12 px-6 text-base gap-2 rounded-xl',
};

export const Button = ({ as, to, variant = 'primary', size = 'md', icon: Icon, loading, className, children, ...props }) => {
    const cls = cx(
        'inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
        BTN_VARIANTS[variant], BTN_SIZES[size], className,
    );
    const content = (
        <>
            {loading ? <Loader2 size={size === 'xs' ? 14 : 16} className="animate-spin" /> : Icon && <Icon size={size === 'xs' ? 14 : 16} aria-hidden="true" />}
            {children}
        </>
    );
    if (to) return <Link to={to} className={cls} {...props}>{content}</Link>;
    const Comp = as || 'button';
    return <Comp className={cls} disabled={loading || props.disabled} {...props}>{content}</Comp>;
};

/* ---------- Card ---------- */
export const Card = ({ className, children, padded = true, as: Comp = 'div', ...props }) => (
    <Comp className={cx('rounded-2xl border border-slate-200/80 bg-white shadow-card', padded && 'p-5 sm:p-6', className)} {...props}>{children}</Comp>
);

export const CardHeader = ({ title, subtitle, icon: Icon, action, className }) => (
    <div className={cx('mb-5 flex items-start justify-between gap-3', className)}>
        <div className="flex items-center gap-3 min-w-0">
            {Icon && <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary"><Icon size={18} /></span>}
            <div className="min-w-0">
                <h2 className="text-base font-bold text-neutral-darkest">{title}</h2>
                {subtitle && <p className="text-sm text-neutral-medium">{subtitle}</p>}
            </div>
        </div>
        {action}
    </div>
);

/* ---------- Page header ---------- */
export const PageHeader = ({ title, subtitle, eyebrow, actions, className }) => (
    <div className={cx('mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between', className)}>
        <div>
            {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">{eyebrow}</p>}
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-darkest sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-neutral-medium sm:text-base">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
);

/* ---------- Badges ---------- */
const BADGE_TONES = {
    gray: 'bg-slate-100 text-slate-700 ring-slate-200',
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    blue: 'bg-blue-50 text-blue-700 ring-blue-200',
    amber: 'bg-amber-50 text-amber-800 ring-amber-200',
    red: 'bg-red-50 text-red-700 ring-red-200',
    violet: 'bg-primary-50 text-primary-dark ring-primary-200',
    cyan: 'bg-cyan-50 text-cyan-800 ring-cyan-200',
};

export const Badge = ({ tone = 'gray', dot, className, children }) => (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', BADGE_TONES[tone], className)}>
        {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
        {children}
    </span>
);

const STATUS = {
    open: ['green', 'Open'],
    requested: ['amber', 'Offer sent'],
    accepted: ['blue', 'Accepted'],
    in_progress: ['violet', 'In progress'],
    paused: ['amber', 'Paused'],
    completed: ['gray', 'Completed'],
    cancelled: ['red', 'Cancelled'],
    pending: ['amber', 'Pending'],
    rejected: ['red', 'Declined'],
    paid: ['green', 'Paid'],
    failed: ['red', 'Failed'],
    active: ['red', 'Active'],
    resolved: ['green', 'Resolved'],
    verified: ['green', 'Verified'],
    suspended: ['red', 'Suspended'],
    unverified: ['amber', 'Unverified'],
};

export const statusLabel = (s) => STATUS[s]?.[1] || (s ? s.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()) : '—');

export const StatusBadge = ({ status, className }) => (
    <Badge tone={STATUS[status]?.[0] || 'gray'} dot className={className}>{statusLabel(status)}</Badge>
);

/* ---------- Avatar ---------- */
const AVATAR_SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-24 w-24 text-2xl' };
const initials = (name = '?') => name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();

export const Avatar = ({ src, name, size = 'md', className, ring }) => {
    const [failed, setFailed] = React.useState(false);
    const sz = AVATAR_SIZES[size];
    const ringCls = ring ? 'ring-2 ring-white shadow-soft' : '';
    if (src && !failed && !src.includes('placehold.co')) {
        return <img src={src} alt={name ? `${name}` : ''} onError={() => setFailed(true)} className={cx('flex-shrink-0 rounded-full object-cover bg-slate-100', sz, ringCls, className)} />;
    }
    return (
        <span className={cx('flex flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-light to-primary font-bold text-white', sz, ringCls, className)} aria-label={name}>
            {initials(name)}
        </span>
    );
};

/* ---------- Stat card ---------- */
const STAT_TONES = {
    violet: 'bg-primary-50 text-primary',
    green: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    cyan: 'bg-cyan-50 text-cyan-700',
};

export const StatCard = ({ label, value, icon: Icon, tone = 'violet', hint, to }) => {
    const body = (
        <>
            <div className="flex items-start justify-between">
                <p className="text-sm font-medium text-neutral-medium">{label}</p>
                {Icon && <span className={cx('flex h-9 w-9 items-center justify-center rounded-xl', STAT_TONES[tone])}><Icon size={18} /></span>}
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-neutral-darkest sm:text-3xl">{value}</p>
            {hint && <p className="mt-1 text-xs text-neutral-medium">{hint}</p>}
        </>
    );
    const cls = 'block rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition';
    return to ? <Link to={to} className={cx(cls, 'hover:-translate-y-0.5 hover:shadow-lift')}>{body}</Link> : <div className={cls}>{body}</div>;
};

/* ---------- Empty state ---------- */
export const EmptyState = ({ icon: Icon, title, description, action, compact, className }) => (
    <div className={cx('flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 text-center', compact ? 'px-4 py-8' : 'px-6 py-14', className)}>
        {Icon && <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary"><Icon size={24} /></span>}
        <p className="font-semibold text-neutral-darkest">{title}</p>
        {description && <p className="mt-1 max-w-sm text-sm text-neutral-medium">{description}</p>}
        {action && <div className="mt-4">{action}</div>}
    </div>
);

/* ---------- Skeleton ---------- */
export const Skeleton = ({ className }) => (
    <div className={cx('relative overflow-hidden rounded-lg bg-slate-100', className)}>
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </div>
);

/* ---------- Modal ---------- */
export const Modal = ({ open, onClose, title, subtitle, children, footer, size = 'md' }) => {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);
    if (!open) return null;
    const width = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl' }[size];
    return (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
            <div role="dialog" aria-modal="true" aria-label={title} className={cx('max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl animate-scale-in sm:rounded-2xl', width)}>
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
                    <div>
                        <h2 className="text-lg font-bold text-neutral-darkest">{title}</h2>
                        {subtitle && <p className="mt-0.5 text-sm text-neutral-medium">{subtitle}</p>}
                    </div>
                    <button onClick={onClose} className="rounded-lg p-1.5 text-neutral-medium hover:bg-slate-100 hover:text-neutral-darkest" aria-label="Close"><X size={18} /></button>
                </div>
                <div className="px-6 py-5">{children}</div>
                {footer && <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4">{footer}</div>}
            </div>
        </div>
    );
};

/* ---------- Form controls ---------- */
export const inputCls = 'block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-neutral-darkest placeholder:text-slate-400 shadow-soft transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15';

export const Field = ({ label, htmlFor, hint, error, required, children, className }) => (
    <div className={className}>
        {label && (
            <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-neutral-dark">
                {label}{required && <span className="ml-0.5 text-red-500" aria-hidden="true">*</span>}
            </label>
        )}
        {children}
        {error ? <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p> : hint && <p className="mt-1.5 text-xs text-neutral-medium">{hint}</p>}
    </div>
);

/* ---------- Tabs (segmented) ---------- */
export const Tabs = ({ tabs, value, onChange, className }) => (
    <div role="tablist" className={cx('inline-flex rounded-xl bg-slate-100 p-1', className)}>
        {tabs.map(t => (
            <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
                className={cx('inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition',
                    value === t.value ? 'bg-white text-neutral-darkest shadow-soft' : 'text-neutral-medium hover:text-neutral-darkest')}>
                {t.label}
                {t.count != null && <span className={cx('rounded-full px-1.5 text-[11px]', value === t.value ? 'bg-primary-50 text-primary' : 'bg-slate-200 text-slate-600')}>{t.count}</span>}
            </button>
        ))}
    </div>
);

export const money = (n) => {
    const v = Number(n || 0);
    const d = Number.isInteger(v) ? 0 : 2;
    return `$${v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
};
