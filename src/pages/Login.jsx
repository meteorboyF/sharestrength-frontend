import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import { DEMO_MODE } from '../demo/config';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../demo/seed';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e, override) => {
    e?.preventDefault();
    setError('');

    try {
      const { user, account_type } = await authService.login(override || formData);
      console.log('Login success:', user, 'Type:', account_type);

      // Redirect based on account type
      if (account_type === 'helpmate') {
        navigate('/helper-dashboard');
      } else if (account_type === 'admin') {
        navigate('/admin-dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      setError('Login failed: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-neutral-light font-sans">
      <div className="w-full max-w-5xl flex flex-col md:flex-row bg-white rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">

        {/* Left Side: Image and Quote */}
        <div className="w-full md:w-1/2 bg-primary text-white p-12 hidden md:flex flex-col items-center justify-center text-center relative">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-20"
            style={{ backgroundImage: "url('/img/indexbg.jpg')" }}
          ></div>
          <div className="relative z-10">
            <Link to="/" className="flex items-center justify-center gap-2 mb-8 hover:opacity-80 transition">
              <img src="/img/logo2.png" alt="ShareStrength Logo" className="h-12 w-auto" />
            </Link>
            <h2 className="text-3xl font-bold mt-4 leading-tight">Your Independence, Supported.</h2>
            <p className="mt-4 text-purple-200 max-w-sm mx-auto">
              Connecting individuals with disabilities to a community of vetted, skilled, and compassionate helpers.
            </p>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
          <div className="sm:mx-auto sm:w-full sm:max-w-md">
            <h2 className="text-center text-2xl font-bold leading-9 tracking-tight text-neutral-darkest">
              Sign in to your account
            </h2>
          </div>

          <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-md">
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="email" className="block text-sm font-medium leading-6 text-neutral-dark">Email address</label>
                <div className="mt-2">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="block w-full rounded-lg border-0 p-3 text-neutral-dark shadow-sm ring-1 ring-inset ring-neutral-medium/30 placeholder:text-neutral-medium focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6 bg-neutral-light/50"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-medium leading-6 text-neutral-dark">Password</label>
                  <div className="text-sm">
                    <button type="button" onClick={() => alert('A password reset link would be emailed to you. (Disabled in demo mode.)')} className="font-semibold text-primary hover:text-primary-dark">Forgot password?</button>
                  </div>
                </div>
                <div className="mt-2">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="block w-full rounded-lg border-0 p-3 text-neutral-dark shadow-sm ring-1 ring-inset ring-neutral-medium/30 placeholder:text-neutral-medium focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6 bg-neutral-light/50"
                  />
                </div>
              </div>

              {error && (
                <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div>
                <button
                  type="submit"
                  className="flex w-full justify-center rounded-lg bg-primary px-3 py-3 text-base font-semibold leading-6 text-white shadow-lg hover:bg-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-transform hover:-translate-y-0.5"
                >
                  Sign in
                </button>
              </div>
            </form>

            {DEMO_MODE && (
              <div className="mt-8 rounded-xl border border-primary/20 bg-primary/5 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-primary mb-3">One-click demo accounts</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {DEMO_ACCOUNTS.map(acc => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => { setFormData({ email: acc.email, password: DEMO_PASSWORD }); handleSubmit(null, { email: acc.email, password: DEMO_PASSWORD }); }}
                      className="rounded-lg bg-white border border-neutral-200 px-3 py-2 text-left hover:border-primary hover:shadow-md transition"
                    >
                      <span className="block text-sm font-bold text-neutral-darkest">{acc.role === 'pwd' ? 'User' : acc.role === 'helpmate' ? 'HelpMate' : 'Admin'}</span>
                      <span className="block text-[11px] text-neutral-medium truncate">{acc.name}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-neutral-medium">Password for all demo accounts: <code className="font-mono font-semibold text-neutral-dark">{DEMO_PASSWORD}</code></p>
              </div>
            )}

            <p className="mt-10 text-center text-sm text-neutral-medium">
              Not a member?{' '}
              <Link to="/register-user" className="font-semibold leading-6 text-primary hover:text-primary-dark">
                Register as a User
              </Link>
            </p>
            <p className="mt-2 text-center text-sm text-neutral-medium">
              Want to become a HelpMate?{' '}
              <Link to="/register-helpmate" className="font-semibold leading-6 text-secondary hover:text-green-700">
                Register as a HelpMate
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;