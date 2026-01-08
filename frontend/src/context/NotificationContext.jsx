import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
};

export const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [previousPlatformRankings, setPreviousPlatformRankings] = useState([]);
    const [previousPlatformMetrics, setPreviousPlatformMetrics] = useState({});
    const [isMonitoring, setIsMonitoring] = useState(false);
    const [monitoringInterval, setMonitoringInterval] = useState(null);
    const [showNotificationPopup, setShowNotificationPopup] = useState(false);
    const [toastNotification, setToastNotification] = useState(null);
    const [globalNotificationRegistry] = useState(new Set());
    const [lastCampaignCount, setLastCampaignCount] = useState(0);
    const { user } = useAuth();

    const addNotification = (message, type = 'info', uniqueId = null) => {
        const notificationKey = uniqueId || `${type}-${message}`;
        
        if (globalNotificationRegistry.has(notificationKey)) {
            return;
        }
        
        globalNotificationRegistry.add(notificationKey);
        
        const newNotification = {
            id: Date.now(),
            message,
            timestamp: new Date().toLocaleTimeString(),
            type,
            read: false
        };
        
        setNotifications(prev => [newNotification, ...prev.slice(0, 4)]);
        setUnreadCount(prev => prev + 1);
        setToastNotification(newNotification);
        setTimeout(() => setToastNotification(null), 5000);
    };

    const clearNotifications = () => {
        setNotifications([]);
        setUnreadCount(0);
        globalNotificationRegistry.clear();
    };

    const markAsRead = () => {
        setUnreadCount(0);
        setNotifications(prev => prev.map(notif => ({ ...notif, read: true })));
    };

    const checkPlatformChanges = async () => {
        try {
            const username = user?.username;
            if (!username) return;
            
            const campaignsResponse = await axios.get(`/api/campaigns?username=${encodeURIComponent(username)}`);
            const currentCampaignCount = campaignsResponse.data?.length || 0;
            
            // Check if campaign count changed (created/deleted)
            const campaignCountChanged = lastCampaignCount !== 0 && currentCampaignCount !== lastCampaignCount;
            
            if (!campaignsResponse.data?.length) {
                setLastCampaignCount(0);
                return;
            }
            
            const platforms = ['Instagram', 'Facebook', 'Twitter', 'Google Ads', 'Email'];
            const allPlatformStats = [];
            const currentPlatformMetrics = {};
            
            for (const platform of platforms) {
                try {
                    const response = await axios.get(`/api/platform-data/${platform}?username=${encodeURIComponent(username)}`);
                    const campaigns = response.data?.campaigns || {};
                    if (Object.keys(campaigns).length === 0) continue;
                    
                    let totalScore = 0;
                    let totalClicks = 0;
                    let totalConversions = 0;
                    let totalImpressions = 0;
                    let totalROI = 0;
                    let campaignCount = 0;
                    
                    Object.values(campaigns).forEach(campaign => {
                        const metrics = campaign.metrics || {};
                        totalClicks += (metrics.clicks || 0);
                        totalConversions += (metrics.conversions || 0);
                        totalImpressions += (metrics.impressions || 0);
                        totalROI += (metrics.roi || 0);
                        campaignCount++;
                        totalScore += totalClicks + totalConversions + totalImpressions;
                    });
                    
                    const avgROI = campaignCount > 0 ? totalROI / campaignCount : 0;
                    
                    allPlatformStats.push({ platform, totalScore });
                    currentPlatformMetrics[platform] = {
                        clicks: totalClicks,
                        conversions: totalConversions,
                        impressions: totalImpressions,
                        avgROI: avgROI
                    };
                } catch (error) {
                    continue;
                }
            }
            
            if (allPlatformStats.length === 0) {
                setLastCampaignCount(currentCampaignCount);
                return;
            }
            
            const currentRankings = allPlatformStats.sort((a, b) => b.totalScore - a.totalScore);
            
            // Check for ranking changes (New Leader)
            if (previousPlatformRankings.length > 0) {
                const currentLeader = currentRankings[0];
                const previousLeader = previousPlatformRankings[0];
                
                const eventId = campaignCountChanged ? `event-${Date.now()}` : null;
                
                if (currentLeader?.platform !== previousLeader?.platform) {
                    const notificationId = `leader-${currentLeader.platform}-${previousLeader.platform}`;
                    addNotification(
                        `👑 ${currentLeader.platform} overtook ${previousLeader.platform} and is now #1`,
                        'new-leader',
                        notificationId
                    );
                }
                
                // Check for platform rise (ranking improvements)
                currentRankings.forEach((current, currentIndex) => {
                    const previousIndex = previousPlatformRankings.findIndex(p => p.platform === current.platform);
                    if (previousIndex > currentIndex && previousIndex - currentIndex >= 2) {
                        addNotification(
                            `🚀 ${current.platform} jumped ${previousIndex - currentIndex} positions in rankings!`,
                            'platform-rise',
                            `rise-${current.platform}-${previousIndex}-${currentIndex}`
                        );
                    }
                });
            }
            
            // Check for performance surge (metric increases)
            if (Object.keys(previousPlatformMetrics).length > 0) {
                Object.entries(currentPlatformMetrics).forEach(([platform, current]) => {
                    const previous = previousPlatformMetrics[platform];
                    if (previous) {
                        const clicksIncrease = ((current.clicks - previous.clicks) / Math.max(previous.clicks, 1)) * 100;
                        const conversionsIncrease = ((current.conversions - previous.conversions) / Math.max(previous.conversions, 1)) * 100;
                        const roiIncrease = ((current.avgROI - previous.avgROI) / Math.max(previous.avgROI, 0.1)) * 100;
                        
                        if (clicksIncrease > 25) {
                            addNotification(
                                `📈 ${platform} clicks surged by ${Math.round(clicksIncrease)}% - great performance!`,
                                'performance-surge',
                                `surge-${platform}-clicks`
                            );
                        } else if (conversionsIncrease > 20) {
                            addNotification(
                                `📈 ${platform} conversions surged by ${Math.round(conversionsIncrease)}% - great performance!`,
                                'performance-surge',
                                `surge-${platform}-conversions`
                            );
                        } else if (roiIncrease > 15) {
                            addNotification(
                                `📈 ${platform} ROI surged by ${Math.round(roiIncrease)}% - great performance!`,
                                'performance-surge',
                                `surge-${platform}-roi`
                            );
                        }
                    }
                });
            }
            
            setPreviousPlatformRankings(currentRankings);
            setPreviousPlatformMetrics(currentPlatformMetrics);
            setLastCampaignCount(currentCampaignCount);
        } catch (error) {
            console.error('Error checking platform changes:', error);
        }
    };

    const startMonitoring = () => {
        if (!isMonitoring && !monitoringInterval) {
            setIsMonitoring(true);
            const interval = setInterval(checkPlatformChanges, 20000);
            setMonitoringInterval(interval);
        }
    };

    const stopMonitoring = () => {
        if (monitoringInterval) {
            clearInterval(monitoringInterval);
            setMonitoringInterval(null);
            setIsMonitoring(false);
        }
    };

    const triggerPlatformCheck = () => {
        checkPlatformChanges();
    };

    const onCampaignEvent = () => {
        // Force immediate check when campaign is created/deleted
        setTimeout(() => checkPlatformChanges(), 1000);
    };

    const forceRankingChange = () => {
        const fakeRankings = [
            { platform: 'Instagram', totalScore: 2500 },
            { platform: 'Google Ads', totalScore: 2400 },
            { platform: 'Facebook', totalScore: 2300 }
        ];
        
        if (previousPlatformRankings.length > 0) {
            const previousLeader = previousPlatformRankings[0];
            if (previousLeader.platform !== 'Instagram') {
                addNotification(
                    `👑 Instagram overtook ${previousLeader.platform} and is now #1!`,
                    'new-leader',
                    `test-leader-Instagram`
                );
            }
        }
        setPreviousPlatformRankings(fakeRankings);
    };

    useEffect(() => {
        if (!user) {
            // Clear all notifications when user logs out
            clearNotifications();
            stopMonitoring();
            setPreviousPlatformRankings([]);
            setPreviousPlatformMetrics({});
            setLastCampaignCount(0);
            return;
        }
        
        const initializeNotifications = async () => {
            try {
                const username = user?.username;
                const response = await axios.get(`/api/campaigns?username=${encodeURIComponent(username)}`);
                const userCampaigns = response.data || [];
                
                if (userCampaigns.length === 0) {
                    addNotification('Create a campaign to get started', 'create-campaign', 'create-campaign');
                } else {
                    const platforms = ['Instagram', 'Facebook', 'Twitter', 'Google Ads', 'Email'];
                    const allPlatformStats = [];
                    
                    for (const platform of platforms) {
                        try {
                            const response = await axios.get(`/api/platform-data/${platform}?username=${encodeURIComponent(username)}`);
                            const campaigns = response.data?.campaigns || {};
                            if (Object.keys(campaigns).length === 0) continue;
                            
                            let totalScore = 0;
                            Object.values(campaigns).forEach(campaign => {
                                const metrics = campaign.metrics || {};
                                totalScore += (metrics.clicks || 0) + (metrics.conversions || 0) + (metrics.impressions || 0);
                            });
                            
                            allPlatformStats.push({ platform, totalScore });
                        } catch (error) {
                            continue;
                        }
                    }
                    
                    if (allPlatformStats.length > 0) {
                        const currentRankings = allPlatformStats.sort((a, b) => b.totalScore - a.totalScore);
                        const leader = currentRankings[0];
                        
                        if (leader) {
                            addNotification(
                                `👑 ${leader.platform} is currently leading and #1 platform`,
                                'initial-leader',
                                'initial-leader'
                            );
                        }
                        
                        setPreviousPlatformRankings(currentRankings);
                        setLastCampaignCount(userCampaigns.length);
                        setTimeout(startMonitoring, 1000);
                    }
                }
            } catch (error) {
                addNotification('Create a campaign to get started', 'create-campaign', 'create-campaign');
            }
        };
        
        const timer = setTimeout(initializeNotifications, 2000);
        
        return () => {
            clearTimeout(timer);
            stopMonitoring();
        };
    }, [user]);

    const value = {
        notifications,
        unreadCount,
        addNotification,
        clearNotifications,
        markAsRead,
        triggerPlatformCheck,
        onCampaignEvent,
        forceRankingChange,
        isMonitoring,
        showNotificationPopup,
        setShowNotificationPopup,
        toastNotification
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
};