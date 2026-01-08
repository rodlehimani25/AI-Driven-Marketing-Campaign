import React from 'react';
import { createPortal } from 'react-dom';
import { User, Mail, AtSign, LogOut, CheckCircle, Briefcase } from 'lucide-react';

const UserProfileDropdown = ({ user, isOpen, onClose, onLogout }) => {
    if (!isOpen) return null;

    // Generate username from email (part before @)
    const username = user?.email?.split('@')[0] || 'commander';

    return createPortal(
        <div className="fixed inset-0 z-[99999]" onClick={onClose}>
            <div 
                className="absolute top-20 right-6 w-80 bg-white dark:bg-gray-800/95 border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-xl backdrop-blur-sm"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700/60">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-xl bg-gradient-to-tr from-indigo-600 to-teal-500 border-2 border-white shadow-lg flex items-center justify-center text-white font-black text-xl">
                            {user?.name?.charAt(0).toUpperCase() || 'C'}
                        </div>
                        <div>
                            <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100 leading-tight">
                                {user?.fullName || user?.name || 'Commander'}
                            </h3>
                            <div className="flex items-center gap-2 mt-1">
                                <CheckCircle className="w-3 h-3 text-green-500" />
                                <p className="text-xs text-green-600 dark:text-green-400 font-semibold uppercase tracking-widest">
                                    {user?.googleAuth ? 'Google Authorized' : 'Authorized'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* User Details */}
                <div className="p-6 space-y-4 pb-8">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                        <Briefcase className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">Role</p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                {user?.role || 'Marketing Professional'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                        <AtSign className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">Username</p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                {user?.username || username}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                        <Mail className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">Email Address</p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                {user?.email || 'commander@vision.ai'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700/60">
                    <button
                        onClick={onLogout}
                        className="w-full flex items-center justify-center gap-2 p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-all duration-300 border border-transparent hover:border-rose-200 dark:hover:border-rose-700/50 font-medium text-xs"
                    >
                        <LogOut className="w-3 h-3" />
                        Sign Out
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default UserProfileDropdown;