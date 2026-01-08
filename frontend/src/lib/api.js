// API utility for user-specific requests
export const apiCall = async (url, options = {}, user = null) => {
    const username = user?.username;
    
    // Add username to URL if user is provided
    if (username) {
        const separator = url.includes('?') ? '&' : '?';
        url += `${separator}username=${encodeURIComponent(username)}`;
    }
    
    const response = await fetch(url, {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        },
        ...options
    });
    
    return response;
};

// Campaign API calls
export const campaignAPI = {
    getAll: (user) => apiCall('http://localhost:8000/api/campaigns', {}, user),
    
    create: (campaignData, user) => apiCall('http://localhost:8000/api/campaigns', {
        method: 'POST',
        body: JSON.stringify({
            ...campaignData,
            username: user?.username
        })
    }),
    
    getMetrics: (campaignId, user) => 
        apiCall(`http://localhost:8000/api/campaigns/${campaignId}/metrics`, {}, user),
    
    getPlatformData: (platform, user) => 
        apiCall(`http://localhost:8000/api/platform-data/${platform}`, {}, user)
};