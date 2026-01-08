import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const CampaignContext = createContext();

export const useCampaigns = () => {
    const context = useContext(CampaignContext);
    if (!context) {
        throw new Error('useCampaigns must be used within a CampaignProvider');
    }
    return context;
};

export const CampaignProvider = ({ children }) => {
    const [campaigns, setCampaigns] = useState([]);
    const [hasCampaigns, setHasCampaigns] = useState(false);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    const fetchCampaigns = async () => {
        if (!user) {
            setCampaigns([]);
            setHasCampaigns(false);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const username = user?.username;
            const url = username ? `/api/campaigns?username=${encodeURIComponent(username)}` : '/api/campaigns';
            const response = await axios.get(url);
            const userCampaigns = response.data || [];
            
            setCampaigns(userCampaigns);
            setHasCampaigns(userCampaigns.length > 0);
        } catch (error) {
            console.error('Error fetching campaigns:', error);
            setCampaigns([]);
            setHasCampaigns(false);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCampaigns();
    }, [user]);

    const value = {
        campaigns,
        hasCampaigns,
        loading,
        fetchCampaigns,
        setCampaigns
    };

    return (
        <CampaignContext.Provider value={value}>
            {children}
        </CampaignContext.Provider>
    );
};