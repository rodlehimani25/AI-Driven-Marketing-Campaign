import React, { createContext, useContext, useState } from 'react';
import { useAuth } from './AuthContext';

const FilterContext = createContext();

export const FilterProvider = ({ children }) => {
    const [selectedCampaign, setSelectedCampaign] = useState('all');
    const [timeRange, setTimeRange] = useState('15');
    const [campaigns, setCampaigns] = useState([{ id: 'all', name: 'All Campaigns', goal: 'System Wide' }]);
    const { user } = useAuth();

    React.useEffect(() => {
        const fetchCampaigns = async () => {
            try {
                const username = user?.username;
                const url = username ? `http://localhost:8000/api/campaigns?username=${encodeURIComponent(username)}` : 'http://localhost:8000/api/campaigns';
                const response = await fetch(url);
                if (response.ok) {
                    const data = await response.json();
                    setCampaigns([{ id: 'all', name: 'All Campaigns', goal: 'System Wide' }, ...data]);
                }
            } catch (error) {
                console.error("Error fetching campaigns:", error);
            }
        };
        if (user) {
            fetchCampaigns();
        }
    }, [user]);

    return (
        <FilterContext.Provider value={{
            selectedCampaign,
            setSelectedCampaign,
            timeRange,
            setTimeRange,
            campaigns,
            refreshCampaigns: async () => {
                const username = user?.username;
                const url = username ? `http://localhost:8000/api/campaigns?username=${encodeURIComponent(username)}` : 'http://localhost:8000/api/campaigns';
                const response = await fetch(url);
                const data = await response.json();
                setCampaigns([{ id: 'all', name: 'All Campaigns', goal: 'System Wide' }, ...data]);
            }
        }}>
            {children}
        </FilterContext.Provider>
    );
};

export const useFilter = () => {
    const context = useContext(FilterContext);
    if (!context) {
        throw new Error('useFilter must be used within a FilterProvider');
    }
    return context;
};
