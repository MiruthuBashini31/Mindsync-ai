import React, { useState, useEffect } from 'react';
import {
    Users, ShieldAlert, Activity, Trash2, AlertCircle,
    MoreVertical, Search, CheckCircle, UserPlus, X, Edit2
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { getAdminUsers, addAdminUser, toggleUserStatus, deleteAdminUser, getAdminStats } from '../services/api';

const initialFlagged = [
    { id: 'DPR-009', name: 'Coastal Bridge Project', reason: 'Missing Environmental Clearance', level: 'High' },
    { id: 'DPR-012', name: 'Telecom Tower Cluster', reason: 'Unrealistic Revenue Projection', level: 'Medium' },
];

const AdminPanel = () => {
    const { showToast } = useToast();
    const [users, setUsers] = useState([]);
    const [stats, setStats] = useState({ totalUsers: 0, totalReports: 0, totalFeedback: 0 });
    const [flaggedReports, setFlaggedReports] = useState(initialFlagged);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Analyst' });
    const [actionMenu, setActionMenu] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([getAdminUsers(), getAdminStats()])
            .then(([u, s]) => {
                setUsers(u.map(user => ({ ...user, status: user.status || 'Active' })));
                setStats(s);
            })
            .catch(() => showToast('Failed to load admin data', 'error'))
            .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleAddUser = async () => {
        if (!newUser.name || !newUser.email) { showToast('Name and email are required', 'error'); return; }
        try {
            const { user } = await addAdminUser(newUser.name, newUser.email, newUser.role);
            setUsers(prev => [user, ...prev]);
            setNewUser({ name: '', email: '', role: 'Analyst' });
            setShowAddModal(false);
            showToast(`User ${user.name} added successfully!`, 'success');
        } catch (err) {
            showToast(err?.response?.data?.detail || 'Failed to add user', 'error');
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            const { newStatus } = await toggleUserStatus(id);
            setUsers(prev => prev.map(u => u.id === id ? { ...u, status: newStatus } : u));
            showToast(`User status updated to ${newStatus}`, 'info');
        } catch { showToast('Failed to update status', 'error'); }
        setActionMenu(null);
    };

    const handleDeleteUser = async (id) => {
        const u = users.find(u => u.id === id);
        try {
            await deleteAdminUser(id);
            setUsers(prev => prev.filter(u => u.id !== id));
            showToast(`${u.name} removed`, 'error');
        } catch { showToast('Failed to delete user', 'error'); }
        setActionMenu(null);
    };

    const handleResolve = (id) => {
        setFlaggedReports(prev => prev.filter(r => r.id !== id));
        showToast(`Report ${id} resolved`, 'success');
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            {/* Add User Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold">Add New User</h3>
                            <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X size={18} /></button>
                        </div>
                        <div className="space-y-3">
                            <input placeholder="Full Name" value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))}
                                className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                            <input placeholder="Email Address" value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))}
                                className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                            <select value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value }))}
                                className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
                                <option>Analyst</option>
                                <option>Reviewer</option>
                                <option>Admin</option>
                            </select>
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setShowAddModal(false)} className="flex-1 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">Cancel</button>
                            <button onClick={handleAddUser} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700">Add User</button>
                        </div>
                    </div>
                </div>
            )}

            <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Admin Control Center</h1>
                <p className="text-muted-foreground mt-1 text-slate-500 dark:text-slate-400">Manage users, monitor system health, and review flagged project reports.</p>
            </div>

            {/* System Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Total Users', value: stats.totalUsers.toString(), icon: <Users className="text-blue-500" />, trend: `${users.filter(u => u.status === 'Active').length} active` },
                    { label: 'Total Reports', value: stats.totalReports.toString(), icon: <ShieldAlert className="text-red-500" />, trend: 'From DB' },
                    { label: 'Active Sessions', value: '34', icon: <Activity className="text-emerald-500" />, trend: 'Stable' },
                    { label: 'Total Feedback', value: stats.totalFeedback.toString(), icon: <Trash2 className="text-amber-500" />, trend: 'Recorded' }
                ].map((stat, i) => (
                    <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-start justify-between group hover:border-blue-500 transition-all">
                        <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{stat.label}</p>
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white">{stat.value}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 inline-block px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                                {stat.trend}
                            </p>
                        </div>
                        <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl group-hover:scale-110 transition-transform">
                            {stat.icon}
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* User Management Table */}
                <div className="xl:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 flex-wrap">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Users size={20} className="text-blue-500" /> User Directory
                        </h3>
                        <div className="flex gap-2">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                <input
                                    type="text"
                                    placeholder="Find user..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-48 transition-all"
                                />
                            </div>
                            <button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-1 shadow-lg shadow-blue-500/20">
                                <UserPlus size={16} /> Add
                            </button>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-slate-800/50 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest border-b border-slate-200 dark:border-slate-800">
                                    <th className="px-6 py-4">Name & Email</th>
                                    <th className="px-6 py-4">Role</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Last Activity</th>
                                    <th className="px-6 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                                        <td className="px-6 py-4 flex items-center gap-3">
                                            <div className="w-9 h-9 bg-gradient-to-tr from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-600 rounded-full flex items-center justify-center font-bold text-sm">
                                                {user.name.charAt(0)}
                                            </div>
                                            <div className="space-y-0.5">
                                                <div className="text-sm font-bold text-slate-900 dark:text-white">{user.name}</div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${user.role === 'Admin' ? 'bg-indigo-500/10 text-indigo-500' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <div className={`w-2 h-2 rounded-full ${user.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                                <span className="text-xs font-semibold">{user.status}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-medium text-slate-500 dark:text-slate-400">{new Date(user.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right relative">
                                            <button onClick={() => setActionMenu(actionMenu === user.id ? null : user.id)} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors text-slate-500">
                                                <MoreVertical size={18} />
                                            </button>
                                            {actionMenu === user.id && (
                                                <div className="absolute right-4 top-10 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-20 w-40 overflow-hidden">
                                                    <button onClick={() => handleToggleStatus(user.id)} className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2">
                                                        <Edit2 size={14} /> Toggle Status
                                                    </button>
                                                    <button onClick={() => handleDeleteUser(user.id)} className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2">
                                                        <Trash2 size={14} /> Remove User
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {filteredUsers.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-10 text-center text-sm text-slate-400">No users found</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Flagged Reports Column */}
                <div className="space-y-6">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                        <h3 className="text-lg font-bold flex items-center gap-2 text-red-500">
                            <ShieldAlert size={20} /> Urgency Queue
                        </h3>
                        <div className="space-y-4">
                            {flaggedReports.length === 0 && (
                                <p className="text-sm text-slate-400 text-center py-4">No flagged reports</p>
                            )}
                            {flaggedReports.map((report) => (
                                <div key={report.id} className="p-4 bg-slate-50 dark:bg-slate-800 border-l-4 border-red-500 rounded-lg group">
                                    <div className="flex justify-between items-start mb-2">
                                        <h4 className="text-sm font-bold">{report.name}</h4>
                                        <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded font-black">{report.level}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{report.reason}</p>
                                    <div className="flex gap-2">
                                        <button onClick={() => handleResolve(report.id)} className="flex-1 py-2 bg-emerald-500 text-white text-[10px] font-bold rounded hover:bg-emerald-600 transition-colors flex items-center justify-center gap-1">
                                            <CheckCircle size={12} /> Resolve
                                        </button>
                                        <button onClick={() => showToast(`Opening review panel for ${report.id}`, 'info')} className="flex-1 py-2 bg-slate-200 dark:bg-slate-700 text-[10px] font-bold rounded hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors flex items-center justify-center gap-1">
                                            <AlertCircle size={12} /> Review
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-2xl text-white shadow-xl shadow-blue-500/20">
                        <h4 className="font-bold flex items-center gap-2 text-lg mb-2">
                            <Activity size={20} className="animate-pulse" /> System Realtime
                        </h4>
                        <p className="text-xs text-blue-100 leading-relaxed mb-4">
                            Global server clusters are at Healthy state. No pending analysis delays reported in the last 24h.
                        </p>
                        <div className="space-y-3">
                            <div className="space-y-1">
                                <div className="flex justify-between text-[10px] font-bold">
                                    <span>CPU LOAD</span>
                                    <span>22%</span>
                                </div>
                                <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-400 w-[22%]" />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <div className="flex justify-between text-[10px] font-bold">
                                    <span>RAM USAGE</span>
                                    <span>48%</span>
                                </div>
                                <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-400 w-[48%]" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminPanel;
