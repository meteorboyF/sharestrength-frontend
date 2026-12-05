import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ShoppingCart, Menu, X, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import authService from '../services/authService';

/**
 * Public site navigation. On the landing page it starts transparent over the hero
 * and turns into a frosted bar on scroll; elsewhere pass `solid`.
 */
const Navbar = ({ solid = false }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { cartCount } = useCart();
  const signedIn = !!localStorage.getItem('token');
  const light = solid || isScrolled || open;

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const link = `rounded-lg px-3 py-2 text-sm font-semibold transition ${light ? 'text-slate-700 hover:text-primary hover:bg-primary-50' : 'text-white/90 hover:text-white hover:bg-white/10'}`;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${light ? 'border-b border-slate-200/70 bg-white/85 shadow-soft backdrop-blur-xl' : 'bg-transparent'}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:h-[72px]">
        <Link to="/" className="flex items-center gap-2" aria-label="ShareStrength home">
          <img src="/favicon.png" alt="" className="h-9 w-9 rounded-xl shadow-soft" />
          <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-neutral-darkest' : 'text-white'}`}>
            Share<span className={light ? 'text-primary' : 'text-violet-200'}>Strength</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          <a href="/#features" className={link}>Features</a>
          <a href="/#how-it-works" className={link}>How it works</a>
          <NavLink to="/marketplace" className={link}>Marketplace</NavLink>
          <Link to="/cart" className={`${link} relative`} aria-label={`Cart, ${cartCount} items`}>
            <ShoppingCart size={20} />
            {cartCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white ring-2 ring-white">{cartCount}</span>
            )}
          </Link>
          <span className={`mx-2 h-6 w-px ${light ? 'bg-slate-200' : 'bg-white/25'}`} />
          {signedIn ? (
            <Link to={authService.homePath()} className={link}>My dashboard</Link>
          ) : (
            <Link to="/login" className={link}>Log in</Link>
          )}
          <Link to="/register-helpmate" className="ml-1 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-primary-dark">
            Become a HelpMate <ArrowRight size={16} />
          </Link>
        </nav>

        <button onClick={() => setOpen(!open)} className={`rounded-lg p-2 md:hidden ${light ? 'text-neutral-darkest hover:bg-slate-100' : 'text-white hover:bg-white/10'}`} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-2 md:hidden animate-fade-in-up">
          {[
            ['/#features', 'Features', true],
            ['/#how-it-works', 'How it works', true],
            ['/marketplace', 'Marketplace'],
            ['/cart', `Cart${cartCount > 0 ? ` (${cartCount})` : ''}`],
            [signedIn ? authService.homePath() : '/login', signedIn ? 'My dashboard' : 'Log in'],
          ].map(([to, label, anchor]) => anchor
            ? <a key={label} href={to} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 font-semibold text-slate-700 hover:bg-slate-50">{label}</a>
            : <Link key={label} to={to} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 font-semibold text-slate-700 hover:bg-slate-50">{label}</Link>)}
          <Link to="/register-helpmate" onClick={() => setOpen(false)} className="mt-2 block rounded-xl bg-primary px-4 py-3 text-center font-semibold text-white">Become a HelpMate</Link>
        </div>
      )}
    </header>
  );
};

export default Navbar;
