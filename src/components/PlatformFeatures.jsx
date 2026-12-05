import React from 'react';
import { Link } from 'react-router-dom';
import {
    ShieldCheck, MessageCircle, Timer, Siren, Accessibility, ShoppingBag,
    BookOpen, BarChart3, Star, HeartHandshake, Users, CheckCircle2, Quote,
} from 'lucide-react';

const stats = [
    { value: '1,200+', label: 'Tasks completed' },
    { value: '340', label: 'Verified HelpMates' },
    { value: '4.8★', label: 'Average rating' },
    { value: '< 15 min', label: 'Median response time' },
];

export const ImpactStrip = () => (
    <section aria-label="Platform impact" className="relative -mt-16 z-10 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 bg-white rounded-2xl shadow-xl border border-neutral-100 divide-x divide-y md:divide-y-0 divide-neutral-100">
            {stats.map(s => (
                <div key={s.label} className="p-6 text-center">
                    <p className="text-3xl font-extrabold text-primary">{s.value}</p>
                    <p className="mt-1 text-sm font-medium text-neutral-medium">{s.label}</p>
                </div>
            ))}
        </div>
    </section>
);

const features = [
    { icon: ShieldCheck, title: 'Verified HelpMates', desc: 'Every caregiver is identity-checked and approved by our admin team before they can accept work.', color: 'bg-emerald-100 text-emerald-700' },
    { icon: Timer, title: 'Live Task Tracking', desc: 'Follow each task from offer to completion with a live timer and automatic, fair hourly billing.', color: 'bg-blue-100 text-blue-700' },
    { icon: MessageCircle, title: 'Secure Messaging', desc: 'Chat with HelpMates in real time — coordinate pick-ups, share details and stay in control.', color: 'bg-violet-100 text-violet-700' },
    { icon: Siren, title: 'One-Tap Emergency SOS', desc: 'Instantly alert trusted contacts and your active HelpMate with your live location.', color: 'bg-red-100 text-red-700' },
    { icon: Accessibility, title: 'Built for Accessibility', desc: 'Text-to-speech, voice navigation, eye tracking, adjustable text size and high-contrast mode.', color: 'bg-amber-100 text-amber-700' },
    { icon: ShoppingBag, title: 'Assistive Marketplace', desc: 'Shop curated mobility, vision and hearing devices from trusted vendors.', color: 'bg-pink-100 text-pink-700' },
    { icon: BookOpen, title: 'Resource Library', desc: 'Sign-language lessons, audiobooks and step-by-step tutorials in accessible formats.', color: 'bg-cyan-100 text-cyan-700' },
    { icon: BarChart3, title: 'Spending Insights', desc: 'Clear monthly breakdowns of what you spend, by task and by HelpMate.', color: 'bg-indigo-100 text-indigo-700' },
];

const PlatformFeatures = () => (
    <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto">
                <p className="text-sm font-bold uppercase tracking-wider text-primary">The platform</p>
                <h2 className="mt-2 text-3xl md:text-4xl font-extrabold text-neutral-darkest">Everything you need, in one accessible place</h2>
                <p className="mt-4 text-lg text-neutral-medium">ShareStrength brings care, community and independence together — designed from day one with people with disabilities.</p>
            </div>
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {features.map(({ icon: FeatureIcon, title, desc, color }) => (
                    <div key={title} className="group rounded-2xl border border-neutral-200 p-6 hover:shadow-xl hover:-translate-y-1 transition duration-300 bg-white">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                            <FeatureIcon size={24} />
                        </div>
                        <h3 className="mt-5 text-lg font-bold text-neutral-darkest">{title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-neutral-medium">{desc}</p>
                    </div>
                ))}
            </div>
        </div>
    </section>
);

const audiences = [
    {
        icon: Users, title: 'For people with disabilities', color: 'from-primary to-primary-light',
        points: ['Post a task in under a minute', 'Hire a verified HelpMate or let them apply', 'Pay only for time actually worked', 'Emergency SOS and trusted contacts'],
        cta: { to: '/register-user', label: 'Find help' },
    },
    {
        icon: HeartHandshake, title: 'For HelpMates', color: 'from-secondary-dark to-secondary',
        points: ['Browse nearby tasks that match your skills', 'Flexible hours — you choose the work', 'Built-in timer and transparent earnings', 'Build your reputation with reviews'],
        cta: { to: '/register-helpmate', label: 'Become a HelpMate' },
    },
];

export const Audiences = () => (
    <section className="py-24 bg-neutral-light">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8">
            {audiences.map(({ icon: AudienceIcon, title, color, points, cta }) => (
                <div key={title} className="rounded-3xl bg-white shadow-sm border border-neutral-200 overflow-hidden flex flex-col">
                    <div className={`bg-gradient-to-r ${color} p-6 text-white flex items-center gap-3`}>
                        <AudienceIcon size={28} />
                        <h3 className="text-xl font-bold">{title}</h3>
                    </div>
                    <ul className="p-6 space-y-3 flex-1">
                        {points.map(p => (
                            <li key={p} className="flex items-start gap-3 text-neutral-dark">
                                <CheckCircle2 size={20} className="text-secondary flex-shrink-0 mt-0.5" /> {p}
                            </li>
                        ))}
                    </ul>
                    <div className="px-6 pb-6">
                        <Link to={cta.to} className="inline-flex items-center justify-center w-full rounded-xl bg-neutral-darkest text-white font-semibold py-3 hover:bg-black transition">{cta.label} →</Link>
                    </div>
                </div>
            ))}
        </div>
    </section>
);

const testimonials = [
    { quote: 'For the first time in years I can plan my week without depending on family for every errand. Rahim is punctual and genuinely kind.', name: 'Ayesha R.', role: 'Wheelchair user, Dhaka', photo: 'https://randomuser.me/api/portraits/women/44.jpg' },
    { quote: 'ShareStrength gave me flexible, meaningful work around my studies. The timer and payments are completely transparent.', name: 'Nusrat J.', role: 'HelpMate & nursing student', photo: 'https://randomuser.me/api/portraits/women/33.jpg' },
    { quote: 'The text-to-speech and high-contrast mode mean my father can use the app on his own. That independence matters.', name: 'Farhan R.', role: 'Family member', photo: 'https://randomuser.me/api/portraits/men/75.jpg' },
];

export const Testimonials = () => (
    <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
                <p className="text-sm font-bold uppercase tracking-wider text-primary">Stories</p>
                <h2 className="mt-2 text-3xl md:text-4xl font-extrabold text-neutral-darkest">Loved by our community</h2>
            </div>
            <div className="mt-14 grid gap-6 md:grid-cols-3">
                {testimonials.map(t => (
                    <figure key={t.name} className="relative rounded-2xl bg-neutral-light p-8">
                        <Quote className="absolute top-6 right-6 text-primary/15" size={48} />
                        <div className="flex text-amber-400 mb-4" aria-label="5 out of 5 stars">
                            {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="currentColor" />)}
                        </div>
                        <blockquote className="text-neutral-dark leading-relaxed">“{t.quote}”</blockquote>
                        <figcaption className="mt-6 flex items-center gap-3">
                            <img src={t.photo} alt="" className="w-11 h-11 rounded-full object-cover" />
                            <span>
                                <span className="block font-bold text-neutral-darkest">{t.name}</span>
                                <span className="block text-sm text-neutral-medium">{t.role}</span>
                            </span>
                        </figcaption>
                    </figure>
                ))}
            </div>
        </div>
    </section>
);

export const FinalCTA = () => (
    <section className="px-4 py-20 bg-white">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-primary-light p-10 md:p-16 text-center text-white shadow-2xl relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-72 h-72 bg-white/10 rounded-full blur-2xl" aria-hidden="true" />
            <div className="absolute -bottom-24 -left-16 w-72 h-72 bg-secondary/30 rounded-full blur-3xl" aria-hidden="true" />
            <h2 className="relative text-3xl md:text-4xl font-extrabold">Independence, supported.</h2>
            <p className="relative mt-4 text-lg text-purple-100 max-w-2xl mx-auto">Join a community where asking for help is easy, safe and dignified — and where helping is rewarding.</p>
            <div className="relative mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/register-user" className="rounded-xl bg-white text-primary font-bold px-8 py-3.5 hover:bg-neutral-100 transition shadow-lg">Get started free</Link>
                <Link to="/login" className="rounded-xl bg-white/10 border border-white/30 text-white font-bold px-8 py-3.5 hover:bg-white/20 transition">Try the live demo</Link>
            </div>
        </div>
    </section>
);

export default PlatformFeatures;
