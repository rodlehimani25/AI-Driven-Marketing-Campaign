import React, { useState, useEffect } from 'react';
import { X, BarChart3, Users2, Layers3, Brain, Download, Facebook, Instagram, Mail, Twitter, Target } from 'lucide-react';
import jsPDF from 'jspdf';
import { useAuth } from '../context/AuthContext';

const DeepAnalyticsModal = ({ isOpen, onClose, selectedCampaign }) => {
  const [activeSection, setActiveSection] = useState('performance');
  const [deepAnalyticsData, setDeepAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (isOpen) {
      fetchDeepAnalyticsData();
    }
  }, [isOpen]);

  const fetchDeepAnalyticsData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (user?.username) {
        params.append('username', user.username);
      }
      
      const response = await fetch(`http://localhost:8000/api/analytics/deep-analytics?${params}`);
      if (response.ok) {
        const data = await response.json();
        setDeepAnalyticsData(data);
      } else {
        console.error('Failed to fetch deep analytics data');
      }
    } catch (error) {
      console.error('Error fetching deep analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPlatformIcon = (platform) => {
    const icons = {
      'Facebook': { icon: Facebook, color: 'text-blue-600', bg: 'bg-blue-50' },
      'Instagram': { icon: Instagram, color: 'text-pink-600', bg: 'bg-pink-50' },
      'Email': { icon: Mail, color: 'text-green-600', bg: 'bg-green-50' },
      'Twitter': { icon: Twitter, color: 'text-cyan-600', bg: 'bg-cyan-50' },
      'Google Ads': { icon: Target, color: 'text-red-600', bg: 'bg-red-50' }
    };
    return icons[platform] || { icon: Target, color: 'text-gray-600', bg: 'bg-gray-50' };
  };

  if (!isOpen || !selectedCampaign) return null;

  const generateReportData = (section) => {
    if (!deepAnalyticsData) return {};
    
    const baseData = {
      campaign: selectedCampaign?.name || 'All Campaigns',
      dateGenerated: new Date().toISOString(),
      section: section
    };

    switch (section) {
      case 'performance':
        return {
          ...baseData,
          metrics: {
            totalSpend: Math.round(deepAnalyticsData.performance.total_spend),
            impressions: deepAnalyticsData.performance.total_impressions,
            clicks: deepAnalyticsData.performance.total_clicks,
            conversions: deepAnalyticsData.performance.total_conversions,
            ctr: deepAnalyticsData.performance.avg_ctr.toFixed(2),
            cpc: deepAnalyticsData.performance.avg_cpc.toFixed(2),
            roas: deepAnalyticsData.performance.total_roi.toFixed(1),
            conversionRate: deepAnalyticsData.performance.avg_conversion_rate.toFixed(2)
          }
        };
      case 'audience':
        return {
          ...baseData,
          demographics: deepAnalyticsData.audience.age_distribution,
          gender: deepAnalyticsData.audience.gender,
          segments: deepAnalyticsData.audience.segments,
          locations: deepAnalyticsData.audience.locations
        };
      case 'channels':
        return {
          ...baseData,
          platforms: deepAnalyticsData.channels.map(channel => ({
            name: channel.name,
            performance: Math.round(channel.avg_roi * 30),
            spend: channel.spend,
            conversions: channel.conversions,
            ctr: channel.avg_ctr,
            cpc: channel.avg_cpc,
            roi: channel.avg_roi
          }))
        };
      case 'predictions':
        return {
          ...baseData,
          recommendations: deepAnalyticsData.predictions.recommendations,
          predictions: deepAnalyticsData.predictions.projected_improvements
        };
      default:
        return baseData;
    }
  };

  const downloadReport = () => {
    if (!deepAnalyticsData) {
      alert('No analytics data available for export');
      return;
    }

    const pdf = new jsPDF();
    let yPos = 30;
    
    // Header Section
    pdf.setFillColor(37, 99, 235);
    pdf.rect(0, 0, 210, 40, 'F');
    pdf.setFontSize(24);
    pdf.setTextColor(255, 255, 255);
    pdf.text('DEEP ANALYTICS REPORT', 20, 25);
    pdf.setFontSize(12);
    pdf.text(`Campaign: ${selectedCampaign?.name || 'All Campaigns'}`, 20, 35);
    
    yPos = 60;
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(10);
    pdf.text(`Generated: ${new Date().toLocaleDateString()} | ${new Date().toLocaleTimeString()}`, 20, yPos);
    
    // Section 1: Performance Overview
    yPos += 20;
    pdf.setFillColor(240, 240, 240);
    pdf.rect(15, yPos - 5, 180, 15, 'F');
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('1. PERFORMANCE OVERVIEW', 20, yPos + 5);
    
    yPos += 30;
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Campaign Investment & Returns', 20, yPos);
    
    // Performance metrics from real data
    yPos += 15;
    pdf.setFillColor(250, 250, 250);
    pdf.rect(20, yPos - 5, 170, 50, 'F');
    pdf.setDrawColor(200, 200, 200);
    pdf.rect(20, yPos - 5, 170, 50);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('METRIC', 30, yPos + 5);
    pdf.text('VALUE', 120, yPos + 5);
    pdf.line(25, yPos + 8, 185, yPos + 8);
    
    pdf.setFont('helvetica', 'normal');
    const investmentMetrics = [
      ['Total Campaign Spend', `Rs.${Math.round(deepAnalyticsData.performance.total_spend).toLocaleString()}`],
      ['Total Impressions', deepAnalyticsData.performance.total_impressions.toLocaleString()],
      ['Total Clicks', deepAnalyticsData.performance.total_clicks.toLocaleString()],
      ['Total Conversions', deepAnalyticsData.performance.total_conversions.toLocaleString()]
    ];
    
    investmentMetrics.forEach(([metric, value], index) => {
      const rowY = yPos + 15 + (index * 8);
      pdf.text(metric, 30, rowY);
      pdf.text(value, 120, rowY);
    });
    
    yPos += 65;
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Key Performance Indicators', 20, yPos);
    
    // KPI table with real data
    yPos += 15;
    pdf.setFillColor(245, 245, 255);
    pdf.rect(20, yPos - 5, 170, 50, 'F');
    pdf.setDrawColor(200, 200, 200);
    pdf.rect(20, yPos - 5, 170, 50);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('KPI', 30, yPos + 5);
    pdf.text('VALUE', 120, yPos + 5);
    pdf.text('BENCHMARK', 150, yPos + 5);
    pdf.line(25, yPos + 8, 185, yPos + 8);
    
    pdf.setFont('helvetica', 'normal');
    const kpiMetrics = [
      ['Click-Through Rate', `${deepAnalyticsData.performance.avg_ctr}%`, '2.5%'],
      ['Cost Per Click', `Rs.${deepAnalyticsData.performance.avg_cpc}`, 'Rs.1.50'],
      ['Return on Ad Spend', `${deepAnalyticsData.performance.total_roi}x`, '3.0x'],
      ['Conversion Rate', `${deepAnalyticsData.performance.avg_conversion_rate}%`, '4.5%']
    ];
    
    kpiMetrics.forEach(([kpi, value, benchmark], index) => {
      const rowY = yPos + 15 + (index * 8);
      pdf.text(kpi, 30, rowY);
      pdf.text(value, 120, rowY);
      pdf.text(benchmark, 150, rowY);
    });
    
    // PAGE 2: Audience Insights
    pdf.addPage();
    yPos = 30;
    pdf.setFillColor(240, 240, 240);
    pdf.rect(15, yPos - 5, 180, 15, 'F');
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('2. AUDIENCE INSIGHTS', 20, yPos + 5);
    
    yPos += 30;
    
    // Gender Distribution from real data
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Gender Distribution', 20, yPos);
    yPos += 15;
    pdf.setFillColor(250, 245, 250);
    pdf.rect(20, yPos - 5, 80, 30, 'F');
    pdf.setDrawColor(200, 200, 200);
    pdf.rect(20, yPos - 5, 80, 30);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('GENDER', 25, yPos + 5);
    pdf.text('PERCENTAGE', 60, yPos + 5);
    pdf.line(22, yPos + 8, 98, yPos + 8);
    
    pdf.setFont('helvetica', 'normal');
    Object.entries(deepAnalyticsData.audience.gender || {}).forEach(([gender, percent], index) => {
      const rowY = yPos + 15 + (index * 8);
      pdf.text(gender, 25, rowY);
      pdf.text(`${percent}%`, 60, rowY);
    });
    
    // Age Demographics from real data
    yPos += 50;
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Age Demographics', 20, yPos);
    yPos += 15;
    pdf.setFillColor(245, 250, 245);
    pdf.rect(20, yPos - 5, 100, 50, 'F');
    pdf.setDrawColor(200, 200, 200);
    pdf.rect(20, yPos - 5, 100, 50);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('AGE GROUP', 25, yPos + 5);
    pdf.text('PERCENTAGE', 80, yPos + 5);
    pdf.line(22, yPos + 8, 118, yPos + 8);
    
    pdf.setFont('helvetica', 'normal');
    Object.entries(deepAnalyticsData.audience.age_distribution || {}).forEach(([age, percent], index) => {
      const rowY = yPos + 15 + (index * 8);
      pdf.text(age, 25, rowY);
      pdf.text(`${percent}%`, 80, rowY);
    });
    
    // PAGE 3: Platform Performance
    pdf.addPage();
    yPos = 30;
    pdf.setFillColor(240, 240, 240);
    pdf.rect(15, yPos - 5, 180, 15, 'F');
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('3. PLATFORM PERFORMANCE', 20, yPos + 5);
    
    yPos += 30;
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Platform Performance Summary', 20, yPos);
    
    // Platform performance table with real data
    yPos += 15;
    pdf.setFillColor(250, 250, 250);
    pdf.rect(20, yPos - 5, 170, 80, 'F');
    pdf.setDrawColor(200, 200, 200);
    pdf.rect(20, yPos - 5, 170, 80);
    
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.text('PLATFORM', 25, yPos + 5);
    pdf.text('SPEND', 70, yPos + 5);
    pdf.text('CONVERSIONS', 100, yPos + 5);
    pdf.text('ROI', 140, yPos + 5);
    pdf.text('CTR', 160, yPos + 5);
    pdf.line(22, yPos + 8, 188, yPos + 8);
    
    pdf.setFont('helvetica', 'normal');
    deepAnalyticsData.channels.forEach((channel, index) => {
      const rowY = yPos + 15 + (index * 10);
      pdf.text(channel.name, 25, rowY);
      pdf.text(`Rs.${Math.round(channel.spend).toLocaleString()}`, 70, rowY);
      pdf.text(channel.conversions.toString(), 100, rowY);
      pdf.text(`${channel.avg_roi}x`, 140, rowY);
      pdf.text(`${channel.avg_ctr}%`, 160, rowY);
    });
    
    // PAGE 4: AI Recommendations
    pdf.addPage();
    yPos = 30;
    pdf.setFillColor(240, 240, 240);
    pdf.rect(15, yPos - 5, 180, 15, 'F');
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('4. AI STRATEGIC RECOMMENDATIONS', 20, yPos + 5);
    
    yPos += 30;
    
    // AI Recommendations from real data
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Optimization Actions', 20, yPos);
    yPos += 15;
    pdf.setFillColor(255, 250, 250);
    pdf.rect(20, yPos - 5, 170, 70, 'F');
    pdf.setDrawColor(200, 200, 200);
    pdf.rect(20, yPos - 5, 170, 70);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('#', 25, yPos + 5);
    pdf.text('RECOMMENDATION', 35, yPos + 5);
    pdf.text('IMPACT', 150, yPos + 5);
    pdf.text('PRIORITY', 170, yPos + 5);
    pdf.line(22, yPos + 8, 188, yPos + 8);
    
    pdf.setFont('helvetica', 'normal');
    const impacts = ['High', 'Medium', 'High', 'Medium'];
    const priorities = ['1', '3', '2', '4'];
    
    deepAnalyticsData.predictions.recommendations.forEach((rec, index) => {
      const rowY = yPos + 15 + (index * 12);
      pdf.text((index + 1).toString(), 25, rowY);
      pdf.text(rec.substring(0, 45), 35, rowY);
      pdf.text(impacts[index] || 'Medium', 150, rowY);
      pdf.text(priorities[index] || (index + 1).toString(), 170, rowY);
    });
    
    // Performance Projections with real data
    yPos += 90;
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Performance Projections', 20, yPos);
    yPos += 15;
    pdf.setFillColor(245, 255, 245);
    pdf.rect(20, yPos - 5, 170, 50, 'F');
    pdf.setDrawColor(200, 200, 200);
    pdf.rect(20, yPos - 5, 170, 50);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('METRIC', 30, yPos + 5);
    pdf.text('PROJECTED CHANGE', 100, yPos + 5);
    pdf.text('CONFIDENCE', 150, yPos + 5);
    pdf.line(25, yPos + 8, 185, yPos + 8);
    
    pdf.setFont('helvetica', 'normal');
    const projections = [
      ['Conversion Increase', `+${deepAnalyticsData.predictions.projected_improvements.conversion_increase}%`, '85%'],
      ['Cost Reduction', `-${deepAnalyticsData.predictions.projected_improvements.cpa_reduction}%`, '78%'],
      ['ROAS Improvement', `+${deepAnalyticsData.predictions.projected_improvements.roas_improvement}%`, '82%'],
      ['Engagement Growth', `+${deepAnalyticsData.predictions.projected_improvements.engagement_boost}%`, '90%']
    ];
    
    projections.forEach(([metric, change, confidence], index) => {
      const rowY = yPos + 15 + (index * 8);
      pdf.text(metric, 30, rowY);
      pdf.text(change, 100, rowY);
      pdf.text(confidence, 150, rowY);
    });
    
    // Footer
    yPos = 270;
    pdf.setFillColor(37, 99, 235);
    pdf.rect(0, yPos, 210, 20, 'F');
    pdf.setFontSize(10);
    pdf.setTextColor(255, 255, 255);
    pdf.text('AI-Driven Marketing Campaign Analytics Platform', 20, yPos + 12);
    
    pdf.save('Deep-Analytics-Report.pdf');
  };

  const sections = [
    { id: 'performance', label: 'Performance', icon: BarChart3 },
    { id: 'audience', label: 'Audience', icon: Users2 },
    { id: 'channels', label: 'Channels', icon: Layers3 },
    { id: 'predictions', label: 'AI Predictions', icon: Brain }
  ];

  const renderSectionContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading analytics data...</span>
        </div>
      );
    }

    if (!deepAnalyticsData) {
      return (
        <div className="text-center py-20">
          <p className="text-gray-600">No analytics data available</p>
        </div>
      );
    }

    switch (activeSection) {
      case 'performance':
        const performanceData = generateReportData('performance');
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-medium text-blue-600 bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded-full">SPEND</span>
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">₹{performanceData.metrics.totalSpend.toLocaleString()}</div>
                <div className="text-xs font-medium text-gray-600 dark:text-gray-400">Total Campaign Spend</div>
              </div>
              
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                    <Users2 className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-medium text-emerald-600 bg-emerald-100 dark:bg-emerald-900 px-2 py-1 rounded-full">REACH</span>
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{performanceData.metrics.impressions.toLocaleString()}</div>
                <div className="text-xs font-medium text-gray-600 dark:text-gray-400">Total Impressions</div>
              </div>
              
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                    <Layers3 className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-medium text-purple-600 bg-purple-100 dark:bg-purple-900 px-2 py-1 rounded-full">CLICKS</span>
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{performanceData.metrics.clicks.toLocaleString()}</div>
                <div className="text-xs font-medium text-gray-600 dark:text-gray-400">Total Clicks</div>
              </div>
              
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                    <Brain className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-medium text-orange-600 bg-orange-100 dark:bg-orange-900 px-2 py-1 rounded-full">GOALS</span>
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{performanceData.metrics.conversions.toLocaleString()}</div>
                <div className="text-xs font-medium text-gray-600 dark:text-gray-400">Total Conversions</div>
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center mr-3">
                  <BarChart3 className="w-4 h-4 text-white" />
                </span>
                Key Performance Indicators
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center bg-white dark:bg-gray-800 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-indigo-600 mb-1">{performanceData.metrics.ctr}%</div>
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">Click-Through Rate</div>
                </div>
                <div className="text-center bg-white dark:bg-gray-800 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-rose-600 mb-1">₹{performanceData.metrics.cpc}</div>
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">Cost Per Click</div>
                </div>
                <div className="text-center bg-white dark:bg-gray-800 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-emerald-600 mb-1">{performanceData.metrics.roas}x</div>
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">Return on Ad Spend</div>
                </div>
                <div className="text-center bg-white dark:bg-gray-800 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-amber-600 mb-1">{performanceData.metrics.conversionRate}%</div>
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">Conversion Rate</div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'audience':
        const audienceData = generateReportData('audience');
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center mr-3">
                  <Users2 className="w-4 h-4 text-white" />
                </span>
                Gender Distribution
              </h4>
              <div className="grid grid-cols-2 gap-6">
                {Object.entries(audienceData.gender || {}).map(([gender, percent]) => (
                  <div key={gender} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <div className={`w-4 h-4 rounded-full ${gender === 'Male' ? 'bg-blue-500' : 'bg-pink-500'}`}></div>
                        <span className="font-medium text-gray-800 dark:text-white text-sm">{gender}</span>
                      </div>
                      <span className={`text-lg font-bold ${gender === 'Male' ? 'text-blue-600' : 'text-pink-600'}`}>{percent}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                      <div className={`h-2 rounded-full ${gender === 'Male' ? 'bg-blue-500' : 'bg-pink-500'}`} style={{ width: `${percent}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center mr-3">
                  <BarChart3 className="w-4 h-4 text-white" />
                </span>
                Age Demographics
              </h4>
              <div className="space-y-4">
                {Object.entries(audienceData.demographics || {}).map(([age, percent], index) => {
                  const colors = ['bg-indigo-500', 'bg-purple-500', 'bg-blue-500', 'bg-violet-500'];
                  const textColors = ['text-indigo-600', 'text-purple-600', 'text-blue-600', 'text-violet-600'];
                  return (
                    <div key={age} className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-gray-800 dark:text-white text-sm">{age}</span>
                        <span className={`text-base font-bold ${textColors[index % textColors.length]}`}>{percent}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                        <div className={`${colors[index % colors.length]} h-2 rounded-full`} style={{ width: `${percent}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center mr-3">
                  <Users2 className="w-4 h-4 text-white" />
                </span>
                Audience Segments
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Object.entries(audienceData.segments || {}).map(([segment, count]) => (
                  <div key={segment} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                    <div className="text-lg font-bold text-blue-600 mb-1">{count}</div>
                    <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{segment}</div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center mr-3">
                  <BarChart3 className="w-4 h-4 text-white" />
                </span>
                Geographic Distribution
              </h4>
              <div className="space-y-4">
                {Object.entries(audienceData.locations || {}).map(([location, conversions], index) => {
                  const colors = ['bg-indigo-500', 'bg-purple-500', 'bg-blue-500', 'bg-violet-500', 'bg-cyan-500'];
                  const textColors = ['text-indigo-600', 'text-purple-600', 'text-blue-600', 'text-violet-600', 'text-cyan-600'];
                  const maxConversions = Math.max(...Object.values(audienceData.locations));
                  const percentage = maxConversions > 0 ? (conversions / maxConversions) * 100 : 0;
                  
                  return (
                    <div key={location} className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-gray-800 dark:text-white text-sm">{location}</span>
                        <span className={`text-base font-bold ${textColors[index % textColors.length]}`}>{conversions} conversions</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                        <div className={`${colors[index % colors.length]} h-2 rounded-full`} style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      case 'channels':
        const channelsData = generateReportData('channels');
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center mr-3">
                  <Layers3 className="w-4 h-4 text-white" />
                </span>
                Platform Performance
              </h4>
              <div className="space-y-4">
                {channelsData.platforms.map((platform, index) => {
                  const platformInfo = getPlatformIcon(platform.name);
                  const Icon = platformInfo.icon;
                  const trend = platform.roi > 2 ? 'up' : 'down';
                  const trendValue = Math.abs(platform.roi - 2) * 10;
                  const status = platform.conversions > 50 ? 'Active' : platform.conversions > 20 ? 'Learning' : 'Paused';
                  
                  return (
                    <div key={index} className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 ${platformInfo.bg} border border-gray-200 dark:border-gray-600 rounded-lg flex items-center justify-center shadow-sm`}>
                            <Icon className={`w-5 h-5 ${platformInfo.color}`} />
                          </div>
                          <div>
                            <h5 className="font-semibold text-gray-900 dark:text-white text-base">{platform.name}</h5>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              status === 'Active' ? 'bg-green-100 text-green-800' :
                              status === 'Paused' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {status}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`flex items-center space-x-1 text-xs font-medium ${
                            trend === 'up' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            <span>{trend === 'up' ? '↗' : '↘'}</span>
                            <span>{trendValue.toFixed(1)}%</span>
                          </div>
                          <div className="text-xs text-gray-500">vs benchmark</div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-4 gap-3 mt-3">
                        <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                          <div className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">Spend</div>
                          <div className="text-sm font-bold text-gray-900 dark:text-white">₹{platform.spend.toLocaleString()}</div>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                          <div className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">Conversions</div>
                          <div className="text-sm font-bold text-gray-900 dark:text-white">{platform.conversions}</div>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                          <div className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">ROI</div>
                          <div className="text-sm font-bold text-emerald-600">{platform.roi}x</div>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                          <div className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">CTR</div>
                          <div className="text-sm font-bold text-blue-600">{platform.ctr}%</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      case 'predictions':
        const predictionsData = generateReportData('predictions');
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center mr-3">
                  <Brain className="w-4 h-4 text-white" />
                </span>
                AI Strategic Recommendations
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {predictionsData.recommendations.map((rec, index) => {
                  const impacts = ['High', 'Medium', 'High', 'Medium'];
                  const colors = ['from-green-400 to-green-600', 'from-yellow-400 to-yellow-600', 'from-green-400 to-green-600', 'from-blue-400 to-blue-600'];
                  return (
                    <div key={index} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border-l-4 border-blue-400">
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-sm font-medium text-gray-800 dark:text-white">{rec}</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium text-white ${
                          impacts[index] === 'High' ? 'bg-green-500' : 
                          impacts[index] === 'Medium' ? 'bg-yellow-500' : 'bg-blue-500'
                        }`}>
                          {impacts[index]}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                <span className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center mr-3">
                  <BarChart3 className="w-4 h-4 text-white" />
                </span>
                Predicted Performance Outcomes
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-emerald-100 dark:bg-gray-700 p-4 rounded-lg text-center shadow-sm">
                  <div className="text-lg mb-2">🎯</div>
                  <div className="text-lg font-bold text-emerald-600 mb-1">+{predictionsData.predictions.conversion_increase}%</div>
                  <div className="text-xs font-medium text-gray-700 dark:text-gray-300">Conversions</div>
                </div>
                <div className="bg-blue-100 dark:bg-gray-700 p-4 rounded-lg text-center shadow-sm">
                  <div className="text-lg mb-2">💰</div>
                  <div className="text-lg font-bold text-blue-600 mb-1">-{predictionsData.predictions.cpa_reduction}%</div>
                  <div className="text-xs font-medium text-gray-700 dark:text-gray-300">CPA Reduction</div>
                </div>
                <div className="bg-purple-100 dark:bg-gray-700 p-4 rounded-lg text-center shadow-sm">
                  <div className="text-lg mb-2">📊</div>
                  <div className="text-lg font-bold text-purple-600 mb-1">+{predictionsData.predictions.roas_improvement}%</div>
                  <div className="text-xs font-medium text-gray-700 dark:text-gray-300">ROAS Improvement</div>
                </div>
                <div className="bg-pink-100 dark:bg-gray-700 p-4 rounded-lg text-center shadow-sm">
                  <div className="text-lg mb-2">❤️</div>
                  <div className="text-lg font-bold text-pink-600 mb-1">+{predictionsData.predictions.engagement_boost}%</div>
                  <div className="text-xs font-medium text-gray-700 dark:text-gray-300">Engagement Boost</div>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" style={{ overflow: 'hidden' }}>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-6xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Deep Analytics</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        <div className="flex gap-2 p-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-colors text-sm font-medium ${
                activeSection === id
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-8">
          {renderSectionContent()}
        </div>
        
        <div className="flex items-center justify-end space-x-3 p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <button
            onClick={downloadReport}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            <Download className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 dark:bg-gray-700 text-white rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors text-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeepAnalyticsModal;