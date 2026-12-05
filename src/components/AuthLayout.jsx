import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Siren, Accessibility, Star } from 'lucide-react';

/** Split-screen layout shared by the login and registration pages. */
const AuthLayout = ({ children, title, subtitle, aside }) => (
    <div className="flex min-h-screen bg-white">
        <div className="relative hidden w-[46%] overflow-hidden bg-gradient-to-br from-primary-dark via-primary to-primary-light lg:flex lg:flex-col">
            <img src="/img/indexbg.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity" />
            <div className="absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-emerald-400/25 blur-3xl" aria-hidden="true" />
            <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
            <div className="relative flex flex-1 flex-col p-12 text-white">
                <Link to="/" className="flex items-center gap-2.5">
                    <img src="/favicon.png" alt="" className="h-10 w-10 rounded-xl bg-white shadow-lg" />
                    <span className="text-xl font-extrabold tracking-tight">ShareStrength</span>
                </Link>
                <div className="my-auto max-w-md">
                    {aside || (
                        <>
                            <h2 className="text-4xl font-extrabold leading-tight tracking-tight">Independence, supported.</h2>
                            <p className="mt-4 text-lg text-violet-100">Connecting people with disabilities to verified, compassionate HelpMates for everyday tasks.</p>
                        </>
                    )}
                    <ul className="mt-10 space-y-4">
                        {[[ShieldCheck, 'Identity-verified HelpMates'], [Siren, 'One-tap emergency SOS with live location'], [Accessibility, 'Voice, text-to-speech and eye-tracking built in']].map(([Icon, t]) => (
                            <li key={t} className="flex items-center gap-3 text-violet-50"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur"><Icon size={18} /></span>{t}</li>
                        ))}
                    </ul>
                </div>
                <figure className="rounded-2xl bg-white/10 p-5 backdrop-blur">
                    <div className="flex text-amber-300">{[...Array(5)].map((_, i) => <Star key={i} size={14} fill="currentColor" />)}</div>
                    <blockquote className="mt-2 text-sm leading-relaxed text-white/90">“I can plan my week without depending on family for every errand.”</blockquote>
                    <figcaption className="mt-2 text-xs font-semibold text-violet-200">Member, Dhaka</figcaption>
                </figure>
            </div>
        </div>

        <main id="main-content" className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
            <div className="w-full max-w-md animate-fade-in-up">
                <Link to="/" className="mb-8 flex items-center gap-2 lg:hidden">
                    <img src="/favicon.png" alt="" className="h-9 w-9 rounded-xl shadow-soft" />
                    <span className="text-lg font-extrabold text-neutral-darkest">Share<span className="text-primary">Strength</span></span>
                </Link>
                <h1 className="text-3xl font-extrabold tracking-tight text-neutral-darkest">{title}</h1>
                {subtitle && <p className="mt-2 text-neutral-medium">{subtitle}</p>}
                <div className="mt-8">{children}</div>
            </div>
        </main>
    </div>
);

export default AuthLayout;
