import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Siren, Accessibility } from 'lucide-react';
const Hero = () => {
  return (
    <section className="relative bg-cover bg-center pt-32 pb-32 md:pt-48 md:pb-44 text-center overflow-hidden" style={{ backgroundImage: "url('/img/indexbg.jpg')" }}>
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-primary-dark/70"></div>

      <div className="container mx-auto px-6 max-w-4xl relative z-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-4 py-1.5 text-sm font-semibold text-white ring-1 ring-white/25 mb-6 will-animate">
          <span className="h-2 w-2 rounded-full bg-secondary-light animate-pulse" /> Accessible care marketplace for Bangladesh
        </span>
        <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-6 leading-tight will-animate">Reliable Help, Right at Your Fingertips.</h1>
        <p className="text-lg md:text-xl text-neutral-light max-w-2xl mx-auto mb-10 will-animate" style={{ transitionDelay: '150ms' }}>
          ShareStrength is the trusted platform connecting individuals with disabilities to a community of vetted, skilled, and compassionate helpmates for everyday tasks and specialized support.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center will-animate" style={{ transitionDelay: '300ms' }}>
          <Link to="/register-user" className="bg-primary text-white font-bold py-4 px-8 rounded-xl shadow-lg hover:bg-primary-dark hover:-translate-y-1 transform transition">
            Find a HelpMate Today
          </Link>
          <Link to="/login" className="bg-white/90 text-primary-dark font-bold py-4 px-8 rounded-xl shadow-lg hover:bg-white hover:-translate-y-1 transform border border-primary/20 transition">Try the Live Demo</Link>
        </div>
        <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm font-medium text-white/90 will-animate" style={{ transitionDelay: '450ms' }}>
          <li className="flex items-center gap-2"><ShieldCheck size={18} className="text-secondary-light" /> Verified HelpMates</li>
          <li className="flex items-center gap-2"><Siren size={18} className="text-red-300" /> One-tap emergency SOS</li>
          <li className="flex items-center gap-2"><Accessibility size={18} className="text-amber-300" /> Voice, TTS &amp; eye tracking</li>
        </ul>
      </div>
    </section>
  );
};

export default Hero;