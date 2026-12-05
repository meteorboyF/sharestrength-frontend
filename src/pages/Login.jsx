import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, HeartHandshake, ShieldCheck, User } from 'lucide-react';
import authService from '../services/authService';
import { DEMO_MODE } from '../demo/config';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../demo/seed';
import AuthLayout from '../components/AuthLayout';
import PasswordInput from '../components/PasswordInput';
import { Button, Field, inputCls, notify } from '../components/ui';

const ROLE_META = {
  pwd: { label: 'Member', icon: User, desc: 'Post tasks, hire, SOS', cls: 'bg-primary-50 text-primary' },
  helpmate: { label: 'HelpMate', icon: HeartHandshake, desc: 'Accept jobs, timer, earnings', cls: 'bg-emerald-50 text-emerald-600' },
  admin: { label: 'Admin', icon: ShieldCheck, desc: 'Verify, moderate, monitor', cls: 'bg-amber-50 text-amber-600' },
};

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e, override) => {
    e?.preventDefault();
    setError('');
    setLoading(override?.email || 'form');
    try {
      const data = await authService.login(override || formData);
      const home = authService.homePath({ ...data.user, account_type: data.account_type });
      const from = location.state?.from;
      notify.success(`Welcome back, ${(data.user?.name || '').split(' ')[0] || 'friend'}!`);
      navigate(from && from !== '/login' ? from : home, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue to ShareStrength.">
      {DEMO_MODE && (
        <div className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-neutral-medium">Try a demo account</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {DEMO_ACCOUNTS.map(acc => {
              const meta = ROLE_META[acc.role];
              return (
                <button key={acc.email} type="button" disabled={!!loading}
                  onClick={() => { setFormData({ email: acc.email, password: DEMO_PASSWORD }); handleSubmit(null, { email: acc.email, password: DEMO_PASSWORD }); }}
                  className="group flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lift disabled:opacity-60 sm:flex-col sm:items-start">
                  <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${meta.cls}`}><meta.icon size={18} /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-neutral-darkest">{meta.label}</span>
                    <span className="block truncate text-xs text-neutral-medium">{loading === acc.email ? 'Signing in…' : acc.name}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-slate-400"><span className="h-px flex-1 bg-slate-200" />or sign in with email<span className="h-px flex-1 bg-slate-200" /></div>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />{error}
        </div>
      )}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <Field label="Email address" htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" required value={formData.email} onChange={handleChange} className={inputCls} placeholder="you@example.com" />
        </Field>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-semibold text-neutral-dark">Password</label>
            <button type="button" onClick={() => notify.info(DEMO_MODE ? 'Password reset is disabled in demo mode.' : 'We have emailed you a password reset link.')} className="text-sm font-semibold text-primary hover:text-primary-dark">Forgot password?</button>
          </div>
          <PasswordInput id="password" name="password" value={formData.password} onChange={handleChange} />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading === 'form'}>Sign in <ArrowRight size={16} /></Button>
      </form>

      {DEMO_MODE && <p className="mt-4 text-center text-xs text-neutral-medium">Demo password for every account: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-neutral-dark">{DEMO_PASSWORD}</code></p>}

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link to="/register-user" className="rounded-xl border border-slate-200 p-3 text-sm transition hover:border-primary-200 hover:bg-primary-50/40">
          <span className="block font-semibold text-neutral-darkest">Need help?</span><span className="text-neutral-medium">Join as a member →</span>
        </Link>
        <Link to="/register-helpmate" className="rounded-xl border border-slate-200 p-3 text-sm transition hover:border-emerald-200 hover:bg-emerald-50/40">
          <span className="block font-semibold text-neutral-darkest">Want to help?</span><span className="text-neutral-medium">Become a HelpMate →</span>
        </Link>
      </div>
    </AuthLayout>
  );
};

export default Login;
