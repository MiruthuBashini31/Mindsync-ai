import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
    User,
    Lock,
    Bell,
    Moon,
    Sun,
    Shield,
    Key,
    LogOut,
    Save,
    Trash2,
    Mail,
    Smartphone
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Settings = () => {
    const { user, logout } = useAuth();
    const [activeTab, setActiveTab] = useState('profile');
    const { register, handleSubmit } = useForm({
        defaultValues: {
            name: user?.name || '',
            email: user?.email || '',
        }
    });

    const [darkMode, setDarkMode] = useState(() =>
        localStorage.getItem('theme') === 'dark'
    );

    const toggleDarkMode = () => {
        const newMode = !darkMode;
        setDarkMode(newMode);
        document.documentElement.classList.toggle('dark');
        localStorage.setItem('theme', newMode ? 'dark' : 'light');
    };

    const { showToast } = useToast();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');

    const onSubmit = (data) => {
        console.log('Saved:', data);
        showToast('Settings saved successfully!', 'success');
    };

    const handlePasswordChange = () => {
        if (!currentPassword || !newPassword) { showToast('Please fill in both password fields', 'error'); return; }
        if (newPassword.length < 6) { showToast('New password must be at least 6 characters', 'error'); return; }
        showToast('Password updated successfully!', 'success');
        setCurrentPassword('');
        setNewPassword('');
    };

    const tabs = [
        { id: 'profile', label: 'Profile', icon: <User size={18} /> },
        { id: 'security', label: 'Security', icon: <Lock size={18} /> },
        { id: 'notifications', label: 'Notifications', icon: <Bell size={18} /> },
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Account Settings</h1>
                <p className="text-muted-foreground mt-1">Manage your identity, security, and application preferences.</p>
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
                {/* Sidebar Tabs */}
                <div className="lg:w-64 shrink-0 space-y-1">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === tab.id
                                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                                }`}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                    <div className="pt-4 mt-4 border-t border-border">
                        <button
                            onClick={logout}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm text-red-500 hover:bg-red-500/10 transition-all"
                        >
                            <LogOut size={18} />
                            Logout
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
                    {activeTab === 'profile' && (
                        <div className="p-8 space-y-8 animate-in fade-in duration-300">
                            <div className="flex items-center gap-6">
                                <div className="relative group">
                                    <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-primary to-blue-600 flex items-center justify-center text-3xl font-black text-white shadow-xl">
                                        {user?.name?.charAt(0) || 'U'}
                                    </div>
                                    <button className="absolute -bottom-2 -right-2 p-2 bg-card border border-border rounded-lg shadow-lg hover:bg-muted transition-all">
                                        <Smartphone size={16} className="text-muted-foreground" />
                                    </button>
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold">{user?.name}</h3>
                                    <p className="text-sm text-muted-foreground">{user?.email}</p>
                                    <p className="text-xs font-bold text-primary mt-1 uppercase tracking-widest">{user?.role} Account</p>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pt-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest pl-1">Display Name</label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                                            <input
                                                {...register('name')}
                                                className="w-full bg-muted/30 border border-input rounded-xl py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-primary/20 focus:outline-none font-medium"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest pl-1">Email Address</label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                                            <input
                                                {...register('email')}
                                                disabled
                                                className="w-full bg-muted/50 border border-input rounded-xl py-2.5 pl-10 pr-4 focus:outline-none font-medium opacity-60 cursor-not-allowed"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest pl-1">Bio / Role Description</label>
                                    <textarea
                                        rows="3"
                                        placeholder="Senior Project Analyst with 5+ years experience..."
                                        className="w-full bg-muted/30 border border-input rounded-xl p-4 focus:ring-2 focus:ring-primary/20 focus:outline-none font-medium text-sm"
                                    />
                                </div>

                                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-2xl border border-border">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-lg ${darkMode ? 'bg-indigo-500/20 text-indigo-400' : 'bg-amber-500/20 text-amber-600'}`}>
                                            {darkMode ? <Moon size={20} /> : <Sun size={20} />}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold">{darkMode ? 'Dark Mode' : 'Light Mode'} Active</p>
                                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">System Theme Appearance</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={toggleDarkMode}
                                        className={`w-14 h-7 rounded-full transition-all relative ${darkMode ? 'bg-indigo-500' : 'bg-slate-300'}`}
                                    >
                                        <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${darkMode ? 'left-8' : 'left-1'}`} />
                                    </button>
                                </div>

                                <div className="pt-4 flex justify-end">
                                    <button type="submit" className="flex items-center gap-2 bg-primary text-white px-8 py-3 rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
                                        <Save size={18} /> Save Profile Changes
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {activeTab === 'security' && (
                        <div className="p-8 space-y-8 animate-in fade-in duration-300">
                            <div className="space-y-2">
                                <h3 className="text-xl font-bold flex items-center gap-2 text-indigo-500">
                                    <Shield size={24} /> Security Credentials
                                </h3>
                                <p className="text-sm text-muted-foreground">Keep your account secure by using a strong password and enabling 2FA.</p>
                            </div>

                            <div className="space-y-6 pt-4 border-t border-border">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest pl-1">Current Password</label>
                                        <div className="relative">
                                            <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                                            <input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="••••••••" className="w-full bg-muted/30 border border-input rounded-xl py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-primary/20 focus:outline-none" />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest pl-1">New Password</label>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                                            <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" className="w-full bg-muted/30 border border-input rounded-xl py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-primary/20 focus:outline-none" />
                                        </div>
                                    </div>
                                </div>

                                <button onClick={handlePasswordChange} className="flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
                                    <Save size={16} /> Update Password
                                </button>

                                <div className="p-6 bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-200 dark:border-red-800/50 flex flex-col md:flex-row items-center justify-between gap-4 mt-8">
                                    <div>
                                        <h4 className="font-bold text-red-600 dark:text-red-400">Hazard Zone</h4>
                                        <p className="text-xs text-red-800/60 dark:text-red-400/60">Once you delete your account, there is no going back. Please be certain.</p>
                                    </div>
                                    <button onClick={() => showToast('Account deletion request initiated. Check your email.', 'error')} className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-500/20">
                                        <Trash2 size={16} /> Delete Account
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'notifications' && (
                        <div className="p-8 space-y-8 animate-in fade-in duration-300">
                            <div className="space-y-2">
                                <h3 className="text-xl font-bold flex items-center gap-2 text-primary">
                                    <Bell size={24} /> Communication Settings
                                </h3>
                                <p className="text-sm text-muted-foreground">Select how you want to be notified about your DPR reports and system alerts.</p>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-border">
                                {[
                                    { title: 'Analysis Completed', desc: 'Notify me when AI has finished processing a report.', enabled: true },
                                    { title: 'System Updates', desc: 'New feature releases and performance improvements.', enabled: true },
                                    { title: 'Collaborator Mentions', desc: 'When someone tags you in a quality assessment comment.', enabled: false },
                                    { title: 'Security Alerts', desc: 'Login attempts from new devices or password changes.', enabled: true },
                                ].map((notif, i) => (
                                    <div key={i} className="flex items-center justify-between py-4 border-b border-border last:border-0 group">
                                        <div>
                                            <p className="text-sm font-bold group-hover:text-primary transition-colors">{notif.title}</p>
                                            <p className="text-xs text-muted-foreground">{notif.desc}</p>
                                        </div>
                                        <button onClick={() => showToast(`${notif.title} preference updated`, 'info')} className={`w-12 h-6 rounded-full relative transition-all ${notif.enabled ? 'bg-primary' : 'bg-slate-300'}`}>
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${notif.enabled ? 'left-7' : 'left-1'}`} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Settings;
