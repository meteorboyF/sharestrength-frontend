import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, PlusCircle, Search, MessageCircle, Wallet, BarChart3, ShieldCheck,
    BookOpen, ShoppingBag, ClipboardList, Banknote, UserCircle, Users, HeartHandshake,
    CreditCard, Star, FolderOpen, Menu, X, LogOut, ChevronDown, ShoppingCart, Home,
} from 'lucide-react';
import authService from '../services/authService';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import NotificationBell from './NotificationBell';
import SOSButton from './SOSButton';
import Chatbot from './Chatbot';
import { Avatar } from './ui';

const NAV = {
    pwd: [
        { section: 'Care' },
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/post-task', label: 'Post a task', icon: PlusCircle },
        { to: '/find-helper', label: 'Find HelpMates', icon: Search },
        { to: '/messages', label: 'Messages', icon: MessageCircle, badge: 'messages' },
        { section: 'Money' },
        { to: '/payment', label: 'Payments', icon: Wallet },
        { to: '/payment-insights', label: 'Spending insights', icon: BarChart3 },
        { section: 'Safety & more' },
        { to: '/trusted-contacts', label: 'Trusted contacts', icon: ShieldCheck },
        { to: '/resources', label: 'Resource library', icon: BookOpen },
        { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
    ],
    helpmate: [
        { section: 'Work' },
        { to: '/helper-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/task-status', label: 'My applications', icon: ClipboardList },
        { to: '/my-earnings', label: 'Earnings', icon: Banknote },
        { to: '/messages', label: 'Messages', icon: MessageCircle, badge: 'messages' },
        { section: 'Me' },
        { to: '/my-profile', label: 'My profile', icon: UserCircle },
        { to: '/resources', label: 'Resource library', icon: BookOpen },
    ],
    admin: [
        { section: 'Overview' },
        { to: '/admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { section: 'Manage' },
        { to: '/admin/users', label: 'Users', icon: Users },
        { to: '/admin/helpers', label: 'HelpMates', icon: HeartHandshake },
        { to: '/admin/payments', label: 'Payments', icon: CreditCard },
        { to: '/admin/reviews', label: 'Reviews', icon: Star },
        { to: '/admin/resources', label: 'Resources', icon: FolderOpen },
    ],
};

const ROLE_LABEL = { pwd: 'Member', helpmate: 'HelpMate', admin: 'Administrator' };

export const roleOf = (user) => {
    const t = user?.account_type || user?.role;
    if (t === 'helpmate' || t === 'caregiver') return 'helpmate';
    if (t === 'admin') return 'admin';
    return 'pwd';
};

const useUnreadMessages = (enabled) => {
    const [count, setCount] = useState(0);
    useEffect(() => {
        if (!enabled) return;
        let alive = true;
        const load = () => api.get('/conversations').then(res => {
            const list = res.data?.data || res.data || [];
            if (alive && Array.isArray(list)) setCount(list.reduce((n, c) => n + (c.unread_count || 0), 0));
        }).catch(() => { });
        load();
        const id = setInterval(load, 6000);
        return () => { alive = false; clearInterval(id); };
    }, [enabled]);
    return count;
};

const SidebarContent = ({ role, user, unread, onNavigate }) => (
    <div className="flex h-full flex-col">
        <Link to={authService.homePath(user)} onClick={onNavigate} className="flex items-center gap-2.5 px-5 pt-5 pb-6">
            <img src="/favicon.png" alt="" className="h-9 w-9 rounded-xl shadow-soft" />
            <span className="text-lg font-extrabold tracking-tight text-neutral-darkest">Share<span className="text-primary">Strength</span></span>
        </Link>

        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-40">
            {NAV[role].map((item, i) => item.section ? (
                <p key={`s${i}`} className="px-3 pt-5 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 first:pt-0">{item.section}</p>
            ) : (
                <NavLink key={item.to} to={item.to} end={item.end} onClick={onNavigate}
                    className={({ isActive }) => `group mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive
                        ? 'bg-primary text-white shadow-glow'
                        : 'text-slate-600 hover:bg-primary-50 hover:text-primary'}`}>
                    {({ isActive }) => (
                        <>
                            <item.icon size={18} className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-primary'} aria-hidden="true" />
                            <span className="flex-1">{item.label}</span>
                            {item.badge === 'messages' && unread > 0 && (
                                <span className={`min-w-[20px] rounded-full px-1.5 text-center text-[11px] font-bold leading-5 ${isActive ? 'bg-white text-primary' : 'bg-primary text-white'}`}>{unread}</span>
                            )}
                        </>
                    )}
                </NavLink>
            ))}
        </nav>
    </div>
);

const UserMenu = ({ user, role }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, []);

    const logout = async () => {
        await authService.logout();
        navigate('/login');
    };

    const profileLink = role === 'helpmate' ? `/profile/helpmate/${user?.id}` : role === 'pwd' ? `/profile/user/${user?.id}` : null;

    return (
        <div className="relative" ref={ref}>
            <button onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open}
                className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition hover:bg-slate-100">
                <Avatar src={user?.profile_photo_url || user?.profile_photo} name={user?.name} size="sm" />
                <span className="hidden text-left md:block">
                    <span className="block max-w-[140px] truncate text-sm font-semibold leading-tight text-neutral-darkest">{user?.name}</span>
                    <span className="block text-xs leading-tight text-neutral-medium">{ROLE_LABEL[role]}</span>
                </span>
                <ChevronDown size={16} className="hidden text-slate-400 md:block" />
            </button>
            {open && (
                <div role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift animate-scale-in origin-top-right z-50">
                    <div className="border-b border-slate-100 px-4 py-3">
                        <p className="truncate text-sm font-semibold text-neutral-darkest">{user?.name}</p>
                        <p className="truncate text-xs text-neutral-medium">{user?.email}</p>
                    </div>
                    <div className="p-1.5">
                        {profileLink && (
                            <Link role="menuitem" to={profileLink} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-dark hover:bg-slate-50">
                                <UserCircle size={16} className="text-slate-400" /> View public profile
                            </Link>
                        )}
                        {role !== 'admin' && (
                            <Link role="menuitem" to="/my-profile" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-dark hover:bg-slate-50">
                                <ShieldCheck size={16} className="text-slate-400" /> Account settings
                            </Link>
                        )}
                        <Link role="menuitem" to="/" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-dark hover:bg-slate-50">
                            <Home size={16} className="text-slate-400" /> Home page
                        </Link>
                        <button role="menuitem" onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">
                            <LogOut size={16} /> Log out
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

/** Signed-in layout: role-aware sidebar, top bar with SOS / cart / notifications / account. */
const AppShell = () => {
    const [user, setUser] = useState(authService.getCurrentUser());
    const role = roleOf(user);
    const [drawer, setDrawer] = useState(false);
    const { pathname } = useLocation();
    const { cartCount } = useCart();
    const unread = useUnreadMessages(role !== 'admin');

    // Keep the header in sync when a page refreshes the cached user (e.g. after editing the profile).
    useEffect(() => {
        const sync = () => setUser(authService.getCurrentUser());
        sync();
        window.addEventListener('storage', sync);
        window.addEventListener('user:updated', sync);
        return () => { window.removeEventListener('storage', sync); window.removeEventListener('user:updated', sync); };
    }, [pathname]);

    useEffect(() => { setDrawer(false); }, [pathname]);

    const fullBleed = pathname.startsWith('/messages');

    return (
        <div className="min-h-screen bg-canvas">
            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/80 bg-white lg:block">
                <SidebarContent role={role} user={user} unread={unread} />
            </aside>

            {/* Mobile drawer */}
            {drawer && (
                <div className="fixed inset-0 z-[70] lg:hidden">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setDrawer(false)} />
                    <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-2xl animate-fade-in-up">
                        <button onClick={() => setDrawer(false)} className="absolute right-3 top-5 rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close menu"><X size={20} /></button>
                        <SidebarContent role={role} user={user} unread={unread} onNavigate={() => setDrawer(false)} />
                    </aside>
                </div>
            )}

            <div className="lg:pl-64">
                <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
                    <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
                        <button onClick={() => setDrawer(true)} className="-ml-1 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu size={22} /></button>
                        <Link to={authService.homePath(user)} className="flex items-center gap-2 lg:hidden">
                            <img src="/favicon.png" alt="ShareStrength" className="h-8 w-8 rounded-lg" />
                        </Link>
                        <div className="flex-1" />
                        {role === 'pwd' && <SOSButton />}
                        {role === 'pwd' && (
                            <Link to="/cart" className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-primary" aria-label={`Cart, ${cartCount} items`}>
                                <ShoppingCart size={20} />
                                {cartCount > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{cartCount}</span>}
                            </Link>
                        )}
                        <NotificationBell />
                        <div className="mx-1 hidden h-8 w-px bg-slate-200 sm:block" />
                        <UserMenu user={user} role={role} />
                    </div>
                </header>

                <main id="main-content" className={fullBleed ? '' : 'mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8'}>
                    <div key={pathname} className="animate-page-in">
                        <Outlet />
                    </div>
                </main>
            </div>

            {role !== 'admin' && <Chatbot />}
        </div>
    );
};

export default AppShell;
