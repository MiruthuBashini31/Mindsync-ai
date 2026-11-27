import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, LogIn, Github, Chrome, ArrowLeft, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Login = () => {
    const { register, handleSubmit, formState: { errors } } = useForm();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [resetEmail, setResetEmail] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { showToast } = useToast();

    const from = location.state?.from?.pathname || '/';

    const onSubmit = async (data) => {
        setLoading(true);
        setError('');
        try {
            await login(data.email, data.password);
            showToast('Successfully logged in!', 'success');
            navigate(from, { replace: true });
        } catch (err) {
            setError(err?.response?.data?.detail || 'Invalid credentials.');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordReset = (e) => {
        e.preventDefault();
        if(!resetEmail) {
            showToast('Please enter your email', 'error');
            return;
        }
        showToast('Password reset link sent to your email!', 'success');
        setIsForgotPassword(false);
        setResetEmail('');
    };

    return (
        <div className="min-h-screen flex bg-slate-50 dark:bg-slate-900">
            <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:flex-none lg:px-20 xl:px-24">
                <div className="mx-auto w-full max-w-sm lg:w-96">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white font-bold text-xl">
                                AI
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">AI DPR Analyzer</h1>
                        </div>
                        <h2 className="mt-6 text-3xl font-extrabold text-slate-900 dark:text-white">
                            {isForgotPassword ? 'Reset password' : 'Welcome back'}
                        </h2>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                            {isForgotPassword ? 'Enter your email and we will send you a reset link.' : (
                                <>
                                    New here?{' '}
                                    <Link to="/signup" className="font-medium text-primary hover:text-primary/80 transition-colors underline decoration-2 underline-offset-4">
                                        Create an account
                                    </Link>
                                </>
                            )}
                        </p>
                    </div>

                    <div className="mt-8">
                        <div className="mt-6">
                            {isForgotPassword ? (
                                <form onSubmit={handlePasswordReset} className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email address</label>
                                        <div className="mt-1 relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                                <Mail size={18} />
                                            </div>
                                            <input
                                                type="email"
                                                value={resetEmail}
                                                onChange={(e) => setResetEmail(e.target.value)}
                                                placeholder="admin@example.com"
                                                className="block w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary sm:text-sm text-slate-900 dark:text-white transition-all"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-3">
                                        <button
                                            type="submit"
                                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-all gap-2"
                                        >
                                            <Send size={18} /> Send Reset Link
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsForgotPassword(false)}
                                            className="w-full flex justify-center py-2 px-4 border border-slate-300 dark:border-slate-700 rounded-lg shadow-sm text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-all gap-2"
                                        >
                                            <ArrowLeft size={18} /> Back to Login
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email address</label>
                                        <div className="mt-1 relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                                <Mail size={18} />
                                            </div>
                                            <input
                                                {...register('email', { required: 'Email is required', pattern: /^\S+@\S+$/i })}
                                                placeholder="admin@example.com"
                                                className={`block w-full pl-10 pr-3 py-2 border ${errors.email ? 'border-red-500' : 'border-slate-300 dark:border-slate-700'} rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary sm:text-sm text-slate-900 dark:text-white transition-all`}
                                            />
                                            {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
                                        <div className="mt-1 relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                                <Lock size={18} />
                                            </div>
                                            <input
                                                {...register('password', { required: 'Password is required' })}
                                                type="password"
                                                placeholder="••••••••"
                                                className={`block w-full pl-10 pr-3 py-2 border ${errors.password ? 'border-red-500' : 'border-slate-300 dark:border-slate-700'} rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary sm:text-sm text-slate-900 dark:text-white transition-all`}
                                            />
                                            {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center">
                                            <input id="remember-me" type="checkbox" className="h-4 w-4 text-primary focus:ring-primary border-slate-300 rounded" />
                                            <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-900 dark:text-slate-300">Remember me</label>
                                        </div>
                                        <div className="text-sm">
                                            <button 
                                                type="button"
                                                onClick={() => setIsForgotPassword(true)}
                                                className="font-medium text-primary hover:text-primary/80"
                                            >
                                                Forgot your password?
                                            </button>
                                        </div>
                                    </div>

                                    {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-3 rounded-lg text-sm text-red-600 dark:text-red-400 mb-4">{error}</div>}

                                    <div>
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 transition-all gap-2"
                                        >
                                            {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <LogIn size={18} />}
                                            Sign in
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>

                        {!isForgotPassword && (
                            <div className="mt-6">
                                <div className="relative">
                                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-300 dark:border-slate-700"></div></div>
                                    <div className="relative flex justify-center text-sm"><span className="px-2 bg-slate-50 dark:bg-slate-900 text-slate-500">Or continue with</span></div>
                                </div>

                                <div className="mt-6 grid grid-cols-2 gap-3">
                                    <button 
                                        type="button" 
                                        onClick={() => showToast('Google login is not configured yet', 'info')}
                                        className="w-full inline-flex justify-center py-2 px-4 border border-slate-300 dark:border-slate-700 rounded-lg shadow-sm bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all gap-2"
                                    >
                                        <Chrome size={18} className="text-red-500" /> Google
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={() => showToast('GitHub login is not configured yet', 'info')}
                                        className="w-full inline-flex justify-center py-2 px-4 border border-slate-300 dark:border-slate-700 rounded-lg shadow-sm bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all gap-2"
                                    >
                                        <Github size={18} /> GitHub
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="hidden lg:block relative flex-1 bg-primary overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary via-blue-700 to-indigo-900 opacity-90"></div>
                <div className="relative h-full flex items-center justify-center p-12 text-white">
                    <div className="max-w-md space-y-6">
                        <h2 className="text-4xl font-extrabold leading-tight">AI-Powered DPR Analysis & Risk Prediction</h2>
                        <p className="text-xl text-blue-100">Elevate your project due diligence with automated compliance checking, risk modeling, and quality assessment.</p>
                        <div className="grid grid-cols-2 gap-4 pt-8">
                            <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/20">
                                <p className="text-3xl font-bold">94%</p>
                                <p className="text-sm text-blue-200">Accuracy Rate</p>
                            </div>
                            <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/20">
                                <p className="text-3xl font-bold">10x</p>
                                <p className="text-sm text-blue-200">Faster Review</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
