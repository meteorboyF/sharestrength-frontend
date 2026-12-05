import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

/** Layout for public pages outside the landing page (marketplace, product, cart). */
const PublicLayout = () => (
    <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar solid />
        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-24 sm:px-6 lg:px-8">
            <div className="animate-page-in"><Outlet /></div>
        </main>
        <Footer />
    </div>
);

export default PublicLayout;
