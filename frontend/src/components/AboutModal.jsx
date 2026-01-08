import React from 'react';
import { createPortal } from 'react-dom';
import { X, Target, Brain, TrendingUp, Users, Zap, BarChart3 } from 'lucide-react';

const AboutModal = ({ isOpen, onClose }) => {
    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 rounded-t-2xl">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-teal-500 flex items-center justify-center shadow-lg">
                                <img src="/logo.png" alt="Campaign.AI" className="w-8 h-8 object-contain rounded-lg" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Campaign.AI</h2>
                                <p className="text-sm text-gray-500 dark:text-gray-400">AI-Driven Marketing Campaign Platform</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Main Description */}
                    <div className="text-center">
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                            Revolutionizing Marketing with AI Intelligence
                        </h3>
                        <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Campaign.AI empowers marketing teams and data analysts to make smarter, data-driven decisions. 
                            Instead of manual campaign management, our AI analyzes performance across multiple platforms 
                            and automatically optimizes targeting, budget allocation, and timing.
                        </p>
                    </div>

                    {/* Key Features */}
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                            <Target className="w-6 h-6 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Smart Targeting</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300">AI decides who to target based on behavior, demographics, and engagement patterns</p>
                            </div>
                        </div>
                        
                        <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                            <Brain className="w-6 h-6 text-teal-600 dark:text-teal-400 flex-shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Intelligent Content</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300">Determines what content to show to different audience segments</p>
                            </div>
                        </div>
                        
                        <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                            <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Optimal Timing</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300">AI analyzes when to show ads for maximum engagement and conversions</p>
                            </div>
                        </div>
                        
                        <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                            <BarChart3 className="w-6 h-6 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Budget Optimization</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300">Automatically allocates budget to best-performing platforms and campaigns</p>
                            </div>
                        </div>
                    </div>



                    {/* Target Users */}
                    <div>
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                            <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                            Who Benefits
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {['Marketing Teams', 'Marketing Managers', 'Data Analysts', 'Campaign Specialists', 'Digital Marketers', 'Others+'].map((role) => (
                                <span key={role} className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full text-sm font-medium">
                                    {role}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Bottom CTA */}
                    <div className="text-center pt-4 border-t border-gray-200 dark:border-gray-700">
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Transform your marketing strategy with AI-powered insights and automation
                        </p>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default AboutModal;