import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import authService from '../services/authService';

const typeOf = (user) => {
    const t = user?.account_type || user?.role;
    if (t === 'caregiver') return 'helpmate';
    return t || 'pwd';
};

/**
 * Guards a route: unauthenticated visitors go to /login, and signed-in users
 * whose account type is not allowed are sent to their own home dashboard.
 */
const RequireAuth = ({ roles, children }) => {
    const location = useLocation();
    const token = localStorage.getItem('token');
    const user = authService.getCurrentUser();

    if (!token || !user) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }
    if (roles && !roles.includes(typeOf(user))) {
        return <Navigate to={authService.homePath(user)} replace />;
    }
    return children;
};

export default RequireAuth;
