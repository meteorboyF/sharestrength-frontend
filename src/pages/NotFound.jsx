import React from 'react';
import { Link } from 'react-router-dom';
import authService from '../services/authService';

const NotFound = () => {
    const signedIn = !!localStorage.getItem('token');
    return (
        <main className="min-h-screen flex flex-col items-center justify-center bg-neutral-light px-6 text-center font-sans">
            <img src="/img/logo2.png" alt="ShareStrength" className="h-12 mb-8" />
            <p className="text-7xl font-extrabold text-primary">404</p>
            <h1 className="mt-4 text-2xl font-bold text-neutral-darkest">We couldn't find that page</h1>
            <p className="mt-2 text-neutral-medium max-w-md">The page may have moved, or the link might be incorrect.</p>
            <div className="mt-8 flex gap-3">
                <Link to="/" className="rounded-lg bg-white border border-neutral-200 px-5 py-2.5 text-sm font-semibold text-neutral-dark hover:bg-neutral-50">Go to homepage</Link>
                {signedIn && (
                    <Link to={authService.homePath()} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">Back to dashboard</Link>
                )}
            </div>
        </main>
    );
};

export default NotFound;
