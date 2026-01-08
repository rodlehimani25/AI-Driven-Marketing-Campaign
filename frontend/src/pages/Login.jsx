import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Zap, Lock, Mail, ArrowRight, Sun, Moon, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const { login } = useAuth();
    const { isDarkMode, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        if (email && password) {
            try {
                const response = await fetch('http://localhost:8000/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    login(data.user);
                    navigate('/dashboard');
                } else {
                    alert(data.detail || 'Login failed');
                }
            } catch (error) {
                alert('Network error. Please try again.');
            }
        }
    };

    return (
        <div className={`min-h-screen ${isDarkMode ? 'bg-slate-900' : 'bg-slate-50'} flex items-center justify-center relative overflow-hidden font-sans transition-colors duration-300`}>
            {/* Theme Toggle */}
            <button
                onClick={toggleTheme}
                className={`absolute top-6 right-6 z-20 p-3 rounded-xl ${isDarkMode ? 'bg-slate-800/80 hover:bg-slate-800 border-slate-700 hover:border-slate-600' : 'bg-white/80 hover:bg-white border-slate-200 hover:border-slate-300'} border shadow-lg hover:shadow-xl transition-all backdrop-blur-sm group`}
            >
                {isDarkMode ? (
                    <Sun className={`w-5 h-5 ${isDarkMode ? 'text-slate-300 group-hover:text-amber-400' : 'text-slate-600 group-hover:text-amber-500'} transition-colors`} />
                ) : (
                    <Moon className={`w-5 h-5 ${isDarkMode ? 'text-slate-300 group-hover:text-indigo-400' : 'text-slate-600 group-hover:text-indigo-600'} transition-colors`} />
                )}
            </button>
            {/* Professional Atmospheric Effects */}
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_20%_20%,_#4f46e50a_0%,_transparent_50%)]" />
            <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_80%_80%,_#0d94880a_0%,_transparent_50%)]" />

            <div className="relative z-10 w-full max-w-lg p-10">
                <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-600 to-teal-500 mb-8 shadow-2xl shadow-indigo-600/20 transform hover:scale-110 transition-transform duration-500 cursor-pointer border-4 border-white overflow-hidden">
                        <img src="/logo.png" alt="Campaign.AI" className="w-12 h-12 object-contain rounded-lg" />
                    </div>
                    <h1 className={`text-5xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} tracking-tighter uppercase mb-3 transition-colors`}>Campaign.AI</h1>
                    <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-400'} font-black uppercase tracking-[0.3em] text-[10px] transition-colors`}>AI Marketing Intelligence</p>
                </div>

                <div className={`glass-card p-12 backdrop-blur-3xl border ${isDarkMode ? 'border-slate-700 bg-slate-800/50' : 'border-white bg-white/50'} shadow-2xl shadow-slate-200/60 pb-16 transition-colors`}>
                    <form onSubmit={handleLogin} className="space-y-10">
                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Identity Authorization</label>
                            <div className="relative group">
                                <Mail className={`absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 ${isDarkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-300 group-focus-within:text-indigo-600'} transition-colors`} />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={`w-full ${isDarkMode ? 'bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:border-indigo-400' : 'bg-slate-50 border-2 border-slate-100 text-slate-900 placeholder-slate-300 focus:border-indigo-500/30'} rounded-2xl py-5 pl-14 pr-6 focus:outline-none transition-all font-bold tracking-tight text-base shadow-inner`}
                                    placeholder="commander@vision.ai"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Security Sequence</label>
                            <div className="relative group">
                                <Lock className={`absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 ${isDarkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-300 group-focus-within:text-indigo-600'} transition-colors`} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className={`w-full ${isDarkMode ? 'bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:border-indigo-400' : 'bg-slate-50 border-2 border-slate-100 text-slate-900 placeholder-slate-300 focus:border-indigo-500/30'} rounded-2xl py-5 pl-14 pr-14 focus:outline-none transition-all font-bold tracking-tight text-base shadow-inner`}
                                    placeholder="••••••••••••"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className={`absolute right-5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-400 hover:text-slate-300' : 'text-slate-300 hover:text-slate-600'} transition-colors`}
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="group relative w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-5 rounded-2xl shadow-2xl shadow-indigo-600/30 transition-all active:scale-[0.98] uppercase tracking-[0.2em] text-xs"
                        >
                            <span className="relative z-10 flex items-center justify-center gap-2">
                                Initialize Session <ArrowRight className="w-5 h-5" />
                            </span>
                            <div className="absolute inset-0 bg-gradient-to-r from-teal-500 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
                        </button>
                    </form>

                    <div className="mt-8 text-center">
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">
                            New Commander? <Link to="/signup" className="text-indigo-600 hover:text-indigo-700 transition-colors">Request Access</Link>
                        </p>
                    </div>
                </div>

                <div className="flex items-center justify-center gap-2 mt-10">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">
                        Global Operational Status: Secure
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
