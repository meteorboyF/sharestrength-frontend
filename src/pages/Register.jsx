import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, User, HeartHandshake } from 'lucide-react';
import authService from '../services/authService';
import AuthLayout from '../components/AuthLayout';
import PasswordInput from '../components/PasswordInput';
import { Button, Field, inputCls, notify } from '../components/ui';

const SKILLS_LIST = ['Mobility Support', 'Driving', 'Cooking', 'Housekeeping', 'Tech Support', 'Companionship', 'Reading Assistance', 'Sign Language'];

const COPY = {
  pwd: {
    title: 'Create your account', subtitle: 'Get reliable, verified help for everyday tasks.',
    aside: <><h2 className="text-4xl font-extrabold leading-tight tracking-tight">Find the perfect HelpMate.</h2><p className="mt-4 text-lg text-violet-100">Post a task in under a minute and hire someone you can trust, with live tracking and fair hourly billing.</p></>,
  },
  helpmate: {
    title: 'Become a HelpMate', subtitle: 'Earn on your schedule by helping people in your community.',
    aside: <><h2 className="text-4xl font-extrabold leading-tight tracking-tight">Meaningful, flexible work.</h2><p className="mt-4 text-lg text-violet-100">Choose tasks that match your skills, track time automatically and build a reputation through reviews.</p></>,
  },
};

/** Registration form for members (pwd) and HelpMates. */
const Register = ({ role }) => {
  const navigate = useNavigate();
  const isHelper = role === 'helpmate';
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '', skills: [] });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };
  const toggleSkill = (s) => setFormData(f => ({ ...f, skills: f.skills.includes(s) ? f.skills.filter(x => x !== s) : [...f.skills, s] }));

  const mismatch = formData.confirmPassword && formData.password !== formData.confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password.length < 8) return setError('Your password must be at least 8 characters.');
    if (formData.password !== formData.confirmPassword) return setError('Passwords do not match.');
    if (isHelper && formData.skills.length === 0) return setError('Choose at least one skill so we can match you with tasks.');
    setLoading(true);
    try {
      await authService.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        password_confirmation: formData.confirmPassword,
        account_type: role,
        ...(isHelper ? { skills: formData.skills.join(', ') } : {}),
      });
      notify.success(`Welcome to ShareStrength, ${formData.name.split(' ')[0]}!`);
      navigate(isHelper ? '/helper-dashboard' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.errors?.password?.[0] || err.response?.data?.errors?.email?.[0] || err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={COPY[role].title} subtitle={COPY[role].subtitle} aside={COPY[role].aside}>
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Account type">
        <Link to="/register-user" role="tab" aria-selected={!isHelper} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${!isHelper ? 'bg-white text-primary shadow-soft' : 'text-neutral-medium hover:text-neutral-darkest'}`}><User size={16} />I need help</Link>
        <Link to="/register-helpmate" role="tab" aria-selected={isHelper} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${isHelper ? 'bg-white text-emerald-700 shadow-soft' : 'text-neutral-medium hover:text-neutral-darkest'}`}><HeartHandshake size={16} />I want to help</Link>
      </div>

      {error && <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"><AlertCircle size={18} className="mt-0.5 flex-shrink-0" />{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name" htmlFor="name" required><input id="name" name="name" required autoComplete="name" value={formData.name} onChange={handleChange} className={inputCls} placeholder="e.g. Ayesha Rahman" /></Field>
        <Field label="Email address" htmlFor="email" required><input id="email" name="email" type="email" required autoComplete="email" value={formData.email} onChange={handleChange} className={inputCls} placeholder="you@example.com" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="password" required><PasswordInput id="password" name="password" value={formData.password} onChange={handleChange} showStrength autoComplete="new-password" placeholder="8+ characters" /></Field>
          <Field label="Confirm password" htmlFor="confirmPassword" required error={mismatch ? "Passwords don't match" : undefined}><PasswordInput id="confirmPassword" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} autoComplete="new-password" /></Field>
        </div>
        {isHelper && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-neutral-dark">Your skills<span className="ml-0.5 text-red-500">*</span></legend>
            <div className="flex flex-wrap gap-2">
              {SKILLS_LIST.map(s => {
                const on = formData.skills.includes(s);
                return <button type="button" key={s} aria-pressed={on} onClick={() => toggleSkill(s)} className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${on ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'}`}>{on && '✓ '}{s}</button>;
              })}
            </div>
          </fieldset>
        )}
        <Button type="submit" size="lg" variant={isHelper ? 'success' : 'primary'} className="mt-2 w-full" loading={loading}>{isHelper ? 'Create HelpMate account' : 'Create account'} <ArrowRight size={16} /></Button>
        <p className="text-center text-xs text-neutral-medium">By signing up you agree to our community guidelines and privacy policy.</p>
      </form>
      <p className="mt-8 text-center text-sm text-neutral-medium">Already have an account? <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link></p>
    </AuthLayout>
  );
};

export default Register;
