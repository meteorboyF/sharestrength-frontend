import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import NotificationBell from '../components/NotificationBell';
import authService from '../services/authService';
import { Users, UserCheck, Briefcase, DollarSign, TrendingUp, Shield, LogOut } from 'lucide-react';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalHelpers: 0,
        totalTasks: 0,
        totalPayments: 0,
        pendingPayments: 0,
        totalEarnings: 0
    });
    const [loading, setLoading] = useState(true);
    const [taskPipeline, setTaskPipeline] = useState({});
    const [sosAlerts, setSosAlerts] = useState([]);

    const fetchSos = async () => {
        try {
            const res = await api.get('/admin/sos');
            setSosAlerts(Array.isArray(res.data) ? res.data : []);
        } catch {
            setSosAlerts([]);
        }
    };

    const resolveSos = async (id) => {
        await api.put(`/sos/${id}/resolve`);
        fetchSos();
    };

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            // Fetch statistics from various endpoints
            const [usersRes, helpersRes, tasksRes, paymentsRes] = await Promise.all([
                api.get('/users').catch(() => ({ data: [] })),
                api.get('/helpers').catch(() => ({ data: [] })),
                api.get('/tasks').catch(() => ({ data: [] })),
                api.get('/payments').catch(() => ({ data: [] }))
            ]);

            const users = Array.isArray(usersRes.data) ? usersRes.data : [];
            const helpers = Array.isArray(helpersRes.data) ? helpersRes.data : [];
            const tasks = Array.isArray(tasksRes.data) ? tasksRes.data : [];
            const payments = Array.isArray(paymentsRes.data) ? paymentsRes.data : [];

            const totalEarnings = payments
                .filter(p => p.status === 'paid')
                .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

            const pendingPayments = payments.filter(p => p.status === 'pending').length;
            setTaskPipeline(tasks.reduce((acc, t) => ({ ...acc, [t.status]: (acc[t.status] || 0) + 1 }), {}));
            fetchSos();

            setStats({
                totalUsers: users.length,
                totalHelpers: helpers.length,
                totalTasks: tasks.length,
                totalPayments: payments.length,
                pendingPayments,
                totalEarnings
            });
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await authService.logout();
        navigate('/login');
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 font-sans">
            {/* Header */}
            <header className="bg-white shadow-sm border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <Shield className="text-primary" size={32} />
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
                            <p className="text-xs text-slate-500">ShareStrength Management Panel</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                    <NotificationBell />
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Welcome Banner */}
                <div className="bg-gradient-to-r from-primary to-purple-600 text-white rounded-xl p-6 mb-8 shadow-lg">
                    <h2 className="text-2xl font-bold mb-2">Welcome, Administrator! 👋</h2>
                    <p className="text-white/90">Monitor and manage the ShareStrength platform from here.</p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {/* Total Users */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-4">
                            <div className="bg-blue-100 p-3 rounded-lg">
                                <Users className="text-blue-600" size={24} />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 uppercase">Users (PWD)</span>
                        </div>
                        <h3 className="text-3xl font-bold text-slate-900">{stats.totalUsers}</h3>
                        <p className="text-sm text-slate-500 mt-1">Registered Users</p>
                    </div>

                    {/* Total Helpers */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-4">
                            <div className="bg-green-100 p-3 rounded-lg">
                                <UserCheck className="text-green-600" size={24} />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 uppercase">Helpers</span>
                        </div>
                        <h3 className="text-3xl font-bold text-slate-900">{stats.totalHelpers}</h3>
                        <p className="text-sm text-slate-500 mt-1">Available Helpers</p>
                    </div>

                    {/* Total Tasks */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-4">
                            <div className="bg-purple-100 p-3 rounded-lg">
                                <Briefcase className="text-purple-600" size={24} />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 uppercase">Tasks</span>
                        </div>
                        <h3 className="text-3xl font-bold text-slate-900">{stats.totalTasks}</h3>
                        <p className="text-sm text-slate-500 mt-1">Total Tasks Posted</p>
                    </div>

                    {/* Pending Payments */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-4">
                            <div className="bg-yellow-100 p-3 rounded-lg">
                                <DollarSign className="text-yellow-600" size={24} />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 uppercase">Pending</span>
                        </div>
                        <h3 className="text-3xl font-bold text-slate-900">{stats.pendingPayments}</h3>
                        <p className="text-sm text-slate-500 mt-1">Pending Payments</p>
                    </div>

                    {/* Total Payments */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-4">
                            <div className="bg-indigo-100 p-3 rounded-lg">
                                <TrendingUp className="text-indigo-600" size={24} />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 uppercase">Payments</span>
                        </div>
                        <h3 className="text-3xl font-bold text-slate-900">{stats.totalPayments}</h3>
                        <p className="text-sm text-slate-500 mt-1">Total Transactions</p>
                    </div>

                    {/* Total Earnings */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-4">
                            <div className="bg-emerald-100 p-3 rounded-lg">
                                <DollarSign className="text-emerald-600" size={24} />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 uppercase">Earnings</span>
                        </div>
                        <h3 className="text-3xl font-bold text-slate-900">${stats.totalEarnings.toFixed(2)}</h3>
                        <p className="text-sm text-slate-500 mt-1">Platform Revenue</p>
                    </div>
                </div>

                {/* Emergency alerts + task pipeline */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-slate-900">🚨 Emergency SOS Alerts</h3>
                            <span className={`px-3 py-1 text-xs font-bold rounded-full ${sosAlerts.some(a => a.status === 'active') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                {sosAlerts.filter(a => a.status === 'active').length} active
                            </span>
                        </div>
                        {sosAlerts.length === 0 ? (
                            <p className="text-sm text-slate-500">No emergency alerts. Users can trigger SOS from their dashboard.</p>
                        ) : (
                            <ul className="space-y-3 max-h-64 overflow-y-auto">
                                {sosAlerts.map(a => (
                                    <li key={a.id} className={`p-3 rounded-lg border ${a.status === 'active' ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-slate-50'}`}>
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-bold text-slate-900">{a.user?.name} — “{a.message}”</p>
                                                <p className="text-xs text-slate-500 mt-1">📍 {a.location} · {new Date(a.created_at).toLocaleString()}</p>
                                                <p className="text-xs text-slate-500">Notified: {a.notified.map(n => n.name).join(', ') || 'no contacts'}</p>
                                            </div>
                                            {a.status === 'active' ? (
                                                <button onClick={() => resolveSos(a.id)} className="text-xs font-bold bg-white border border-red-300 text-red-700 px-3 py-1 rounded-full hover:bg-red-100">Resolve</button>
                                            ) : (
                                                <span className="text-xs font-bold text-green-700">Resolved</span>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
                        <h3 className="text-lg font-bold text-slate-900 mb-4">Task Pipeline</h3>
                        <div className="space-y-3">
                            {[
                                ['open', 'Open', 'bg-emerald-500'],
                                ['requested', 'Offer sent', 'bg-amber-500'],
                                ['accepted', 'Accepted', 'bg-sky-500'],
                                ['in_progress', 'In progress', 'bg-blue-600'],
                                ['paused', 'Paused', 'bg-slate-400'],
                                ['completed', 'Completed', 'bg-purple-600'],
                            ].map(([key, label, color]) => {
                                const count = taskPipeline[key] || 0;
                                const pct = stats.totalTasks ? Math.round((count / stats.totalTasks) * 100) : 0;
                                return (
                                    <div key={key}>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="font-medium text-slate-700">{label}</span>
                                            <span className="text-slate-500">{count}</span>
                                        </div>
                                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Info Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* System Status */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
                        <h3 className="text-lg font-bold text-slate-900 mb-4">System Status</h3>
                        <div className="space-y-3">
                            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                <span className="text-sm font-medium text-slate-700">API Server</span>
                                <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Online</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                <span className="text-sm font-medium text-slate-700">Database</span>
                                <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Connected</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                <span className="text-sm font-medium text-slate-700">Authentication</span>
                                <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Active</span>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
                        <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h3>
                        <div className="space-y-3">
                            <button
                                onClick={() => navigate('/admin/users')}
                                className="w-full text-left p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition">
                                <span className="text-sm font-medium text-slate-700">View All Users</span>
                            </button>
                            <button
                                onClick={() => navigate('/admin/helpers')}
                                className="w-full text-left p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition">
                                <span className="text-sm font-medium text-slate-700">View All Helpers</span>
                            </button>
                            <button
                                onClick={() => navigate('/admin/payments')}
                                className="w-full text-left p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition">
                                <span className="text-sm font-medium text-slate-700">Manage Payments</span>
                            </button>
                            <button
                                onClick={() => navigate('/admin/reviews')}
                                className="w-full text-left p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition">
                                <span className="text-sm font-medium text-slate-700">Manage Reviews</span>
                            </button>
                            <button
                                onClick={() => navigate('/admin/resources')}
                                className="w-full text-left p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition">
                                <span className="text-sm font-medium text-slate-700">Upload Resources</span>
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminDashboard;
