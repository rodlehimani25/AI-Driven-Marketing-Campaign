import React from 'react';
import { Plus, Rocket } from 'lucide-react';

const EmptyState = ({ 
    title = "No Campaigns Yet", 
    description = "Create your first campaign to start seeing data and insights.",
    showCreateButton = true,
    onCreateClick = null,
    icon: Icon = Rocket
}) => {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mb-6">
                <Icon className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">{title}</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md">{description}</p>
            {showCreateButton && (
                <button
                    onClick={onCreateClick}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    Create Your First Campaign
                </button>
            )}
        </div>
    );
};

export default EmptyState;