import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import { Globe, Activity, Users, TrendingUp, Zap, DollarSign, MousePointer, Eye, Target } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { useFilter } from '../../context/FilterContext';
import { useCampaigns } from '../../context/CampaignContext';
import { useAuth } from '../../context/AuthContext';
import EmptyState from '../../components/EmptyState';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';

const Analytics = () => {
    const { selectedCampaign, timeRange } = useFilter();
    const { user } = useAuth();
    const { hasCampaigns } = useCampaigns();
    const [realTimeData, setRealTimeData] = useState([]);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [detailedStats, setDetailedStats] = useState(null);
    const [performanceTrends, setPerformanceTrends] = useState([]);
    const [stats, setStats] = useState({
        totalUsers: 0,
        activeRegions: 0,
        conversionRate: 0,
        engagement: 0
    });

    // Check for dark mode
    useEffect(() => {
        const checkDarkMode = () => {
            setIsDarkMode(document.documentElement.classList.contains('dark'));
        };
        
        checkDarkMode();
        
        // Watch for theme changes
        const observer = new MutationObserver(checkDarkMode);
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class']
        });
        
        return () => observer.disconnect();
    }, []);

    // Location coordinates mapping
    const locationCoords = {
        'North America': { lat: 39.8283, lng: -98.5795 },
        'Europe': { lat: 54.5260, lng: 15.2551 },
        'Asia Pacific': { lat: 34.0479, lng: 100.6197 },
        'Asia': { lat: 34.0479, lng: 100.6197 },
        'South America': { lat: -8.7832, lng: -55.4915 },
        'Africa': { lat: -8.7832, lng: 34.5085 },
        'India': { lat: 20.5937, lng: 78.9629 },
        'Australia': { lat: -25.2744, lng: 133.7751 },
        'Mumbai, Maharashtra, India': { lat: 19.0760, lng: 72.8777 },
        'Delhi, Delhi, India': { lat: 28.7041, lng: 77.1025 },
        'Bangalore, Karnataka, India': { lat: 12.9716, lng: 77.5946 }
    };

    const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

    // Fetch real campaign data from backend
    useEffect(() => {
        const fetchAnalyticsData = async () => {
            try {
                const username = user?.username;
                const params = username ? `?username=${encodeURIComponent(username)}` : '';
                
                // Fetch global data for map
                const globalResponse = await axios.get(`/api/analytics/global-data${params}`);
                const locationData = globalResponse.data;
                
                // Map locations to coordinates
                const regions = locationData.map(location => ({
                    ...location,
                    ...locationCoords[location.name]
                })).filter(region => region.lat && region.lng);
                
                setRealTimeData(regions);
                
                // Fetch detailed stats
                const statsResponse = await axios.get(`/api/analytics/detailed-stats${params}`);
                setDetailedStats(statsResponse.data);
                
                // Fetch performance trends
                const trendsResponse = await axios.get(`/api/analytics/performance-trends${params}`);
                setPerformanceTrends(trendsResponse.data);
                
                // Calculate basic stats
                const totalUsers = regions.reduce((sum, region) => sum + region.users, 0);
                const totalConversions = regions.reduce((sum, region) => sum + region.conversions, 0);
                
                setStats({
                    totalUsers,
                    activeRegions: regions.length,
                    conversionRate: totalUsers > 0 ? ((totalConversions / totalUsers) * 100).toFixed(2) : 0,
                    engagement: totalUsers > 0 ? Math.floor(Math.random() * 30) + 70 : 0
                });
                
            } catch (error) {
                console.error('Error fetching analytics data:', error);
            }
        };

        fetchAnalyticsData();
        const interval = setInterval(fetchAnalyticsData, 30000); // Update every 30 seconds
        
        return () => clearInterval(interval);
    }, [selectedCampaign, timeRange, user?.username]);

    const getMarkerSize = (clicks) => {
        if (clicks > 1000) return 25;
        if (clicks > 500) return 20;
        if (clicks > 200) return 15;
        return 10;
    };

    const getMarkerColor = (clicks, impressions, allRegions = []) => {
        const activityScore = (clicks / 100) + (impressions / 1000);
        
        if (allRegions.length > 0) {
            // Calculate dynamic thresholds based on data distribution
            const scores = allRegions.map(r => (r.clicks / 100) + (r.impressions / 1000));
            scores.sort((a, b) => a - b);
            
            const lowThreshold = scores[Math.floor(scores.length * 0.33)];
            const highThreshold = scores[Math.floor(scores.length * 0.67)];
            
            if (activityScore >= highThreshold) return '#10b981'; // green - high activity
            if (activityScore >= lowThreshold) return '#f59e0b'; // yellow - medium activity
            return '#ef4444'; // red - low activity
        }
        
        // Fallback to original logic if no regions data
        if (activityScore > 50) return '#10b981';
        if (activityScore > 20) return '#f59e0b';
        return '#ef4444';
    };

    const getActivityLevel = (clicks, impressions, allRegions = []) => {
        const activityScore = (clicks / 100) + (impressions / 1000);
        
        if (allRegions.length > 0) {
            // Calculate dynamic thresholds based on data distribution
            const scores = allRegions.map(r => (r.clicks / 100) + (r.impressions / 1000));
            scores.sort((a, b) => a - b);
            
            const lowThreshold = scores[Math.floor(scores.length * 0.33)];
            const highThreshold = scores[Math.floor(scores.length * 0.67)];
            
            if (activityScore >= highThreshold) return 'High Activity';
            if (activityScore >= lowThreshold) return 'Medium Activity';
            return 'Low Activity';
        }
        
        // Fallback to original logic if no regions data
        if (activityScore > 50) return 'High Activity';
        if (activityScore > 20) return 'Medium Activity';
        return 'Low Activity';
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {!hasCampaigns ? (
                <EmptyState 
                    title="No Analytics Data Available"
                    description="Create campaigns to start tracking global performance and user engagement across regions."
                    icon={Globe}
                />
            ) : (
                <>
                    {/* Header */}
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                        <div>
                            <h1 className="text-4xl font-black text-blue-900 dark:text-blue-100 mb-2 tracking-tight">Real-Time Global Analytics</h1>
                            <p className="text-slate-600 dark:text-slate-400 font-medium max-w-md">Live campaign performance across global markets</p>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl border border-blue-200 dark:border-blue-800">
                            <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-pulse" />
                            <span className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider">Live Data</span>
                        </div>
                    </div>

            {/* Enhanced Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="glass-card p-6 border border-blue-200 dark:border-blue-700">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Total Impressions</p>
                            <h3 className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                                {detailedStats?.total_impressions?.toLocaleString() || '0'}
                            </h3>
                        </div>
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                            <Eye className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-6 border border-blue-200 dark:border-blue-700">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Total Clicks</p>
                            <h3 className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                                {detailedStats?.total_clicks?.toLocaleString() || '0'}
                            </h3>
                        </div>
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                            <MousePointer className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-6 border border-blue-200 dark:border-blue-700">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Conversions</p>
                            <h3 className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                                {detailedStats?.total_conversions?.toLocaleString() || '0'}
                            </h3>
                        </div>
                        <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                            <Target className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-6 border border-blue-200 dark:border-blue-700">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Active Regions</p>
                            <h3 className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                                {stats.activeRegions}
                            </h3>
                        </div>
                        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                            <Globe className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Performance Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Performance Trends */}
                <div className="glass-card p-6 border border-blue-200 dark:border-blue-700">
                    <h3 className="text-xl font-bold text-blue-900 dark:text-blue-100 mb-6">Performance Trends</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={performanceTrends}>
                                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                                <XAxis 
                                    dataKey="platform" 
                                    tick={{ fontSize: 12 }}
                                />
                                <YAxis tick={{ fontSize: 12 }} />
                                <Line type="monotone" dataKey="impressions" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} name="Impressions" />
                                <Line type="monotone" dataKey="clicks" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} name="Clicks" />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="flex items-center justify-end gap-4 mt-2 text-xs">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-0.5 bg-blue-500"></div>
                            <span className="text-slate-600 dark:text-slate-400">Impressions</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-0.5 bg-emerald-500"></div>
                            <span className="text-slate-600 dark:text-slate-400">Clicks</span>
                        </div>
                    </div>
                </div>

                {/* Platform Breakdown */}
                <div className="glass-card p-6 border border-blue-200 dark:border-blue-700">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xl font-bold text-blue-900 dark:text-blue-100">Platform Performance</h3>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <Eye className="w-3 h-3" />
                            <span>Based on Conversions</span>
                        </div>
                    </div>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={detailedStats?.platform_breakdown ? Object.entries(detailedStats.platform_breakdown).map(([platform, data]) => ({
                                        name: platform,
                                        value: data.conversions
                                    })) : []}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                >
                                    {detailedStats?.platform_breakdown && Object.keys(detailedStats.platform_breakdown).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* World Map */}
            <div className="glass-card p-6 border border-blue-200 dark:border-blue-700">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-blue-900 dark:text-blue-100">Global Campaign Activity</h3>
                    <div className="flex items-center gap-4 text-xs">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500"></div>
                            <span className="text-slate-600 dark:text-slate-400">Low Activity</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                            <span className="text-slate-600 dark:text-slate-400">Medium Activity</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                            <span className="text-slate-600 dark:text-slate-400">High Activity</span>
                        </div>
                    </div>
                </div>
                
                <div className="h-[500px] rounded-xl overflow-hidden border border-blue-200 dark:border-blue-700 relative z-10">
                    <MapContainer
                        center={[20, 0]}
                        zoom={2}
                        minZoom={1}
                        maxZoom={10}
                        maxBounds={[[-90, -180], [90, 180]]}
                        maxBoundsViscosity={1.0}
                        style={{ height: '100%', width: '100%', zIndex: 1 }}
                        zoomControl={true}
                        scrollWheelZoom={true}
                    >
                        <TileLayer
                            url={isDarkMode 
                                ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            }
                            attribution={isDarkMode 
                                ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                                : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            }
                        />
                        {realTimeData.map((region, index) => (
                            <CircleMarker
                                key={index}
                                center={[region.lat, region.lng]}
                                radius={getMarkerSize(region.clicks)}
                                fillColor={getMarkerColor(region.clicks, region.impressions, realTimeData)}
                                color="white"
                                weight={2}
                                opacity={0.8}
                                fillOpacity={0.6}
                            >
                                <Popup>
                                    <div className="p-2 min-w-[140px]">
                                        <h4 className="font-semibold text-slate-900 text-sm mb-2">{region.name}</h4>
                                        <div className="space-y-1 text-xs">
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Clicks:</span>
                                                <span className="font-medium">{region.clicks.toLocaleString()}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Conversions:</span>
                                                <span className="font-medium">{region.conversions.toLocaleString()}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Revenue:</span>
                                                <span className="font-medium">₹{region.revenue?.toLocaleString() || '0'}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Activity:</span>
                                                <span className="font-medium text-xs">{getActivityLevel(region.clicks, region.impressions, realTimeData)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </Popup>
                                <Tooltip>
                                    <div className="text-center">
                                        <div className="font-bold">{region.name}</div>
                                        <div className="text-sm">{region.clicks.toLocaleString()} clicks</div>
                                        <div className="text-xs">{region.conversions.toLocaleString()} conversions</div>
                                    </div>
                                </Tooltip>
                            </CircleMarker>
                        ))}
                    </MapContainer>
                </div>
            </div>
                </>
            )}
        </div>
    );
};

export default Analytics;
