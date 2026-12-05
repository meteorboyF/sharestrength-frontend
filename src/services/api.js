import axios from 'axios';
import { DEMO_MODE } from '../demo/config';
import { mockAdapter } from '../demo/mockServer';

// In demo mode (default) every request is served by an in-browser mock of the
// Laravel API, so the frontend works standalone (e.g. on Vercel).
// Set VITE_API_MODE=live and VITE_API_BASE_URL to talk to the real backend.
const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
    withCredentials: !DEMO_MODE,
    ...(DEMO_MODE ? { adapter: mockAdapter } : {}),
});

// Add interceptor to include token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Conversation APIs
export const getConversations = () => api.get('/conversations');
export const getConversation = (id, page = 1) => api.get(`/conversations/${id}?page=${page}`);
export const getOrCreateConversation = (data) => api.post('/conversations/get-or-create', data);

// Message APIs
export const sendMessage = (data) => api.post('/messages', data);
export const markMessageAsRead = (id) => api.patch(`/messages/${id}/read`);
export const markConversationAsRead = (conversationId) => api.patch(`/conversations/${conversationId}/read`);

export default api;
