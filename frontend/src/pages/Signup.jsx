import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Zap, Lock, Mail, User, ArrowRight, UserCheck, Briefcase, Sun, Moon, Eye, EyeOff, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Signup = () => {
    const [formData, setFormData] = useState({
        fullName: '',
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: ''
    });
    const [errors, setErrors] = useState({});
    const [usernameStatus, setUsernameStatus] = useState(''); // 'checking', 'available', 'taken'
    const [usernameCheckTimeout, setUsernameCheckTimeout] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const { signup } = useAuth();
    const { isDarkMode, toggleTheme } = useTheme();
    const navigate = useNavigate();

    // Load Google Identity Services
    useEffect(() => {
        // Mock Google setup - no actual Google integration needed
        console.log('Mock Google OAuth ready');
        
        // Cleanup timeout on unmount
        return () => {
            if (usernameCheckTimeout) {
                clearTimeout(usernameCheckTimeout);
            }
        };
    }, [usernameCheckTimeout]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
        
        // Real-time username validation with debouncing
        if (name === 'username') {
            setUsernameStatus('');
            
            // Clear existing timeout
            if (usernameCheckTimeout) {
                clearTimeout(usernameCheckTimeout);
            }
            
            // Set new timeout for debounced validation
            if (value.trim().length >= 3) {
                const timeout = setTimeout(() => {
                    checkUsernameAvailability(value.trim());
                }, 500); // 500ms delay
                setUsernameCheckTimeout(timeout);
            }
        }
    };

    const checkUsernameAvailability = async (username) => {
        if (!username.trim() || username.length < 3) {
            setUsernameStatus('');
            return;
        }
        
        setUsernameStatus('checking');
        try {
            const response = await fetch(`http://localhost:8000/api/auth/check-username/${username}`);
            const data = await response.json();
            
            if (response.ok) {
                if (data.exists) {
                    setUsernameStatus('taken');
                    setErrors(prev => ({ ...prev, username: 'Username already taken' }));
                } else {
                    setUsernameStatus('available');
                    setErrors(prev => ({ ...prev, username: '' }));
                }
            }
        } catch (error) {
            console.error('Username check error:', error);
            setUsernameStatus('');
        }
    };

    const validateForm = () => {
        const newErrors = {};
        
        if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required';
        if (!formData.username.trim()) newErrors.username = 'Username is required';
        if (!formData.email.trim()) newErrors.email = 'Email is required';
        if (!formData.password.trim()) newErrors.password = 'Password is required';
        if (!formData.confirmPassword.trim()) newErrors.confirmPassword = 'Please confirm password';
        if (!formData.role.trim()) newErrors.role = 'Please select your role';
        
        if (formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }
        
        if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = 'Please enter a valid email';
        }
        
        if (formData.password && formData.password.length < 6) {
            newErrors.password = 'Password must be at least 6 characters';
        }
        
        return newErrors;
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        const validationErrors = validateForm();
        
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }
        
        setIsLoading(true);
        setLoadingMessage('Validating information...');
        try {
            const response = await fetch('http://localhost:8000/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    full_name: formData.fullName,
                    username: formData.username,
                    email: formData.email,
                    password: formData.password,
                    role: formData.role
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                setLoadingMessage('Account created successfully!');
                setSuccessMessage('Welcome! Redirecting to dashboard...');
                setTimeout(() => {
                    signup({ 
                        name: formData.fullName, 
                        fullName: formData.fullName,
                        username: formData.username,
                        email: formData.email,
                        role: formData.role
                    });
                    navigate('/dashboard');
                }, 1500);
            } else {
                if (data.detail === 'Username already exists') {
                    setErrors({ username: 'Username already taken' });
                } else if (data.detail === 'Email already exists') {
                    setErrors({ email: 'Email already registered' });
                } else {
                    setErrors({ submit: data.detail || 'Registration failed' });
                }
            }
        } catch (error) {
            setErrors({ submit: 'Network error. Please try again.' });
        } finally {
            if (!successMessage) {
                setIsLoading(false);
                setLoadingMessage('');
            }
        }
    };

    const handleGoogleResponse = async (mockUser) => {
        setIsGoogleLoading(true);
        try {
            // Mock Google user data
            const googleUserData = {
                email: mockUser.email,
                fullName: mockUser.name,
                username: mockUser.email.split('@')[0],
                role: 'Marketing Manager',
                picture: mockUser.picture
            };

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            setSuccessMessage('Google account connected successfully! Redirecting...');
            setTimeout(() => {
                signup({
                    name: googleUserData.fullName,
                    fullName: googleUserData.fullName,
                    username: googleUserData.username,
                    email: googleUserData.email,
                    role: googleUserData.role,
                    picture: googleUserData.picture,
                    googleAuth: true
                });
                navigate('/dashboard');
            }, 1500);
        } catch (error) {
            console.error('Mock Google signup error:', error);
            setErrors({ submit: 'Google signup failed. Please try again.' });
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const handleLinkedInResponse = async (mockUser) => {
        setIsGoogleLoading(true);
        try {
            // Mock LinkedIn user data with specific username
            const linkedinUserData = {
                email: mockUser.email,
                fullName: mockUser.name,
                username: 'abhishek.linkedin',
                role: 'Marketing Manager',
                picture: mockUser.picture
            };

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            setSuccessMessage('LinkedIn account connected successfully! Redirecting...');
            setTimeout(() => {
                signup({
                    name: linkedinUserData.fullName,
                    fullName: linkedinUserData.fullName,
                    username: linkedinUserData.username,
                    email: linkedinUserData.email,
                    role: linkedinUserData.role,
                    picture: linkedinUserData.picture,
                    linkedinAuth: true
                });
                navigate('/dashboard');
            }, 1500);
        } catch (error) {
            console.error('Mock LinkedIn signup error:', error);
            setErrors({ submit: 'LinkedIn signup failed. Please try again.' });
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const handleMicrosoftResponse = async (mockUser) => {
        setIsGoogleLoading(true);
        try {
            // Mock Microsoft user data with specific username
            const microsoftUserData = {
                email: mockUser.email,
                fullName: mockUser.name,
                username: 'abhishek.microsoft',
                role: 'Marketing Manager',
                picture: mockUser.picture
            };

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            setSuccessMessage('Microsoft account connected successfully! Redirecting...');
            setTimeout(() => {
                signup({
                    name: microsoftUserData.fullName,
                    fullName: microsoftUserData.fullName,
                    username: microsoftUserData.username,
                    email: microsoftUserData.email,
                    role: microsoftUserData.role,
                    picture: microsoftUserData.picture,
                    microsoftAuth: true
                });
                navigate('/dashboard');
            }, 1500);
        } catch (error) {
            console.error('Mock Microsoft signup error:', error);
            setErrors({ submit: 'Microsoft signup failed. Please try again.' });
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const handleGitHubResponse = async (mockUser) => {
        setIsGoogleLoading(true);
        try {
            // Mock GitHub user data with specific username
            const githubUserData = {
                email: mockUser.email,
                fullName: mockUser.name,
                username: 'abhishek.github',
                role: 'Marketing Manager',
                picture: mockUser.picture
            };

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            setSuccessMessage('GitHub account connected successfully! Redirecting...');
            setTimeout(() => {
                signup({
                    name: githubUserData.fullName,
                    fullName: githubUserData.fullName,
                    username: githubUserData.username,
                    email: githubUserData.email,
                    role: githubUserData.role,
                    picture: githubUserData.picture,
                    githubAuth: true
                });
                navigate('/dashboard');
            }, 1500);
        } catch (error) {
            console.error('Mock GitHub signup error:', error);
            setErrors({ submit: 'GitHub signup failed. Please try again.' });
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const handleGoogleSignup = () => {
        // Demo user: Abhishek Tiwari
        const demoUser = {
            name: 'Abhishek Tiwari',
            email: 'abhishek.tiwari@gmail.com',
            picture: 'https://ui-avatars.com/api/?name=Abhishek+Tiwari&size=150&background=4f46e5&color=ffffff&bold=true'
        };
        
        handleGoogleResponse(demoUser);
    };

    const handleSocialLogin = (platform) => {
        const demoUser = {
            name: 'Abhishek Tiwari',
            email: platform === 'linkedin' ? 'abhishek.tiwari@linkedin.com' : 
                   platform === 'microsoft' ? 'abhishek.tiwari@outlook.com' : 
                   'abhishek.tiwari@github.com',
            picture: 'https://ui-avatars.com/api/?name=Abhishek+Tiwari&size=150&background=4f46e5&color=ffffff&bold=true'
        };
        
        if (platform === 'linkedin') {
            handleLinkedInResponse(demoUser);
        } else if (platform === 'microsoft') {
            handleMicrosoftResponse(demoUser);
        } else if (platform === 'github') {
            handleGitHubResponse(demoUser);
        } else {
            handleGoogleResponse(demoUser);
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

            <div className="relative z-10 w-full max-w-6xl mx-auto p-8">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-teal-500 mb-6 shadow-xl shadow-indigo-600/20 border-2 border-white overflow-hidden">
                        <img src="/logo.png" alt="Campaign.AI" className="w-10 h-10 object-contain rounded-lg" />
                    </div>
                    <h1 className={`text-3xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} tracking-tighter uppercase mb-2 transition-colors`}>Create Account</h1>
                    <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-400'} font-black uppercase tracking-[0.2em] text-[10px] transition-colors`}>Join the AI-powered marketing platform</p>
                </div>

                <div className={`glass-card backdrop-blur-3xl border ${isDarkMode ? 'border-slate-700 bg-slate-800/50' : 'border-white bg-white/50'} shadow-2xl shadow-slate-200/60 rounded-2xl overflow-hidden transition-colors`}>
                    <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[600px]">
                        {/* Left Side - Registration Form */}
                        <div className="p-8 lg:p-12">
                            <h2 className={`text-xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-tight mb-6 transition-colors`}>Fill Your Details</h2>
                            
                            <form onSubmit={handleSignup} className="space-y-4">
                                {/* Full Name */}
                                <div>
                                    <label className={`block text-[10px] font-black ${isDarkMode ? 'text-slate-300' : 'text-slate-400'} uppercase tracking-widest mb-2 transition-colors`}>Full Name</label>
                                    <div className="relative group">
                                        <User className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-300 group-focus-within:text-indigo-600'} transition-colors`} />
                                        <input
                                            type="text"
                                            name="fullName"
                                            value={formData.fullName}
                                            onChange={handleChange}
                                            className={`w-full ${isDarkMode ? 'bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:border-indigo-400' : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-300 focus:border-indigo-500/30'} ${errors.fullName ? 'border-red-300' : ''} border rounded-xl py-3 pl-11 pr-4 focus:outline-none transition-all font-bold tracking-tight text-sm shadow-inner`}
                                            placeholder="John Doe"
                                            required
                                        />
                                    </div>
                                    {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
                                </div>

                                {/* Username */}
                                <div>
                                    <label className={`block text-[10px] font-black ${isDarkMode ? 'text-slate-300' : 'text-slate-400'} uppercase tracking-widest mb-2 transition-colors`}>Username</label>
                                    <div className="relative group">
                                        <UserCheck className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-300 group-focus-within:text-indigo-600'} transition-colors`} />
                                        <input
                                            type="text"
                                            name="username"
                                            value={formData.username}
                                            onChange={handleChange}
                                            className={`w-full ${isDarkMode ? 'bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:border-indigo-400' : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-300 focus:border-indigo-500/30'} ${
                                                usernameStatus === 'taken' || errors.username ? 'border-red-300' : 
                                                usernameStatus === 'available' ? 'border-green-300' : ''
                                            } border rounded-xl py-3 pl-11 pr-4 focus:outline-none transition-all font-bold tracking-tight text-sm shadow-inner`}
                                            placeholder="commander_alpha"
                                            required
                                        />
                                        {/* Status indicator */}
                                        {usernameStatus === 'checking' && (
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600"></div>
                                            </div>
                                        )}
                                        {usernameStatus === 'available' && (
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                                <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                                                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            </div>
                                        )}
                                        {usernameStatus === 'taken' && (
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                                <div className="w-4 h-4 rounded-full bg-red-500 flex items-center justify-center">
                                                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    {/* Status messages */}
                                    {usernameStatus === 'available' && !errors.username && (
                                        <p className="text-green-600 text-xs mt-1 flex items-center gap-1">
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                            Username available
                                        </p>
                                    )}
                                    {(usernameStatus === 'taken' || errors.username) && (
                                        <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                            {errors.username || 'Username already taken'}
                                        </p>
                                    )}
                                </div>

                                {/* Role */}
                                <div>
                                    <label className={`block text-[10px] font-black ${isDarkMode ? 'text-slate-300' : 'text-slate-400'} uppercase tracking-widest mb-2 transition-colors`}>Role</label>
                                    <div className="relative group">
                                        <Briefcase className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-300 group-focus-within:text-indigo-600'} transition-colors z-10`} />
                                        <select
                                            name="role"
                                            value={formData.role}
                                            onChange={handleChange}
                                            className={`w-full ${isDarkMode ? 'bg-slate-700/50 border-slate-600 text-slate-200 focus:border-indigo-400' : 'bg-slate-50 border-slate-100 text-slate-700 focus:border-indigo-500/30'} ${errors.role ? 'border-red-300' : ''} border rounded-xl py-3 pl-11 pr-12 focus:outline-none transition-all font-bold tracking-tight text-sm shadow-inner appearance-none cursor-pointer`}
                                            required
                                        >
                                            <option value="" className={isDarkMode ? 'bg-slate-700 text-slate-400' : 'bg-white text-slate-500'}>Select your role</option>
                                            <option value="Marketing Manager" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Marketing Manager</option>
                                            <option value="Data Analyst" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Data Analyst</option>
                                            <option value="Campaign Manager" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Campaign Manager</option>
                                            <option value="Digital Marketing Specialist" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Digital Marketing Specialist</option>
                                            <option value="Marketing Director" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Marketing Director</option>
                                            <option value="Growth Manager" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Growth Manager</option>
                                            <option value="Performance Marketing Manager" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Performance Marketing Manager</option>
                                            <option value="Marketing Coordinator" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Marketing Coordinator</option>
                                            <option value="Business Analyst" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Business Analyst</option>
                                            <option value="Other" className={isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-700'}>Other</option>
                                        </select>
                                        <ChevronDown className={`absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'} pointer-events-none transition-colors`} />
                                    </div>
                                    {errors.role && <p className="text-red-500 text-xs mt-1">{errors.role}</p>}
                                </div>

                                {/* Email */}
                                <div>
                                    <label className={`block text-[10px] font-black ${isDarkMode ? 'text-slate-300' : 'text-slate-400'} uppercase tracking-widest mb-2 transition-colors`}>Email Address</label>
                                    <div className="relative group">
                                        <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-300 group-focus-within:text-indigo-600'} transition-colors`} />
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            className={`w-full ${isDarkMode ? 'bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:border-indigo-400' : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-300 focus:border-indigo-500/30'} ${errors.email ? 'border-red-300' : ''} border rounded-xl py-3 pl-11 pr-4 focus:outline-none transition-all font-bold tracking-tight text-sm shadow-inner`}
                                            placeholder="commander@vision.ai"
                                            required
                                        />
                                    </div>
                                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                                </div>

                                {/* Password */}
                                <div>
                                    <label className={`block text-[10px] font-black ${isDarkMode ? 'text-slate-300' : 'text-slate-400'} uppercase tracking-widest mb-2 transition-colors`}>Password</label>
                                    <div className="relative group">
                                        <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-300 group-focus-within:text-indigo-600'} transition-colors`} />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
                                            className={`w-full ${isDarkMode ? 'bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:border-indigo-400' : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-300 focus:border-indigo-500/30'} ${errors.password ? 'border-red-300' : ''} border rounded-xl py-3 pl-11 pr-12 focus:outline-none transition-all font-bold tracking-tight text-sm shadow-inner`}
                                            placeholder="••••••••••••"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className={`absolute right-4 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-400 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600'} transition-colors`}
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                    {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                                </div>

                                {/* Confirm Password */}
                                <div>
                                    <label className={`block text-[10px] font-black ${isDarkMode ? 'text-slate-300' : 'text-slate-400'} uppercase tracking-widest mb-2 transition-colors`}>Confirm Password</label>
                                    <div className="relative group">
                                        <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-300 group-focus-within:text-indigo-600'} transition-colors`} />
                                        <input
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            name="confirmPassword"
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            className={`w-full ${isDarkMode ? 'bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:border-indigo-400' : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-300 focus:border-indigo-500/30'} ${errors.confirmPassword ? 'border-red-300' : ''} border rounded-xl py-3 pl-11 pr-12 focus:outline-none transition-all font-bold tracking-tight text-sm shadow-inner`}
                                            placeholder="••••••••••••"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className={`absolute right-4 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-400 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600'} transition-colors`}
                                        >
                                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                    {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
                                </div>

                                {successMessage && (
                                    <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                                        <p className="text-green-600 text-sm font-medium">{successMessage}</p>
                                    </div>
                                )}

                                {errors.submit && (
                                    <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                                        <p className="text-red-600 text-sm font-medium">{errors.submit}</p>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="group relative w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-black py-4 rounded-xl shadow-xl shadow-indigo-600/20 transition-all active:scale-[0.98] uppercase tracking-widest text-xs"
                                >
                                    <span className="relative z-10 flex items-center justify-center gap-2">
                                        {loadingMessage || (isLoading ? 'Processing...' : 'Register')} <ArrowRight className="w-4 h-4" />
                                    </span>
                                </button>
                            </form>
                        </div>

                        {/* Right Side - Social Login */}
                        <div className={`p-8 lg:p-12 flex flex-col justify-center border-l ${isDarkMode ? 'border-slate-700' : 'border-slate-200/50'} transition-colors`}>
                            <h2 className={`text-xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-tight mb-6 transition-colors`}>Quick Sign Up</h2>
                            <p className={`${isDarkMode ? 'text-slate-300' : 'text-slate-600'} text-sm mb-8 transition-colors`}>Connect with your existing accounts for faster registration</p>
                            
                            <div className="space-y-4">
                                {/* Google */}
                                <button 
                                    onClick={handleGoogleSignup}
                                    disabled={isGoogleLoading}
                                    className="w-full flex items-center justify-center gap-3 bg-white/80 hover:bg-white border border-slate-200 hover:border-slate-300 rounded-xl py-3 px-4 transition-all shadow-sm hover:shadow-lg backdrop-blur-sm group disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                                    </svg>
                                    <span className="font-semibold text-gray-700 group-hover:text-gray-900 transition-colors">
                                        {isGoogleLoading ? 'Connecting...' : 'Continue with Google'}
                                    </span>
                                </button>

                                {/* LinkedIn */}
                                <button 
                                    onClick={() => handleSocialLogin('linkedin')}
                                    disabled={isGoogleLoading}
                                    className="w-full flex items-center justify-center gap-3 bg-[#0077B5]/90 hover:bg-[#0077B5] text-white rounded-xl py-3 px-4 transition-all shadow-sm hover:shadow-lg backdrop-blur-sm group disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                                    </svg>
                                    <span className="font-semibold group-hover:text-white/90 transition-colors">
                                        {isGoogleLoading ? 'Connecting...' : 'Continue with LinkedIn'}
                                    </span>
                                </button>

                                {/* Microsoft */}
                                <button 
                                    onClick={() => handleSocialLogin('microsoft')}
                                    disabled={isGoogleLoading}
                                    className="w-full flex items-center justify-center gap-3 bg-[#00A4EF]/90 hover:bg-[#00A4EF] text-white rounded-xl py-3 px-4 transition-all shadow-sm hover:shadow-lg backdrop-blur-sm group disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                                        <path d="M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zM24 11.4H12.6V0H24v11.4z"/>
                                    </svg>
                                    <span className="font-semibold group-hover:text-white/90 transition-colors">
                                        {isGoogleLoading ? 'Connecting...' : 'Continue with Microsoft'}
                                    </span>
                                </button>

                                {/* GitHub */}
                                <button 
                                    onClick={() => handleSocialLogin('github')}
                                    disabled={isGoogleLoading}
                                    className="w-full flex items-center justify-center gap-3 bg-[#24292e]/90 hover:bg-[#24292e] text-white rounded-xl py-3 px-4 transition-all shadow-sm hover:shadow-lg backdrop-blur-sm group disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                                    </svg>
                                    <span className="font-semibold group-hover:text-white/90 transition-colors">
                                        {isGoogleLoading ? 'Connecting...' : 'Continue with GitHub'}
                                    </span>
                                </button>
                            </div>

                            <div className="mt-8 pt-6 border-t border-slate-200/50">
                                <p className="text-slate-400 text-xs text-center">
                                    By signing up, you agree to our Terms of Service and Privacy Policy
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-6 text-center">
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">
                        Already have access? <Link to="/login" className="text-indigo-600 hover:text-indigo-700 transition-colors">Sign In</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Signup;
