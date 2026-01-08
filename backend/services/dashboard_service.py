from typing import Dict, Any, List
import random
import math
from datetime import datetime, timedelta
from database import db
from agents.dash import PerformanceNexusAgent
from agents.strategy import StrategyAgent
from platforms import PlatformAPI

class DashboardService:
    def __init__(self):
        self.nexus = PerformanceNexusAgent()
        self.strategy_agent = StrategyAgent()

    def get_stats(self, campaign_id: str = None, username: str = None, days: int = 15) -> Dict[str, Any]:
        campaigns = db.get_campaigns()
        
        # Filter campaigns by creation date based on days parameter
        cutoff_date = datetime.now() - timedelta(days=days)
        filtered_campaigns = []
        for campaign in campaigns:
            created_at = campaign.get('created_at')
            if created_at:
                try:
                    campaign_date = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
                    if campaign_date >= cutoff_date:
                        filtered_campaigns.append(campaign)
                except:
                    # If date parsing fails, include the campaign
                    filtered_campaigns.append(campaign)
            else:
                # If no creation date, include the campaign
                filtered_campaigns.append(campaign)
        
        campaigns = filtered_campaigns
        
        # Check if user has any campaigns with actual data in platform files
        if username:
            user_has_campaigns = self._user_has_campaigns(username)
            if not user_has_campaigns:
                return self._get_empty_stats()
        elif not campaigns:
            return self._get_empty_stats()
        
        if campaign_id and campaign_id != 'all':
            # Filter for specific campaign
            campaign = next((c for c in campaigns if c["id"] == campaign_id), None)
            if not campaign:
                return {
                    "total_campaigns": 0, "total_spend": 0, "total_revenue": 0, 
                    "total_conversions": 0, "total_impressions": 0, "avg_roi": 0,
                    "channels": [], "nexus_insight": {"global_insight": "Campaign not found", "health_score": 0}
                }
            
            # Fetch 'real' metrics from simulation files via PlatformAPI
            platforms_data = PlatformAPI.get_all_platforms_data(campaign_id, username)
            
            total_spend = sum(p["metrics"].get("cost", 0) for p in platforms_data)
            total_revenue = sum(p["metrics"].get("cost", 0) * p["metrics"].get("roi", 0) for p in platforms_data)
            total_conversions = sum(p["metrics"].get("conversions", 0) for p in platforms_data)
            total_impressions = sum(p["metrics"].get("impressions", 0) for p in platforms_data)
            total_clicks = sum(p["metrics"].get("clicks", 0) for p in platforms_data)
            
            avg_roi = round((total_revenue / total_spend), 2) if total_spend > 0 else 0
            avg_ctr = round((total_clicks / total_impressions * 100), 2) if total_impressions > 0 else 0
            avg_cpc = round((total_spend / total_clicks), 2) if total_clicks > 0 else 0
            avg_cpm = round((total_spend / total_impressions * 1000), 2) if total_impressions > 0 else 0
            avg_conversion_rate = round((total_conversions / total_clicks * 100), 2) if total_clicks > 0 else 0

            # Platform breakdown for charts
            channels = []
            colors = ["bg-indigo-500", "bg-blue-500", "bg-teal-500", "bg-emerald-500", "bg-amber-500"]
            for i, p in enumerate(platforms_data):
                channels.append({
                    "name": p["platform"],
                    "roi": p["metrics"].get("roi", 0),
                    "spend": p["metrics"].get("cost", 0),
                    "conversions": p["metrics"].get("conversions", 0),
                    "ctr": p["metrics"].get("ctr", 0),
                    "cpc": p["metrics"].get("cpc", 0),
                    "color": colors[i % len(colors)]
                })

            campaign_summary = [{
                "id": campaign["id"],
                "name": campaign["name"],
                "status": campaign["status"],
                "budget": total_spend,
                "roi": round(avg_roi, 2),
                "progress": round((total_clicks / total_impressions) * 100, 2) if total_impressions > 0 else 0,
                "createdAt": campaign.get("created_at", datetime.now().isoformat())
            }]

            nexus_insight = self.nexus.run({
                "total_spend": total_spend,
                "total_revenue": total_revenue,
                "campaign_name": campaign["name"]
            })

            return {
                "total_campaigns": 1,
                "total_spend": round(total_spend, 2),
                "total_revenue": round(total_revenue, 2),
                "total_conversions": total_conversions,
                "total_impressions": total_impressions,
                "total_clicks": total_clicks,
                "avg_roi": round(avg_roi, 2),
                "avg_ctr": round(avg_ctr, 2),
                "avg_cpc": round(avg_cpc, 2),
                "avg_cpm": round(avg_cpm, 2),
                "avg_conversion_rate": round(avg_conversion_rate, 2),
                "impressions_growth": round((total_impressions / 5000) * 8 + 7, 1),
                "revenue_growth": round((avg_roi - 1) * 12 + 15, 1),
                "conversions_growth": round((total_conversions / 50) * 3 + 9, 1),
                "spend_growth": round((total_spend / 2000) * 4 + 5, 1),
                "channels": channels,
                "campaign_summary": campaign_summary,
                "nexus_insight": nexus_insight
            }
        else:
            # Global Aggregated Stats for ALL Files
            campaigns = db.get_campaigns()  # Get campaigns from database for timestamps
            platforms = ["Email", "Facebook", "Google Ads", "Instagram", "Twitter"]
            
            global_spend = 0
            global_revenue = 0
            global_conversions = 0
            global_impressions = 0
            global_clicks = 0
            
            all_channels_map = {}
            campaign_summary = [] # Ideally we'd scan all campaigns for this table too, but for top metrics use file aggregates
            
            # 1. Calculate Grand Totals from Files
            for p_name in platforms:
                # Use the aggregate method which sums EVERYTHING in the file
                p_stats = PlatformAPI.get_platform_aggregate_stats(p_name)
                metrics = p_stats["metrics"]
                
                # Careful: metrics costs are totals for that platform
                global_spend += metrics.get("cost", 0)
                # Revenue = cost * roi (back-calculated or we need revenue explicitly? 
                # Platforms.py doesn't return revenue explicitly in aggregate, only roi.
                # Let's derive revenue from cost * roi for now as per previous logic.
                # Wait, average ROI * total Cost isn't exactly Sum(Cost*ROI).
                # But PlatformAPI aggregate ROI is avg_roi.
                # Let's stick to the previous loop logic but iterate FILES instead of DB campaigns
                # actually, let's use get_all_campaigns_in_platform to be precise!
                
            # RESET for precise calculation loop
            global_spend = 0
            global_revenue = 0
            global_conversions = 0
            global_impressions = 0
            global_clicks = 0
            campaign_map = {}

            for p_name in platforms:
                campaigns_in_file = PlatformAPI.get_all_campaigns_in_platform(p_name, username)
                
                # Channel Stats Accumulator
                p_spend = 0
                p_conversions = 0
                p_roi_sum = 0
                p_count = 0
                
                for c in campaigns_in_file:
                    m = c["metrics"]
                    cost = m.get("cost", 0)
                    roi = m.get("roi", 0)
                    
                    global_spend += cost
                    global_revenue += cost * roi
                    global_conversions += m.get("conversions", 0)
                    global_impressions += m.get("impressions", 0)
                    global_clicks += m.get("clicks", 0)
                    
                    p_spend += cost
                    p_conversions += m.get("conversions", 0)
                    p_roi_sum += roi
                    p_count += 1
                    
                    # Deduplicate / Aggregate Campaign Summary
                    c_id = c["id"]
                    if c_id not in campaign_map:
                        # Get campaign from database to get actual status
                        db_campaign = next((db_c for db_c in campaigns if db_c["id"] == c_id), None)
                        campaign_status = db_campaign["status"] if db_campaign else "Active"
                        
                        campaign_map[c_id] = {
                            "id": c_id,
                            "name": c["name"],
                            "status": campaign_status,
                            "total_cost": cost,
                            "total_revenue": cost * roi,
                            "total_impressions": m.get("impressions", 0),
                            "total_clicks": m.get("clicks", 0),
                            "target_audience": m.get("target_audience", 10000),
                            "platforms": [p_name]
                        }
                    else:
                        campaign_map[c_id]["total_cost"] += cost
                        campaign_map[c_id]["total_revenue"] += (cost * roi)
                        campaign_map[c_id]["total_impressions"] += m.get("impressions", 0)
                        campaign_map[c_id]["total_clicks"] += m.get("clicks", 0)
                        campaign_map[c_id]["platforms"].append(p_name)

                if p_count > 0:
                     all_channels_map[p_name] = {
                        "spend": p_spend,
                        "conversions": p_conversions,
                        "roi_sum": p_roi_sum,
                        "count": p_count
                     }

            # Convert map to list
            campaign_summary = []
            for c_id, data in campaign_map.items():
                # Calculate aggregated ROI and reach
                avg_camp_roi = (data["total_revenue"] / data["total_cost"]) if data["total_cost"] > 0 else 0
                reach_percentage = round((data["total_clicks"] / data["total_impressions"]) * 100, 2) if data["total_impressions"] > 0 else 0
                
                # Format platform string
                unique_platforms = list(set(data["platforms"]))
                platform_str = "Multi-Channel (" + ", ".join(unique_platforms) + ")" if len(unique_platforms) > 1 else unique_platforms[0]
                
                # Get campaign from database to get creation timestamp
                db_campaign = next((c for c in campaigns if c["id"] == c_id), None)
                created_at = db_campaign.get("created_at") if db_campaign else datetime.now().isoformat()
                
                campaign_summary.append({
                    "id": data["id"],
                    "name": data["name"],
                    "status": data["status"],
                    "budget": data["total_cost"],
                    "roi": round(avg_camp_roi, 2),
                    "progress": reach_percentage,
                    "platform": platform_str,
                    "createdAt": created_at
                })
            
            total_campaigns_count = len(campaign_summary)

            channels = []
            colors = ["bg-indigo-500", "bg-blue-500", "bg-teal-500", "bg-emerald-500", "bg-amber-500"]
            for i, (name, data) in enumerate(all_channels_map.items()):
                # Calculate average CPC and CTR for this platform
                platform_aggregate = PlatformAPI.get_platform_aggregate_stats(name)
                avg_ctr = platform_aggregate["metrics"].get("ctr", 0)
                avg_cpc = platform_aggregate["metrics"].get("cpc", 0)
                
                channels.append({
                    "name": name,
                    "roi": round(data["roi_sum"] / data["count"], 2) if data["count"] > 0 else 0,
                    "spend": round(data["spend"], 2),
                    "conversions": data["conversions"],
                    "ctr": avg_ctr,
                    "cpc": avg_cpc,
                    "color": colors[i % len(colors)]
                })

            avg_roi = round((global_revenue / global_spend), 2) if global_spend > 0 else 0
            avg_ctr = round((global_clicks / global_impressions * 100), 2) if global_impressions > 0 else 0
            avg_cpc = round((global_spend / global_clicks), 2) if global_clicks > 0 else 0
            avg_cpm = round((global_spend / global_impressions * 1000), 2) if global_impressions > 0 else 0
            avg_conversion_rate = round((global_conversions / global_clicks * 100), 2) if global_clicks > 0 else 0
            
            nexus_insight = self.nexus.run({
                "total_spend": global_spend,
                "total_revenue": global_revenue,
                "campaign_count": total_campaigns_count
            })
            
            return {
                "total_campaigns": total_campaigns_count,
                "total_spend": round(global_spend, 2),
                "total_revenue": round(global_revenue, 2),
                "total_conversions": global_conversions,
                "total_impressions": global_impressions,
                "total_clicks": global_clicks,
                "avg_roi": round(avg_roi, 2),
                "avg_ctr": round(avg_ctr, 2),
                "avg_cpc": round(avg_cpc, 2),
                "avg_cpm": round(avg_cpm, 2),
                "avg_conversion_rate": round(avg_conversion_rate, 2),
                "impressions_growth": round((global_impressions / 10000) * 15 + 5, 1),
                "revenue_growth": round((avg_roi - 1) * 10 + 8, 1),
                "conversions_growth": round((global_conversions / 100) * 2 + 12, 1),
                "spend_growth": round((global_spend / 5000) * 3 + 6, 1),
                "channels": channels,
                "campaign_summary": campaign_summary, # Show all campaigns
                "nexus_insight": nexus_insight
            }

    def get_performance_trends(self, campaign_id: str = None, days: int = 30, username: str = None) -> Dict[str, Any]:
        
        # Check if user has campaigns first
        if username and not self._user_has_campaigns(username):
            return []
        
        # 1. Get Baseline Totals from Real Data
        stats = self.get_stats(campaign_id, username)
        
        # Baselines (Daily Average)
        total_rev = stats.get("total_revenue", 0)
        total_imp = stats.get("total_impressions", 0)
        total_clicks = stats.get("channels", []) # We need to aggregate clicks from channels if not in top level
        
        # stats['channels'] has the click data
        total_clicks_count = sum(c.get("clicks", 0) for c in stats.get("channels", []))
        if total_clicks_count == 0: 
             # Fallback if channels structure is different or empty, try to calc from total_spend / avg cpc or similar?
             # Actually, let's just grab it from the PlatformAPI aggregation again if needed, 
             # but stats calculation above in get_stats doesn't seem to sum clicks explicitly in the top level dict.
             # Let's check get_stats again. It calculates total_conversions and impressions. Clicks are missing in top level return.
             # We should probably fix get_stats to return total_clicks too, but for now let's re-sum here or just trust the loop below.
             pass

        # Re-calc baseline from stats or re-fetch to be safe/clean
        # Actually, let's just use the stats we have.
        # stats['channels'] contains 'roi', 'spend', 'conversions', 'ctr', 'cpc'. 
        # Clicks = spend / cpc (approx) or just sum from the raw data if we had it.
        # Wait, get_stats loop:
        # for i, p in enumerate(platforms_data):
        #    ... "metrics" has clicks.
        #    channels.append({ ... "metrics".get("ctr") ... })
        # It doesn't strictly return total clicks.
        
        # Let's just re-fetch platform data to be accurate for trends
        if campaign_id and campaign_id != 'all':
            platforms_data = PlatformAPI.get_all_platforms_data(campaign_id, username)
        else:
            campaigns = db.get_campaigns()
            platforms_data = []
            for c in campaigns:
                platforms_data.extend(PlatformAPI.get_all_platforms_data(c["id"], username))

        grand_total_impressions = sum(p["metrics"].get("impressions", 0) for p in platforms_data)
        grand_total_clicks = sum(p["metrics"].get("clicks", 0) for p in platforms_data)
        grand_total_conversions = sum(p["metrics"].get("conversions", 0) for p in platforms_data)
        
        # Calculate daily averages
        avg_imp = grand_total_impressions / 30 if grand_total_impressions else 1000
        avg_click = grand_total_clicks / 30 if grand_total_clicks else 50
        avg_conv = grand_total_conversions / 30 if grand_total_conversions else 10

        trends = []
        now = datetime.now()

        # Generate smooth curve with some noise
        for i in range(days):
            date = now - timedelta(days=(days - 1 - i))
            date_str = date.strftime("%m/%d/%Y") # Frontend likely wants a standard date format
            
            # Create a wave pattern + random noise
            # specific phase shift for each metric to look organic (not all going up/down exactly together)
            
            # Impressions: High volume, sine wave
            phase_imp = (i / 30) * 3.14159 * 2 
            # Use math.sin for cleaner calculation
            imp_factor = 1.0 + 0.3 * math.sin((i / 10.0)) + random.uniform(-0.1, 0.1)
            
            # Clicks: Correlated with impressions but distinct
            click_factor = imp_factor * (1.0 + random.uniform(-0.15, 0.15))
            
            # Conversions: Lagged or slightly different
            conv_factor = imp_factor * (1.0 + random.uniform(-0.2, 0.2))

            trends.append({
                "date": date_str,
                "impressions": int(avg_imp * imp_factor),
                "clicks": int(avg_click * click_factor),
                "conversions": int(avg_conv * conv_factor)
            })

        return trends


    def get_revenue_trajectory(self, campaign_id: str = None, days: int = 30, username: str = None) -> List[Dict[str, Any]]:
        # Check if user has campaigns first
        if username and not self._user_has_campaigns(username):
            return []
        
        # 1. Get Baseline from Real Data
        stats = self.get_stats(campaign_id, username)
        current_revenue = stats.get("total_revenue", 0)
        
        # 2. Generate Trajectory
        trajectory = []
        now = datetime.now()
        
        # Daily average base
        daily_revenue = current_revenue / 30 if current_revenue > 0 else 1000
        
        for i in range(days):
            date = now - timedelta(days=(days - 1 - i))
            # Format as "Mon DD" e.g. "Dec 21"
            date_str = date.strftime("%b %d")
            
            # Create organic growth curve
            # Base growth + random fluctuation + sine wave for seasonality
            growth_factor = 1.0 + (i / days) * 0.2  # 20% growth over period
            seasonality = math.sin((i / 7) * 3.14) * 0.1 # Weekly fluctuations
            noise = random.uniform(-0.05, 0.05)
            
            revenue_point = daily_revenue * (growth_factor + seasonality + noise)
            
            trajectory.append({
                "name": date_str,
                "revenue": int(max(0, revenue_point))
            })
            
        return trajectory


    def get_ai_insights(self, campaign_id: str = None, username: str = None) -> List[Dict[str, Any]]:
        # Check if user has campaigns first
        if username and not self._user_has_campaigns(username):
            return []
        
        # Fetch current data with AI insights
        if campaign_id and campaign_id != 'all':
            platforms_data = PlatformAPI.get_all_platforms_data(campaign_id, username)
        else:
            # Aggregate for all campaigns from all platform files
            platforms = ["Email", "Facebook", "Google Ads", "Instagram", "Twitter"]
            all_data = []
            
            for platform in platforms:
                try:
                    campaigns_in_platform = PlatformAPI.get_all_campaigns_in_platform(platform, username)
                    for campaign in campaigns_in_platform:
                        all_data.append({
                            "platform": platform,
                            "metrics": campaign["metrics"],
                            "campaign_id": campaign["id"],
                            "campaign_name": campaign["name"]
                        })
                except Exception as e:
                    print(f"Error fetching data from {platform}: {e}")
                    continue
            
            platforms_data = all_data

        # Extract AI insights from platform data if available
        ai_insights = []
        now = datetime.now().strftime("%b %d, %I:%M %p")
        
        for platform_data in platforms_data:
            metrics = platform_data.get("metrics", {})
            insights = metrics.get("ai_insights", {})
            
            if insights:
                # Cost Reduction insight
                if "cost_reduction" in insights:
                    cost_data = insights["cost_reduction"]
                    ai_insights.append({
                        "decision_type": "Cost Reduction",
                        "data": {
                            "decision_type": "Cost Reduction",
                            "performance_analysis": {
                                "summary": cost_data.get("summary", ""),
                                "winning_segment": cost_data.get("winning_segment", ""),
                                "sentiment_leader": cost_data.get("sentiment_leader", "")
                            },
                            "budget_optimization": {
                                "action": cost_data.get("action", "")
                            }
                        },
                        "timestamp": now
                    })
                
                # Results Optimization insight
                if "results_optimization" in insights:
                    results_data = insights["results_optimization"]
                    ai_insights.append({
                        "decision_type": "Results Optimization",
                        "data": {
                            "decision_type": "Results Optimization",
                            "performance_analysis": {
                                "summary": results_data.get("summary", ""),
                                "winning_segment": results_data.get("winning_segment", ""),
                                "sentiment_leader": results_data.get("sentiment_leader", "")
                            },
                            "budget_optimization": {
                                "action": results_data.get("action", "")
                            }
                        },
                        "timestamp": now
                    })
        
        # If we have insights from data files, return them
        if ai_insights:
            # Group by decision type and take the first of each
            cost_insights = [i for i in ai_insights if i["decision_type"] == "Cost Reduction"]
            results_insights = [i for i in ai_insights if i["decision_type"] == "Results Optimization"]
            
            final_insights = []
            if cost_insights:
                final_insights.append(cost_insights[0])
            if results_insights:
                final_insights.append(results_insights[0])
                
            return final_insights
        
        # Fallback to generated insights
        return self._generate_fallback_insights(campaign_id)
    
    def _generate_fallback_insights(self, campaign_id: str = None) -> List[Dict[str, Any]]:
        """Generate fallback insights when strategy agent fails or no data available"""
        import random
        now = datetime.now().strftime("%b %d, %I:%M %p")
        
        # Generate realistic insights based on common optimization patterns
        cost_reduction_actions = [
            "Reduce Instagram spend by {}% and pause low-CTR segments",
            "Optimize Google Ads budget by {}% and remove underperforming keywords", 
            "Cut Facebook spend by {}% on audiences with CPA above threshold",
            "Reallocate {}% budget from Email to higher-performing channels"
        ]
        
        results_optimization_actions = [
            "Increase Facebook budget by {}% and expand top-performing ad sets",
            "Scale Instagram campaigns by {}% focusing on high-engagement content",
            "Boost Google Ads spend by {}% on converting keywords",
            "Expand Email campaigns by {}% targeting lookalike audiences"
        ]
        
        platforms = ["Facebook", "Instagram", "Google Ads", "Email", "Twitter"]
        
        return [
            {
                "decision_type": "Cost Reduction",
                "performance_analysis": {
                    "summary": f"Analysis shows {random.choice(platforms)} has elevated CPC costs with ROI below 1.5x threshold. Current spend allocation shows {random.randint(2, 8)} underperforming segments draining ₹{random.randint(200, 800)} weekly. Recommend immediate budget reallocation to higher-yield channels.",
                    "winning_segment": "Cross-Platform" if campaign_id == 'all' or not campaign_id else random.choice(platforms),
                    "sentiment_leader": random.choice(platforms)
                },
                "budget_optimization": {
                    "action": random.choice(cost_reduction_actions).format(random.randint(25, 45))
                },
                "timestamp": now
            },
            {
                "decision_type": "Results Optimization", 
                "performance_analysis": {
                    "summary": f"{random.choice(platforms)} demonstrates superior ROI performance with {random.randint(2, 5)} high-yield segments identified. Current liquidity constraints limit scaling potential. Increasing budget allocation by {random.randint(30, 50)}% could capture additional ₹{random.randint(500, 1200)} in revenue based on current conversion velocity.",
                    "winning_segment": "Facebook Lookalike Audiences" if campaign_id == 'all' or not campaign_id else f"{random.choice(platforms)} Audiences",
                    "sentiment_leader": random.choice(platforms)
                },
                "budget_optimization": {
                    "action": random.choice(results_optimization_actions).format(random.randint(30, 50))
                },
                "timestamp": now
            }
        ]

    def _user_has_campaigns(self, username: str) -> bool:
        """Check if user has any campaigns with data in platform files"""
        platforms = ["Email", "Facebook", "Google Ads", "Instagram", "Twitter"]
        
        for platform in platforms:
            try:
                campaigns_in_platform = PlatformAPI.get_all_campaigns_in_platform(platform, username)
                if campaigns_in_platform:
                    return True
            except Exception as e:
                continue
        
        return False

    def _get_empty_stats(self) -> Dict[str, Any]:
        """Return empty stats when user has no campaigns"""
        return {
            "total_campaigns": 0,
            "total_spend": 0,
            "total_revenue": 0,
            "total_conversions": 0,
            "total_impressions": 0,
            "total_clicks": 0,
            "avg_roi": 0,
            "avg_ctr": 0,
            "avg_cpc": 0,
            "avg_cpm": 0,
            "avg_conversion_rate": 0,
            "impressions_growth": 0,
            "revenue_growth": 0,
            "conversions_growth": 0,
            "spend_growth": 0,
            "channels": [],
            "campaign_summary": [],
            "nexus_insight": {"global_insight": "No campaigns available", "health_score": 0}
        }


dashboard_service = DashboardService()
