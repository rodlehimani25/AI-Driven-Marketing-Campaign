# --- SSL Patch for Dev/Constrained Environments ---
import requests
import urllib3
import os
import certifi
from requests.adapters import HTTPAdapter

# Disable SSL warnings
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# Set SSL Certificate paths for gRPC and Requests
os.environ['SSL_CERT_FILE'] = certifi.where()
os.environ['GRPC_DEFAULT_SSL_ROOTS_FILE_PATH'] = certifi.where()

# Patch requests to disable verify globally (fallback)
old_request = requests.Session.request
def new_request(self, method, url, *args, **kwargs):
    kwargs['verify'] = False
    return old_request(self, method, url, *args, **kwargs)
requests.Session.request = new_request
# --------------------------------------------------

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from datetime import datetime
import uuid

import json
from platforms import PlatformAPI
from database import db
from agents import (
    ConsistencyAgent,
    AuthAgent,
    CreativeOptimizationAgent,
    BudgetOptimizerAgent,
    AudienceAgent,
    ROIAgent,
    InsightsAgent
)

app = FastAPI(title="AI-Driven Marketing Campaign API")

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Initialize Required Agents for Routes ---
consistency_auditor = ConsistencyAgent()
auth_agent = AuthAgent()
creative_agent = CreativeOptimizationAgent()
budget_agent = BudgetOptimizerAgent()
audience_agent = AudienceAgent()
roi_analyst = ROIAgent()
insights_agent = InsightsAgent()


# --- Endpoint Models ---
class LoginRequest(BaseModel):
    email: str
    password: str

class SignupRequest(BaseModel):
    full_name: str
    username: str
    email: str
    password: str
    role: str

class GoogleSignupRequest(BaseModel):
    full_name: str
    username: str
    email: str
    role: str
    google_auth: bool = True
    picture: Optional[str] = None


# --- Data Models ---
class CampaignCreate(BaseModel):
    name: str
    budget: float
    objective: str # e.g., "Sales", "Leads", "Traffic"
    platforms: List[str]
    username: Optional[str] = "default_user"
    targetAudience: Optional[str] = None
    startDate: Optional[str] = None
    endDate: Optional[str] = None
    aiStrategyNotes: Optional[str] = None

# --- Endpoints ---

from services.campaign_service import campaign_service
from services.dashboard_service import dashboard_service

# --- Endpoints ---

@app.get("/")
def read_root():
    return {"message": "AI Marketing Platform API is running", "status": "Ready", "ai_status": "Online"}

@app.get("/api/campaigns")
def get_campaigns(username: str = None):
    return campaign_service.get_all_campaigns(username)

@app.post("/api/campaigns")
def create_campaign(campaign: CampaignCreate):
    try:
        return campaign_service.create_campaign(campaign.dict())
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/campaigns/{campaign_id}/metrics")
def get_campaign_metrics(campaign_id: str, username: str = None):
    # 1. Fetch real simulated data from files via PlatformAPI
    raw_data = PlatformAPI.get_all_platforms_data(campaign_id, username)
    
    # 2. Use Brand Auditor (Consistency Agent) to analyze alignment
    analysis = consistency_auditor.run(raw_data)
    
    # 3. Log metrics to SQLite for persistence
    for platform_metrics in raw_data:
        db.log_metrics(campaign_id, platform_metrics["platform"], platform_metrics["metrics"])
    
    return {
        "raw_metrics": raw_data,
        "ai_analysis": analysis
    }

from services.optimization_service import optimization_service

@app.get("/api/platform-data/{platform}")
def get_platform_data(platform: str, username: str = None):
    try:
        import json
        import os
        
        # Map platform names to file names
        platform_files = {
            "Facebook": "Facebook.json",
            "Instagram": "Instagram.json", 
            "Google Ads": "Google Ads.json",
            "Email": "Email.json",
            "Twitter": "Twitter.json",
            "Social Media": "Social Media.json"
        }
        
        filename = platform_files.get(platform)
        if not filename:
            raise HTTPException(status_code=404, detail=f"Platform {platform} not found")
        
        file_path = os.path.join("data", filename)
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail=f"Data file for {platform} not found")
        
        with open(file_path, 'r') as f:
            data = json.load(f)
        
        # Filter campaigns by username if provided
        if username:
            filtered_campaigns = {}
            for campaign_id, campaign_data in data.get("campaigns", {}).items():
                if campaign_data.get("username") == username:
                    filtered_campaigns[campaign_id] = campaign_data
            data["campaigns"] = filtered_campaigns
        
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/platforms/{platform}/stats")
def get_platform_stats(platform: str):
    """Get aggregated stats for a specific platform from all campaigns"""
    try:
        return PlatformAPI.get_platform_aggregate_stats(platform)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/campaigns/{campaign_id}/optimize")
def optimize_campaign(campaign_id: str, platform: Optional[str] = None):
    try:
        from typing import Optional
        from fastapi import Query
        # platform = request.query_params.get('platform') # In FastAPI we add it to signature
        return optimization_service.optimize_campaign(campaign_id, platform=platform)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/insights/detailed")
async def get_detailed_insights(campaign_id: Optional[str] = None):
    """Get detailed cost reduction and optimization insights"""
    try:
        # Fetch platform data
        if campaign_id and campaign_id != 'all':
            platforms_data = PlatformAPI.get_all_platforms_data(campaign_id)
        else:
            # Aggregate data from all campaigns
            campaigns = db.get_campaigns()
            all_data = []
            for c in campaigns:
                all_data.extend(PlatformAPI.get_all_platforms_data(c["id"]))
            platforms_data = all_data
        
        if not platforms_data:
            return {"error": "No campaign data available"}
        
        # Generate detailed insights
        cost_insights = insights_agent.generate_cost_reduction_insights(platforms_data)
        optimization_insights = insights_agent.generate_optimization_insights(platforms_data)
        
        return {
            "cost_reduction": cost_insights,
            "results_optimization": optimization_insights,
            "generated_at": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/insights")
async def get_active_insights(campaign_id: Optional[str] = None):
    """Get active AI insights for dashboard display"""
    try:
        # Fetch from DB for historical, but also generate fresh ones
        db_insights = db.get_insights(campaign_id)
        if not db_insights:
            # Generate fresh insights if none exist
            fresh_insights = dashboard_service.get_ai_insights(campaign_id)
            return fresh_insights
        
        # Format DB insights for frontend compatibility
        formatted_insights = []
        for insight in db_insights:
            formatted_insights.append({
                "decision_type": insight.get("decision_type"),
                "data": insight.get("data", {}),
                "timestamp": insight.get("timestamp")
            })
        
        return formatted_insights
    except Exception as e:
        # Fallback to fresh generation on any error
        return dashboard_service.get_ai_insights(campaign_id)


@app.get("/api/insights/test")
async def test_insights():
    """Test endpoint to verify AI insights functionality"""
    try:
        # Test with sample data
        sample_data = [{
            "platform": "Instagram",
            "metrics": {
                "cost": 5000,
                "roi": 2.5,
                "cpc": 2.5,
                "ctr": 3.2,
                "conversions": 125,
                "impressions": 50000,
                "clicks": 1600
            }
        }]
        
        # Test insights generation
        cost_insights = insights_agent.generate_cost_reduction_insights(sample_data)
        optimization_insights = insights_agent.generate_optimization_insights(sample_data)
        
        return {
            "status": "success",
            "cost_insights": cost_insights,
            "optimization_insights": optimization_insights,
            "message": "AI insights functionality is working"
        }
    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "fallback": "Using simulated insights"
        }

@app.post("/api/campaigns/{campaign_id}/status")
def update_campaign_status(campaign_id: str, status_update: Dict[str, str]):
    action = status_update.get("action") or status_update.get("status")
    if not action:
        raise HTTPException(status_code=400, detail="Action or status is required")
    
    result = campaign_service.update_status(campaign_id, action)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result

@app.put("/api/campaigns/{campaign_id}")
def update_campaign(campaign_id: str, updates: Dict[str, Any]):
    result = campaign_service.update_campaign(campaign_id, updates)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result

@app.delete("/api/campaigns/{campaign_id}")
def delete_campaign(campaign_id: str):
    if not campaign_service.delete_campaign(campaign_id):
        raise HTTPException(status_code=404, detail="Campaign not found")
    return {"message": "Campaign deleted successfully"}

@app.get("/api/dashboard/stats")
async def get_dashboard_stats(campaign_id: Optional[str] = None, username: str = None, days: int = 15):
    return dashboard_service.get_stats(campaign_id, username, days)

@app.get("/api/dashboard/trends")
async def get_dashboard_trends(campaign_id: Optional[str] = None, days: int = 15, username: str = None):
    return dashboard_service.get_performance_trends(campaign_id, days, username)

@app.get("/api/dashboard/revenue-trajectory")
async def get_dashboard_revenue_trajectory(campaign_id: Optional[str] = None, days: int = 15, username: str = None):
    return dashboard_service.get_revenue_trajectory(campaign_id, days, username)

@app.get("/api/analytics/detailed-stats")
def get_detailed_analytics_stats(username: str = None):
    """Get detailed analytics statistics"""
    try:
        import json
        import os
        
        platforms = ["Facebook", "Instagram", "Twitter", "Google Ads", "Email"]
        total_stats = {
            "total_campaigns": 0,
            "total_impressions": 0,
            "total_clicks": 0,
            "total_conversions": 0,
            "total_cost": 0,
            "total_revenue": 0,
            "avg_ctr": 0,
            "avg_conversion_rate": 0,
            "total_roi": 0,
            "platform_breakdown": {},
            "location_breakdown": {}
        }
        
        campaign_count = 0
        total_ctr = 0
        total_conversion_rate = 0
        
        for platform in platforms:
            file_path = os.path.join("data", f"{platform}.json")
            if os.path.exists(file_path):
                with open(file_path, 'r') as f:
                    data = json.load(f)
                
                platform_stats = {
                    "impressions": 0,
                    "clicks": 0,
                    "conversions": 0,
                    "cost": 0,
                    "campaigns": 0
                }
                
                for campaign_id, campaign in data.get("campaigns", {}).items():
                    # Filter by username if provided
                    if username and campaign.get("username") != username:
                        continue
                    
                    metrics = campaign.get("metrics", {})
                    location = campaign.get("location", "Unknown")
                    
                    # Platform stats
                    platform_stats["impressions"] += int(metrics.get("impressions", 0))
                    platform_stats["clicks"] += int(metrics.get("clicks", 0))
                    platform_stats["conversions"] += int(metrics.get("conversions", 0))
                    platform_stats["cost"] += float(metrics.get("cost", 0))
                    platform_stats["campaigns"] += 1
                    
                    # Total stats
                    total_stats["total_impressions"] += int(metrics.get("impressions", 0))
                    total_stats["total_clicks"] += int(metrics.get("clicks", 0))
                    total_stats["total_conversions"] += int(metrics.get("conversions", 0))
                    total_stats["total_cost"] += float(metrics.get("cost", 0))
                    
                    # CTR and conversion rate for averaging
                    total_ctr += float(metrics.get("ctr", 0))
                    total_conversion_rate += float(metrics.get("conversion_rate", 0))
                    campaign_count += 1
                    
                    # Location breakdown
                    if location not in total_stats["location_breakdown"]:
                        total_stats["location_breakdown"][location] = {
                            "impressions": 0,
                            "clicks": 0,
                            "conversions": 0,
                            "cost": 0
                        }
                    
                    total_stats["location_breakdown"][location]["impressions"] += int(metrics.get("impressions", 0))
                    total_stats["location_breakdown"][location]["clicks"] += int(metrics.get("clicks", 0))
                    total_stats["location_breakdown"][location]["conversions"] += int(metrics.get("conversions", 0))
                    total_stats["location_breakdown"][location]["cost"] += float(metrics.get("cost", 0))
                
                if platform_stats["campaigns"] > 0:
                    total_stats["platform_breakdown"][platform] = platform_stats
        
        # Calculate derived metrics
        total_stats["total_campaigns"] = campaign_count
        total_stats["total_revenue"] = total_stats["total_conversions"] * 50  # $50 per conversion
        
        if total_stats["total_cost"] > 0:
            total_stats["total_roi"] = round((total_stats["total_revenue"] - total_stats["total_cost"]) / total_stats["total_cost"] * 100, 2)
        
        if campaign_count > 0:
            total_stats["avg_ctr"] = round(total_ctr / campaign_count, 2)
            total_stats["avg_conversion_rate"] = round(total_conversion_rate / campaign_count, 2)
        
        return total_stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/performance-trends")
def get_analytics_performance_trends(username: str = None, days: int = 7):
    """Get performance trends using actual campaign data"""
    try:
        import json
        import os
        from datetime import datetime, timedelta
        
        platforms = ["Facebook", "Instagram", "Twitter", "Google Ads", "Email"]
        platform_aggregates = {}
        
        for platform in platforms:
            file_path = os.path.join("data", f"{platform}.json")
            if os.path.exists(file_path):
                with open(file_path, 'r') as f:
                    data = json.load(f)
                
                # Initialize platform aggregate
                if platform not in platform_aggregates:
                    platform_aggregates[platform] = {
                        "platform": platform,
                        "impressions": 0,
                        "clicks": 0,
                        "conversions": 0,
                        "cost": 0,
                        "campaign_count": 0,
                        "total_ctr": 0,
                        "total_conversion_rate": 0,
                        "total_roi": 0
                    }
                
                for campaign_id, campaign in data.get("campaigns", {}).items():
                    if username and campaign.get("username") != username:
                        continue
                    
                    metrics = campaign.get("metrics", {})
                    agg = platform_aggregates[platform]
                    
                    # Aggregate metrics
                    agg["impressions"] += int(metrics.get("impressions", 0))
                    agg["clicks"] += int(metrics.get("clicks", 0))
                    agg["conversions"] += int(metrics.get("conversions", 0))
                    agg["cost"] += float(metrics.get("cost", 0))
                    agg["total_ctr"] += float(metrics.get("ctr", 0))
                    agg["total_conversion_rate"] += float(metrics.get("conversion_rate", 0))
                    agg["total_roi"] += float(metrics.get("roi", 0))
                    agg["campaign_count"] += 1
        
        # Calculate averages and format final data
        platform_data = []
        for platform, agg in platform_aggregates.items():
            if agg["campaign_count"] > 0:
                platform_data.append({
                    "platform": platform,
                    "impressions": agg["impressions"],
                    "clicks": agg["clicks"],
                    "conversions": agg["conversions"],
                    "cost": round(agg["cost"], 2),
                    "ctr": round(agg["total_ctr"] / agg["campaign_count"], 2),
                    "conversion_rate": round(agg["total_conversion_rate"] / agg["campaign_count"], 2),
                    "roi": round(agg["total_roi"] / agg["campaign_count"], 2)
                })
        
        return platform_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/global-data")
def get_analytics_global_data(username: str = None):
    """Get aggregated campaign data by location for analytics map"""
    try:
        import json
        import os
        
        platforms = ["Facebook", "Instagram", "Twitter", "Google Ads", "Email"]
        location_data = {}
        
        for platform in platforms:
            file_path = os.path.join("data", f"{platform}.json")
            if os.path.exists(file_path):
                with open(file_path, 'r') as f:
                    data = json.load(f)
                
                for campaign_id, campaign in data.get("campaigns", {}).items():
                    # Filter by username if provided
                    if username and campaign.get("username") != username:
                        continue
                        
                    location = campaign.get("location", "Unknown")
                    metrics = campaign.get("metrics", {})
                    
                    if location not in location_data:
                        location_data[location] = {
                            "name": location,
                            "users": 0,
                            "conversions": 0,
                            "clicks": 0,
                            "impressions": 0,
                            "cost": 0,
                            "revenue": 0,
                            "roi": 0,
                            "campaigns": [],
                            "platforms": set()
                        }
                    
                    # Aggregate metrics
                    location_data[location]["users"] += int(metrics.get("clicks", 0))
                    location_data[location]["conversions"] += int(metrics.get("conversions", 0))
                    location_data[location]["clicks"] += int(metrics.get("clicks", 0))
                    location_data[location]["impressions"] += int(metrics.get("impressions", 0))
                    location_data[location]["cost"] += float(metrics.get("cost", 0))
                    
                    # Calculate revenue (conversions * average order value)
                    avg_order_value = 50  # Assume $50 per conversion
                    location_data[location]["revenue"] += int(metrics.get("conversions", 0)) * avg_order_value
                    
                    # Track platforms
                    location_data[location]["platforms"].add(platform)
                    
                    # Add campaign info
                    location_data[location]["campaigns"].append({
                        "name": campaign.get("name"),
                        "platform": platform,
                        "metrics": metrics
                    })
        
        # Calculate ROI and convert sets to lists
        for location in location_data.values():
            if location["cost"] > 0:
                location["roi"] = round((location["revenue"] - location["cost"]) / location["cost"] * 100, 2)
            location["platforms"] = list(location["platforms"])
        
        return list(location_data.values())
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/deep-analytics")
def get_deep_analytics(username: str = None):
    """Get comprehensive deep analytics data aggregated from all platforms"""
    try:
        import json
        import os
        
        platforms = ["Facebook", "Instagram", "Twitter", "Google Ads", "Email"]
        
        # Initialize aggregated data structure
        deep_analytics = {
            "performance": {
                "total_spend": 0,
                "total_impressions": 0,
                "total_clicks": 0,
                "total_conversions": 0,
                "avg_ctr": 0,
                "avg_cpc": 0,
                "avg_conversion_rate": 0,
                "total_roi": 0,
                "campaign_count": 0
            },
            "audience": {
                "demographics": {},
                "locations": {},
                "segments": {},
                "gender": {},
                "age_distribution": {}
            },
            "channels": [],
            "predictions": {
                "recommendations": [],
                "projected_improvements": {}
            }
        }
        
        platform_totals = {}
        total_ctr = 0
        total_cpc = 0
        total_conversion_rate = 0
        total_roi = 0
        campaign_count = 0
        
        # Process each platform
        for platform in platforms:
            file_path = os.path.join("data", f"{platform}.json")
            if os.path.exists(file_path):
                with open(file_path, 'r') as f:
                    data = json.load(f)
                
                platform_stats = {
                    "name": platform,
                    "spend": 0,
                    "impressions": 0,
                    "clicks": 0,
                    "conversions": 0,
                    "campaigns": 0,
                    "avg_ctr": 0,
                    "avg_cpc": 0,
                    "avg_roi": 0
                }
                
                platform_ctr_sum = 0
                platform_cpc_sum = 0
                platform_roi_sum = 0
                platform_conversion_rate_sum = 0
                platform_campaign_count = 0
                
                for campaign_id, campaign in data.get("campaigns", {}).items():
                    # Filter by username if provided
                    if username and campaign.get("username") != username:
                        continue
                    
                    metrics = campaign.get("metrics", {})
                    location = campaign.get("location", "Unknown")
                    
                    # Aggregate performance metrics
                    spend = float(metrics.get("cost", 0))
                    impressions = int(metrics.get("impressions", 0))
                    clicks = int(metrics.get("clicks", 0))
                    conversions = int(metrics.get("conversions", 0))
                    ctr = float(metrics.get("ctr", 0))
                    cpc = float(metrics.get("cpc", 0))
                    conversion_rate = float(metrics.get("conversion_rate", 0))
                    roi = float(metrics.get("roi", 0))
                    
                    # Platform totals
                    platform_stats["spend"] += spend
                    platform_stats["impressions"] += impressions
                    platform_stats["clicks"] += clicks
                    platform_stats["conversions"] += conversions
                    platform_stats["campaigns"] += 1
                    
                    # Sum for averages
                    platform_ctr_sum += ctr
                    platform_cpc_sum += cpc
                    platform_roi_sum += roi
                    platform_conversion_rate_sum += conversion_rate
                    platform_campaign_count += 1
                    
                    # Global totals
                    deep_analytics["performance"]["total_spend"] += spend
                    deep_analytics["performance"]["total_impressions"] += impressions
                    deep_analytics["performance"]["total_clicks"] += clicks
                    deep_analytics["performance"]["total_conversions"] += conversions
                    
                    total_ctr += ctr
                    total_cpc += cpc
                    total_conversion_rate += conversion_rate
                    total_roi += roi
                    campaign_count += 1
                    
                    # Audience data
                    if location not in deep_analytics["audience"]["locations"]:
                        deep_analytics["audience"]["locations"][location] = 0
                    deep_analytics["audience"]["locations"][location] += conversions
                    
                    # Audience insights
                    audience_insight = metrics.get("audience_insight", {})
                    primary_segment = audience_insight.get("primary_segment", "Unknown")
                    if primary_segment not in deep_analytics["audience"]["segments"]:
                        deep_analytics["audience"]["segments"][primary_segment] = 0
                    deep_analytics["audience"]["segments"][primary_segment] += conversions
                    
                    # Gender data aggregation
                    gender_data = audience_insight.get("gender", {})
                    for gender, percentage in gender_data.items():
                        if gender not in deep_analytics["audience"]["gender"]:
                            deep_analytics["audience"]["gender"][gender] = []
                        deep_analytics["audience"]["gender"][gender].append(percentage)
                    
                    # Age distribution aggregation
                    age_data = audience_insight.get("age_distribution", {})
                    for age_group, percentage in age_data.items():
                        if age_group not in deep_analytics["audience"]["age_distribution"]:
                            deep_analytics["audience"]["age_distribution"][age_group] = []
                        deep_analytics["audience"]["age_distribution"][age_group].append(percentage)
                
                # Calculate platform averages
                if platform_campaign_count > 0:
                    platform_stats["avg_ctr"] = round(platform_ctr_sum / platform_campaign_count, 2)
                    platform_stats["avg_cpc"] = round(platform_cpc_sum / platform_campaign_count, 2)
                    platform_stats["avg_roi"] = round(platform_roi_sum / platform_campaign_count, 2)
                    
                    deep_analytics["channels"].append(platform_stats)
        
        # Calculate global averages
        if campaign_count > 0:
            # Calculate CTR from aggregated data (total clicks / total impressions)
            deep_analytics["performance"]["avg_ctr"] = round((deep_analytics["performance"]["total_clicks"] / deep_analytics["performance"]["total_impressions"] * 100), 2) if deep_analytics["performance"]["total_impressions"] > 0 else 0
            
            # Calculate CPC from aggregated data (total cost / total clicks)
            deep_analytics["performance"]["avg_cpc"] = round((deep_analytics["performance"]["total_spend"] / deep_analytics["performance"]["total_clicks"]), 2) if deep_analytics["performance"]["total_clicks"] > 0 else 0
            
            # Calculate conversion rate from aggregated data (total conversions / total clicks)
            deep_analytics["performance"]["avg_conversion_rate"] = round((deep_analytics["performance"]["total_conversions"] / deep_analytics["performance"]["total_clicks"] * 100), 2) if deep_analytics["performance"]["total_clicks"] > 0 else 0
            
            deep_analytics["performance"]["total_roi"] = round(total_roi / campaign_count, 2)
            deep_analytics["performance"]["campaign_count"] = campaign_count
        
        # Calculate average gender and age distributions
        for gender, percentages in deep_analytics["audience"]["gender"].items():
            deep_analytics["audience"]["gender"][gender] = round(sum(percentages) / len(percentages), 1)
        
        for age_group, percentages in deep_analytics["audience"]["age_distribution"].items():
            deep_analytics["audience"]["age_distribution"][age_group] = round(sum(percentages) / len(percentages), 1)
        
        # Generate AI recommendations based on data
        recommendations = []
        if deep_analytics["channels"]:
            # Find best and worst performing channels
            best_channel = max(deep_analytics["channels"], key=lambda x: x["avg_roi"])
            worst_channel = min(deep_analytics["channels"], key=lambda x: x["avg_roi"])
            
            recommendations.extend([
                f"Increase {best_channel['name']} budget by 25% - highest ROI at {best_channel['avg_roi']}x",
                f"Optimize {worst_channel['name']} targeting - current ROI at {worst_channel['avg_roi']}x",
                "Implement cross-platform audience lookalikes for top segments",
                "A/B test creative variations on high-performing channels"
            ])
        
        deep_analytics["predictions"]["recommendations"] = recommendations
        deep_analytics["predictions"]["projected_improvements"] = {
            "conversion_increase": 23,
            "cpa_reduction": 15,
            "roas_improvement": 18,
            "engagement_boost": 28
        }
        
        return deep_analytics
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



@app.get("/api/auth/check-username/{username}")
def check_username_availability(username: str):
    try:
        exists = db.check_username_exists(username)
        return {"exists": exists, "available": not exists}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to check username availability")

@app.post("/api/auth/login")
def login(request: LoginRequest):
    try:
        user = db.validate_user_login(request.email, request.password)
        if user:
            # Remove password from response
            user_response = {
                "id": user["id"],
                "fullName": user["full_name"],
                "name": user["full_name"],
                "username": user["username"],
                "email": user["email"],
                "role": user["role"]
            }
            return {"message": "Login successful", "user": user_response}
        else:
            raise HTTPException(status_code=401, detail="Invalid email or password")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Login failed")

@app.post("/api/auth/signup")
def signup(request: SignupRequest):
    try:
        # Check if username already exists
        if db.check_username_exists(request.username):
            raise HTTPException(status_code=400, detail="Username already exists")
        
        # Check if email already exists
        if db.check_email_exists(request.email):
            raise HTTPException(status_code=400, detail="Email already exists")
        
        # Create user
        user_data = {
            "id": str(uuid.uuid4()),
            "full_name": request.full_name,
            "username": request.username,
            "email": request.email,
            "password": request.password,  # In production, hash this password
            "role": request.role
        }
        
        db.create_user(user_data)
        return {"message": "User created successfully", "user_id": user_data["id"]}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Signup error: {str(e)}")  # For debugging
        raise HTTPException(status_code=500, detail=f"Failed to create user: {str(e)}")

@app.post("/api/auth/google-signup")
def google_signup(request: GoogleSignupRequest):
    try:
        # Check if email already exists
        existing_user = db.get_user_by_email(request.email)
        if existing_user:
            # User exists, return their info for login
            user_response = {
                "id": existing_user["id"],
                "fullName": existing_user["full_name"],
                "name": existing_user["full_name"],
                "username": existing_user["username"],
                "email": existing_user["email"],
                "role": existing_user["role"],
                "picture": existing_user.get("picture"),
                "googleAuth": True
            }
            return {"message": "User logged in successfully", "user": user_response}
        
        # Create new user with Google OAuth
        user_data = {
            "id": str(uuid.uuid4()),
            "full_name": request.full_name,
            "username": request.username,
            "email": request.email,
            "password": "",  # No password for Google OAuth users
            "role": request.role,
            "google_auth": True,
            "picture": request.picture
        }
        
        db.create_user(user_data)
        return {"message": "Google user created successfully", "user_id": user_data["id"]}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Google signup error: {str(e)}")  # For debugging
        raise HTTPException(status_code=500, detail=f"Failed to create Google user: {str(e)}")

@app.get("/api/agents/audience/{platform}")
def get_audience_insight(platform: str):
    return audience_agent.run({"platform": platform})

@app.post("/api/agents/creative/optimize")
def optimize_creative(data: Dict[str, Any]):
    return creative_agent.run(data)

@app.post("/api/agents/budget/optimize")
def optimize_budget(data: Dict[str, Any]):
    return budget_agent.run(data)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
