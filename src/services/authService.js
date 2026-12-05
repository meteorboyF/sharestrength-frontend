import api from './api';

const persistSession = (data) => {
    if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify({ ...data.user, account_type: data.account_type || data.user?.account_type }));
    }
};

const authService = {
    login: async (credentials) => {
        const response = await api.post('/login', credentials);
        persistSession(response.data);
        return response.data;
    },

    register: async (userData) => {
        const response = await api.post('/register', userData);
        persistSession(response.data);
        return response.data.user;
    },

    logout: async () => {
        try {
            await api.post('/logout');
        } catch {
            // Ignore network errors — always clear the local session.
        }
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    },

    getCurrentUser: () => {
        try {
            return JSON.parse(localStorage.getItem('user'));
        } catch {
            return null;
        }
    },

    // Route to the right home page for the signed-in account type.
    homePath: (user = authService.getCurrentUser()) => {
        const type = user?.account_type || user?.role;
        if (type === 'helpmate' || type === 'caregiver') return '/helper-dashboard';
        if (type === 'admin') return '/admin-dashboard';
        return user ? '/dashboard' : '/login';
    },
};

export default authService;
