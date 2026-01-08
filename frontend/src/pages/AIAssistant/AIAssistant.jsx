import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Mic, MicOff, Volume2, VolumeX, Download, Calendar, Sparkles, TrendingUp, Target, Zap, CheckCircle, Clock, ArrowRight, MessageSquare, BarChart3, Bell, Languages, Settings } from 'lucide-react';
import { useCampaigns } from '../../context/CampaignContext';
import { useAuth } from '../../context/AuthContext';
import EmptyState from '../../components/EmptyState';
import axios from 'axios';

const ChatMessage = ({ message, isAI, timestamp }) => (
    <div className={`flex gap-3 mb-6 ${isAI ? '' : 'flex-row-reverse'}`}>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isAI ? 'bg-indigo-100 dark:bg-indigo-900/50' : 'bg-gray-100 dark:bg-gray-700'}`}>
            {isAI ? <Bot className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> : <div className="w-4 h-4 bg-indigo-600 rounded-full" />}
        </div>
        <div className={`max-w-[80%] ${isAI ? '' : 'text-right'}`}>
            <div className={`inline-block p-4 rounded-2xl ${isAI ? 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100' : 'bg-indigo-600 text-white'}`}>
                <p className="text-sm leading-relaxed">{message}</p>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 px-2">{timestamp}</p>
        </div>
    </div>
);

const QuickAction = ({ icon: Icon, label, onClick, color = 'indigo' }) => {
    const colorClasses = {
        indigo: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50',
        green: 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/50',
        purple: 'bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800 hover:bg-purple-100 dark:hover:bg-purple-900/50',
        pink: 'bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-800 hover:bg-pink-100 dark:hover:bg-pink-900/50'
    };
    
    return (
        <button 
            onClick={onClick}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all text-sm font-medium ${colorClasses[color]}`}
        >
            <Icon className="w-4 h-4" />
            {label}
        </button>
    );
};

const SmartCard = ({ title, description, impact, status, onAction, type }) => {
    const getStatusColor = () => {
        switch (status) {
            case 'ready': return 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/30';
            case 'pending': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/30';
            case 'analyzing': return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30';
            default: return 'text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/30';
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all group flex flex-col h-full">
            <div className="flex justify-between items-start mb-3">
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">{type}</span>
                <div className={`px-2 py-1 rounded-lg text-xs font-medium ${getStatusColor()}`}>
                    {status === 'ready' && <CheckCircle className="w-3 h-3 inline mr-1" />}
                    {status === 'analyzing' && <Clock className="w-3 h-3 inline mr-1 animate-spin" />}
                    {status}
                </div>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">{title}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 leading-relaxed flex-grow">{description}</p>
            {impact && (
                <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium text-green-600 dark:text-green-400">+{impact}% expected impact</span>
                </div>
            )}
        </div>
    );
};

// Language configurations with translations
const SUPPORTED_LANGUAGES = {
    'en-US': { name: 'English (US)', voice: 'en-US', flag: '🇺🇸' },
    'hi-IN': { name: 'हिंदी (Hindi)', voice: 'hi-IN', flag: '🇮🇳' },
    'es-ES': { name: 'Español (Spanish)', voice: 'es-ES', flag: '🇪🇸' },
    'fr-FR': { name: 'Français (French)', voice: 'fr-FR', flag: '🇫🇷' },
    'de-DE': { name: 'Deutsch (German)', voice: 'de-DE', flag: '🇩🇪' },
    'ja-JP': { name: '日本語 (Japanese)', voice: 'ja-JP', flag: '🇯🇵' },
    'ko-KR': { name: '한국어 (Korean)', voice: 'ko-KR', flag: '🇰🇷' },
    'zh-CN': { name: '中文 (Chinese)', voice: 'zh-CN', flag: '🇨🇳' },
    'pt-BR': { name: 'Português (Portuguese)', voice: 'pt-BR', flag: '🇧🇷' },
    'ru-RU': { name: 'Русский (Russian)', voice: 'ru-RU', flag: '🇷🇺' },
    'ar-SA': { name: 'العربية (Arabic)', voice: 'ar-SA', flag: '🇸🇦' },
    'ta-IN': { name: 'தமிழ் (Tamil)', voice: 'ta-IN', flag: '🇮🇳' },
    'te-IN': { name: 'తెలుగు (Telugu)', voice: 'te-IN', flag: '🇮🇳' },
    'bn-IN': { name: 'বাংলা (Bengali)', voice: 'bn-IN', flag: '🇮🇳' },
    'gu-IN': { name: 'ગુજરાતી (Gujarati)', voice: 'gu-IN', flag: '🇮🇳' },
    'mr-IN': { name: 'मराठी (Marathi)', voice: 'mr-IN', flag: '🇮🇳' },
    'kn-IN': { name: 'ಕನ್ನಡ (Kannada)', voice: 'kn-IN', flag: '🇮🇳' },
    'ml-IN': { name: 'മലയാളം (Malayalam)', voice: 'ml-IN', flag: '🇮🇳' },
    'pa-IN': { name: 'ਪੰਜਾਬੀ (Punjabi)', voice: 'pa-IN', flag: '🇮🇳' }
};

// Translation cache to avoid repeated API calls
const translationCache = new Map();

// Simple translation function for common AI responses
const translateText = async (text, targetLang) => {
    // If target is English, return as is
    if (targetLang === 'en-US') return text;
    
    // Check cache first
    const cacheKey = `${text}_${targetLang}`;
    if (translationCache.has(cacheKey)) { 
        return translationCache.get(cacheKey);
    }
    
    try {
        // Google Translate API 
        const langCode = targetLang.split('-')[0];
        const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${langCode}&dt=t&q=${encodeURIComponent(text)}`);
        const data = await response.json();
        
        if (data && data[0] && data[0][0] && data[0][0][0]) {
            const translatedText = data[0][0][0];
            // Cache the translation
            translationCache.set(cacheKey, translatedText);
            return translatedText;
        }
    } catch (error) {
        console.warn('Translation failed, using original text:', error);
    }
    
    // Fallback to original text if translation fails
    return text;
};

const AIAssistant = () => {
    const { hasCampaigns } = useCampaigns();
    const { user } = useAuth();
    const [campaignData, setCampaignData] = useState(null);
    const [platformStats, setPlatformStats] = useState({});
    const [selectedLanguage, setSelectedLanguage] = useState(() => {
        return localStorage.getItem('aiAssistantLanguage') || 'en-US';
    });
    const [showLanguageSettings, setShowLanguageSettings] = useState(false);
    const [messages, setMessages] = useState([
        {
            id: 1,
            message: "👋 Hello! I'm your AI Marketing Assistant. I've analyzed your campaigns and found several optimization opportunities. How can I help you today? 🚀",
            isAI: true,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
    ]);
    const [inputMessage, setInputMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voiceEnabled, setVoiceEnabled] = useState(true);
    const [autoSpeak, setAutoSpeak] = useState(() => {
        return localStorage.getItem('aiAssistantAutoSpeak') === 'true';
    });
    const [showQuickActionsModal, setShowQuickActionsModal] = useState(false);
    const [showTrendingModal, setShowTrendingModal] = useState(false);
    const [selectedAction, setSelectedAction] = useState(null);
    const [recordingLines, setRecordingLines] = useState([]);
    const recordingIntervalRef = useRef(null);
    const messagesEndRef = useRef(null);
    const recognitionRef = useRef(null);
    const [availableVoices, setAvailableVoices] = useState([]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (event) => {
            // Ctrl/Cmd + Shift + V for voice input
            if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'V') {
                event.preventDefault();
                toggleVoiceInput();
            }
            // Escape to stop speaking
            if (event.key === 'Escape' && isSpeaking) {
                speechSynthesis.cancel();
                setIsSpeaking(false);
            }
        };
        
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isListening, isSpeaking]);

    // Click outside handler for language dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (showLanguageSettings && !event.target.closest('.language-dropdown')) {
                setShowLanguageSettings(false);
            }
        };
        
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showLanguageSettings]);

    // Real-time campaign data refresh
    const refreshCampaignData = async () => {
        try {
            const username = user?.username;
            const params = username ? `?username=${encodeURIComponent(username)}` : '';
            
            const [statsResponse, trendsResponse] = await Promise.all([
                axios.get(`/api/analytics/detailed-stats${params}`),
                axios.get(`/api/analytics/performance-trends${params}`)
            ]);
            
            setCampaignData(statsResponse.data);
            
            const platformPerformance = {};
            trendsResponse.data.forEach(platform => {
                platformPerformance[platform.platform] = platform;
            });
            setPlatformStats(platformPerformance);
            
            console.log('Campaign data refreshed:', statsResponse.data);
        } catch (error) {
            console.error('Error refreshing campaign data:', error);
        }
    };

    // Auto-refresh campaign data every 30 seconds to catch new campaigns
    useEffect(() => {
        const interval = setInterval(refreshCampaignData, 30000);
        return () => clearInterval(interval);
    }, [user?.username]);

    // Auto-update keywords when campaign data changes
    useEffect(() => {
        if (campaignData && platformStats) {
            const newKeywords = extractCampaignKeywords(campaignData, platformStats);
            console.log('Campaign data updated, new keywords available:', newKeywords);
            
            // Store dynamic keywords for this session
            sessionStorage.setItem('aiAssistantDynamicKeywords', JSON.stringify(newKeywords));
        }
    }, [campaignData, platformStats]);

    // Fetch real campaign data
    useEffect(() => {
        const fetchCampaignData = async () => {
            try {
                const username = user?.username;
                const params = username ? `?username=${encodeURIComponent(username)}` : '';
                
                // Always try to fetch data regardless of hasCampaigns status
                const statsResponse = await axios.get(`/api/analytics/detailed-stats${params}`);
                console.log('Campaign data fetched:', statsResponse.data);
                setCampaignData(statsResponse.data);
                
                // Fetch platform performance data
                const trendsResponse = await axios.get(`/api/analytics/performance-trends${params}`);
                console.log('Platform stats fetched:', trendsResponse.data);
                const platformPerformance = {};
                trendsResponse.data.forEach(platform => {
                    platformPerformance[platform.platform] = platform;
                });
                setPlatformStats(platformPerformance);
                
            } catch (error) {
                console.error('Error fetching campaign data:', error);
                // Set empty data instead of failing completely
                setCampaignData({});
                setPlatformStats({});
            }
        };

        // Always try to fetch data
        fetchCampaignData();
    }, [user?.username]); // Removed hasCampaigns dependency [user?.username, hasCampaigns]);

    // Load available voices and setup language change handler
    useEffect(() => {
        const loadVoices = () => {
            const voices = speechSynthesis.getVoices();
            setAvailableVoices(voices);
            
            // Debug: Log available voices for Indian languages
            const indianLanguages = ['hi', 'ta', 'te', 'bn', 'gu', 'mr', 'kn', 'ml', 'pa'];
            console.log('Available voices for Indian languages:');
            indianLanguages.forEach(lang => {
                const matchingVoices = voices.filter(voice => 
                    voice.lang.startsWith(lang + '-') || voice.lang === lang
                );
                if (matchingVoices.length > 0) {
                    console.log(`${lang}:`, matchingVoices.map(v => `${v.name} (${v.lang})`));
                } else {
                    console.log(`${lang}: No voices available`);
                }
            });
        };
        
        loadVoices();
        speechSynthesis.onvoiceschanged = loadVoices;
        
        // Save auto-speak preference
        localStorage.setItem('aiAssistantAutoSpeak', autoSpeak.toString());
    }, [autoSpeak]);
    
    // Auto-speak AI responses
    useEffect(() => {
        if (autoSpeak && messages.length > 0) {
            const lastMessage = messages[messages.length - 1];
            if (lastMessage.isAI && !isTyping) {
                // Reduced delay for faster speech
                setTimeout(() => speakMessage(lastMessage.message), 200);
            }
        }
    }, [messages, autoSpeak, isTyping]);

    // Voice Recognition Setup
    useEffect(() => {
        if ('webkitSpeechRecognition' in window) {
            recognitionRef.current = new window.webkitSpeechRecognition();
            recognitionRef.current.continuous = false;
            recognitionRef.current.interimResults = false;
            recognitionRef.current.lang = selectedLanguage;
            
            recognitionRef.current.onresult = async (event) => {
                const transcript = event.results[0][0].transcript;
                setInputMessage(transcript);
                setIsListening(false);
                setRecordingLines([]);
                if (recordingIntervalRef.current) {
                    clearInterval(recordingIntervalRef.current);
                    recordingIntervalRef.current = null;
                }
                
                // Translate user input to English for better AI understanding
                const englishTranscript = selectedLanguage !== 'en-US' ? await translateText(transcript, 'en-US') : transcript;
                
                // Auto-send the voice message
                setTimeout(() => {
                    if (transcript.trim()) {
                        const newMessage = {
                            id: Date.now(),
                            message: transcript,
                            isAI: false,
                            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        };
                        setMessages(prev => [...prev, newMessage]);
                        setInputMessage('');
                        setIsTyping(true);
                        
                        // Process AI response with both original and translated text for better detection
                        const combinedInput = englishTranscript && englishTranscript !== transcript ? `${transcript} ${englishTranscript}` : transcript;
                        console.log('Voice input - Original:', transcript, 'English:', englishTranscript, 'Combined:', combinedInput);
                        processAIResponse(combinedInput);
                    }
                }, 100);
            };
            
            recognitionRef.current.onerror = () => {
                setIsListening(false);
                setRecordingLines([]);
                if (recordingIntervalRef.current) {
                    clearInterval(recordingIntervalRef.current);
                    recordingIntervalRef.current = null;
                }
            };
        }
    }, [selectedLanguage]); // Add selectedLanguage as dependency

    // Enhanced Text-to-Speech Function with language support
    const speakMessage = async (text) => {
        if (voiceEnabled && 'speechSynthesis' in window) {
            // Clean text from emojis and HTML entities
            const cleanText = text
                .replace(/[🎯📊💰🚀📈💡🎥🎨👥📱⏰🔥💪🎆✅🚨📉🏆👋🤖📱📈🎯💡🔮🎄📋]/g, '')
                .replace(/&#39;/g, "'");
            
            // Translate text if needed
            const translatedText = await translateText(cleanText, selectedLanguage);
            
            const utterance = new SpeechSynthesisUtterance(translatedText);
            utterance.rate = 0.9;
            utterance.pitch = 1;
            
            // Find the best matching voice for the selected language
            const langCode = selectedLanguage.split('-')[0];
            const regionCode = selectedLanguage.split('-')[1];
            
            // Priority-based voice matching
            let selectedVoice = null;
            
            // 1. Exact match (e.g., 'hi-IN' matches 'hi-IN')
            selectedVoice = availableVoices.find(voice => voice.lang === selectedLanguage);
            
            // 2. Language code with same region (e.g., 'hi-IN' for Hindi)
            if (!selectedVoice && regionCode) {
                selectedVoice = availableVoices.find(voice => 
                    voice.lang.startsWith(langCode + '-' + regionCode)
                );
            }
            
            // 3. Language code with any region (e.g., 'hi-*' for Hindi)
            if (!selectedVoice) {
                selectedVoice = availableVoices.find(voice => 
                    voice.lang.startsWith(langCode + '-')
                );
            }
            
            // 4. Just language code (e.g., 'hi' for Hindi)
            if (!selectedVoice) {
                selectedVoice = availableVoices.find(voice => voice.lang === langCode);
            }
            
            // 5. Special handling for Indian languages - try Hindi as fallback for regional languages
            if (!selectedVoice && ['ta', 'te', 'bn', 'gu', 'mr', 'kn', 'ml', 'pa'].includes(langCode)) {
                selectedVoice = availableVoices.find(voice => 
                    voice.lang.startsWith('hi-') || voice.lang === 'hi'
                );
                console.log(`No ${langCode} voice found, using Hindi voice as fallback`);
            }
            
            // Set language and voice
            if (selectedVoice) {
                utterance.lang = selectedVoice.lang; // Use the voice's actual language
                utterance.voice = selectedVoice;
                console.log(`Using voice: ${selectedVoice.name} (${selectedVoice.lang}) for ${selectedLanguage}`);
            } else {
                // Final fallback to English if no matching voice found
                console.warn(`No voice found for ${selectedLanguage}, falling back to English`);
                utterance.lang = 'en-US';
                const englishVoice = availableVoices.find(voice => 
                    voice.lang.startsWith('en-') || voice.lang === 'en'
                );
                if (englishVoice) {
                    utterance.voice = englishVoice;
                }
                // For regional languages without voice support, speak in English but inform user
                if (['ta', 'te', 'bn', 'gu', 'mr', 'kn', 'ml', 'pa'].includes(langCode)) {
                    console.log(`Speaking in English due to lack of ${SUPPORTED_LANGUAGES[selectedLanguage]?.name} voice support`);
                }
            }
            
            setIsSpeaking(true);
            utterance.onend = () => setIsSpeaking(false);
            utterance.onerror = () => {
                setIsSpeaking(false);
                console.error('Speech synthesis error');
            };
            
            // Cancel any ongoing speech before starting new one
            speechSynthesis.cancel();
            // Reduced delay for faster speech
            setTimeout(() => {
                speechSynthesis.speak(utterance);
            }, 50);
        }
    };
    
    // Language change handler
    const handleLanguageChange = async (langCode) => {
        setSelectedLanguage(langCode);
        setShowLanguageSettings(false);
        
        // Save language preference
        localStorage.setItem('aiAssistantLanguage', langCode);
        
        // Update recognition language if active
        if (recognitionRef.current) {
            recognitionRef.current.lang = langCode;
        }
        
        // Stop any ongoing speech when changing language
        if (isSpeaking) {
            speechSynthesis.cancel();
            setIsSpeaking(false);
        }
        
        // Show language change confirmation in the selected language
        const langName = SUPPORTED_LANGUAGES[langCode]?.name || langCode;
        const confirmText = `Language changed to ${langName}. I can now understand and speak in this language!`;
        const translatedConfirm = await translateText(confirmText, langCode);
        
        const confirmMessage = {
            id: Date.now(),
            message: translatedConfirm + ' 🌍',
            isAI: true,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, confirmMessage]);
    };

    // Voice Input Toggle
    const toggleVoiceInput = () => {
        if (!voiceEnabled) return; // Don't allow voice input if voice is disabled
        
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            setRecordingLines([]);
            if (recordingIntervalRef.current) {
                clearInterval(recordingIntervalRef.current);
                recordingIntervalRef.current = null;
            }
        } else {
            recognitionRef.current?.start();
            setIsListening(true);
            // Start recording animation
            recordingIntervalRef.current = setInterval(() => {
                setRecordingLines(Array.from({length: 5}, () => Math.random() * 100));
            }, 150);
        }
    };

    // Enhanced campaign-specific query detection with timeout
    const detectSpecificCampaignQuery = async (userInput, campaignData, platformStats, forceRefresh = false) => {
        const userMsg = userInput.toLowerCase();
        let allCampaigns = {};
        
        try {
            // Simple timeout wrapper
            const fetchWithTimeout = (promise, timeout = 5000) => {
                return Promise.race([
                    promise,
                    new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), timeout))
                ]);
            };
            
            // Check cache first
            const cacheKey = `campaigns_${user?.username || 'default'}`;
            const cachedData = sessionStorage.getItem(cacheKey);
            
            if (!forceRefresh && cachedData) {
                allCampaigns = JSON.parse(cachedData);
            } else {
                // Fetch with timeout
                const platforms = ['Facebook', 'Instagram', 'Twitter', 'Google Ads', 'Email'];
                const promises = platforms.map(platform => 
                    fetchWithTimeout(
                        axios.get(`/api/platform-data/${platform}?username=${user?.username || ''}`)
                    ).catch(err => ({ data: { campaigns: {} } }))
                );
                
                const responses = await Promise.all(promises);
                
                responses.forEach((response, index) => {
                    const platform = platforms[index];
                    const platformData = response.data;
                    
                    if (platformData.campaigns) {
                        Object.entries(platformData.campaigns).forEach(([campaignId, campaign]) => {
                            if (campaign.username === user?.username || !user?.username) {
                                const campaignKey = campaign.name.toLowerCase();
                                
                                // If campaign exists on multiple platforms, create array
                                if (!allCampaigns[campaignKey]) {
                                    allCampaigns[campaignKey] = [];
                                }
                                
                                allCampaigns[campaignKey].push({
                                    ...campaign,
                                    platform: platform, // Ensure platform is set from API endpoint
                                    campaignId: campaignId
                                });
                            }
                        });
                    }
                });
                
                sessionStorage.setItem(cacheKey, JSON.stringify(allCampaigns));
            }
        } catch (error) {
            console.error('Error fetching campaigns:', error);
            return { isSpecificQuery: false, allCampaigns: {} };
        }
        
        // Simple campaign matching with better logic
        const mentionedCampaign = Object.keys(allCampaigns).find(name => {
            const nameWords = name.toLowerCase().split(' ').filter(w => w.length > 2);
            const userWords = userMsg.toLowerCase().split(' ').filter(w => w.length > 2);
            
            // Check if at least 2 words match for multi-word campaigns
            const matchCount = nameWords.filter(nw => 
                userWords.some(uw => uw === nw || nw.includes(uw) || uw.includes(nw))
            ).length;
            
            return matchCount >= Math.min(2, nameWords.length) || 
                   userMsg.toLowerCase().includes(name.toLowerCase());
        });
        
        console.log('Campaign search debug:');
        console.log('User input:', userMsg);
        console.log('Available campaigns:', Object.keys(allCampaigns));
        console.log('Matched campaign:', mentionedCampaign);
        
        const mentionedPlatform = Object.keys(platformStats || {}).find(platform => 
            userMsg.includes(platform.toLowerCase())
        );
        
        return {
            specificCampaign: mentionedCampaign,
            campaignData: mentionedCampaign ? allCampaigns[mentionedCampaign] : null,
            specificPlatform: mentionedPlatform,
            isSpecificQuery: !!(mentionedCampaign || mentionedPlatform),
            allCampaigns: allCampaigns
        };
    };

    // Dynamic keyword extraction from campaign data
    const extractCampaignKeywords = (campaignData, platformStats) => {
        const dynamicKeywords = new Set();
        
        // Add platform names as keywords
        if (platformStats) {
            Object.keys(platformStats).forEach(platform => {
                dynamicKeywords.add(platform.toLowerCase());
                dynamicKeywords.add(platform.toLowerCase().replace(' ', ''));
            });
        }
        
        // Add campaign-specific terms based on data
        if (campaignData) {
            // Add location-based keywords
            if (campaignData.location_breakdown) {
                Object.keys(campaignData.location_breakdown).forEach(location => {
                    dynamicKeywords.add(location.toLowerCase());
                });
            }
            
            // Add performance-based keywords
            const totalROI = campaignData.total_roi || 0;
            if (totalROI > 200) {
                dynamicKeywords.add('high performing');
                dynamicKeywords.add('successful');
            } else if (totalROI < 100) {
                dynamicKeywords.add('underperforming');
                dynamicKeywords.add('needs improvement');
            }
        }
        
        return Array.from(dynamicKeywords);
    };

    const processAIResponse = async (userInput) => {
        // Faster response time
        setTimeout(async () => {
            let aiResponse = "";
            const userMsg = userInput.toLowerCase().trim();
            
            // Handle only specific greetings
            const isSpecificGreeting = userMsg === 'hi' || userMsg === 'hello' || userMsg === 'hey' || userMsg === 'lets discuss' || userMsg === "let's discuss";
            
            if (isSpecificGreeting) {
                const greetingResponses = [
                    "Hello! I'm your AI Marketing Assistant. How can I help you optimize your campaigns today?",
                    "Hi there! Ready to boost your marketing performance. What would you like to discuss?",
                    "Hey! I'm here to help maximize your ROI. How can I assist you?",
                    "Great to connect! I can help with campaign analysis and optimization. What's on your mind?"
                ];
                aiResponse = greetingResponses[Math.floor(Math.random() * greetingResponses.length)];
            } else {
                // ALWAYS analyze campaign data for all other queries
                const analyzeCampaignData = () => {
                    console.log('=== ENHANCED CAMPAIGN ANALYSIS START ===');
                    console.log('Campaign data:', campaignData);
                    console.log('Platform stats:', platformStats);
                    
                    const getBestPerformingPlatform = () => {
                        if (!platformStats || Object.keys(platformStats).length === 0) return null;
                        let bestPlatform = null;
                        let bestROI = -Infinity;
                        Object.entries(platformStats).forEach(([platform, stats]) => {
                            if (stats.roi > bestROI) {
                                bestROI = stats.roi;
                                bestPlatform = platform;
                            }
                        });
                        return bestPlatform;
                    };
                    
                    const getWorstPerformingPlatform = () => {
                        if (!platformStats || Object.keys(platformStats).length === 0) return null;
                        let worstPlatform = null;
                        let worstROI = Infinity;
                        Object.entries(platformStats).forEach(([platform, stats]) => {
                            if (stats.roi < worstROI) {
                                worstROI = stats.roi;
                                worstPlatform = platform;
                            }
                        });
                        return worstPlatform;
                    };
                    
                    const getHighestConvertingPlatform = () => {
                        if (!platformStats || Object.keys(platformStats).length === 0) return null;
                        let bestPlatform = null;
                        let bestConversions = -1;
                        Object.entries(platformStats).forEach(([platform, stats]) => {
                            if (stats.conversions > bestConversions) {
                                bestConversions = stats.conversions;
                                bestPlatform = platform;
                            }
                        });
                        return bestPlatform;
                    };
                    
                    const getLowestCostPlatform = () => {
                        if (!platformStats || Object.keys(platformStats).length === 0) return null;
                        let bestPlatform = null;
                        let lowestCost = Infinity;
                        Object.entries(platformStats).forEach(([platform, stats]) => {
                            if (stats.cost < lowestCost) {
                                lowestCost = stats.cost;
                                bestPlatform = platform;
                            }
                        });
                        return bestPlatform;
                    };
                    
                    const getRealMetrics = () => {
                        if (!campaignData) {
                            return { totalImpressions: 'No data', totalClicks: 'No data', totalConversions: 'No data', avgROI: 'No data' };
                        }
                        
                        const impressions = campaignData.total_impressions || campaignData.impressions || campaignData.totalImpressions || 0;
                        const clicks = campaignData.total_clicks || campaignData.clicks || campaignData.totalClicks || 0;
                        const conversions = campaignData.total_conversions || campaignData.conversions || campaignData.totalConversions || 0;
                        const roi = campaignData.total_roi || campaignData.roi || campaignData.totalROI || 0;
                        
                        return {
                            totalImpressions: impressions > 0 ? impressions.toLocaleString() : '0',
                            totalClicks: clicks > 0 ? clicks.toLocaleString() : '0',
                            totalConversions: conversions > 0 ? conversions.toLocaleString() : '0',
                            avgROI: roi > 0 ? `${roi}%` : '0%'
                        };
                    };
                    
                    const bestPlatform = getBestPerformingPlatform();
                    const worstPlatform = getWorstPerformingPlatform();
                    const highestConvertingPlatform = getHighestConvertingPlatform();
                    const lowestCostPlatform = getLowestCostPlatform();
                    const metrics = getRealMetrics();
                    const bestStats = bestPlatform ? platformStats[bestPlatform] : null;
                    const worstStats = worstPlatform ? platformStats[worstPlatform] : null;
                    
                    console.log('Enhanced Analysis results:');
                    console.log('- Best ROI:', bestPlatform, bestStats);
                    console.log('- Worst ROI:', worstPlatform, worstStats);
                    console.log('- Highest Converting:', highestConvertingPlatform);
                    console.log('- Lowest Cost:', lowestCostPlatform);
                    console.log('=== ENHANCED CAMPAIGN ANALYSIS END ===');
                    
                    return { 
                        bestPlatform, 
                        worstPlatform, 
                        highestConvertingPlatform,
                        lowestCostPlatform,
                        metrics, 
                        bestStats, 
                        worstStats, 
                        hasData: bestPlatform && worstPlatform 
                    };
                };
                
                // Always run campaign analysis first
                const analysis = analyzeCampaignData();
                const { bestPlatform, worstPlatform, highestConvertingPlatform, lowestCostPlatform, metrics, bestStats, worstStats, hasData } = analysis;
                
                // Detect specific campaign/platform queries (always try fresh data for campaign queries)
                let specificQuery = await detectSpecificCampaignQuery(userInput, campaignData, platformStats, true);
                console.log('Specific query detection:', specificQuery);
                
                // MASSIVELY EXPANDED keyword detection for comprehensive campaign queries
                const keywordCategories = {
                    // Platform performance keywords
                    platformPerformance: ['platform', 'channel', 'facebook', 'instagram', 'google', 'twitter', 'email', 'social', 'ads', 'which platform', 'what platform', 'best platform', 'top platform', 'platform comparison'],
                    
                    // Loss/Problem keywords
                    lossKeywords: ['loss', 'losing', 'worst', 'bad', 'poor', 'underperform', 'causing', 'problem', 'issue', 'failing', 'decline', 'drop', 'decrease', 'negative', 'low performance', 'not working', 'waste', 'wasting'],
                    
                    // Profit/Success keywords
                    profitKeywords: ['profit', 'best', 'top', 'good', 'great', 'excellent', 'making money', 'profitable', 'successful', 'winning', 'high performance', 'performing well', 'effective', 'efficient', 'revenue', 'earning'],
                    
                    // Optimization keywords
                    optimizationKeywords: ['optimize', 'improve', 'better', 'enhance', 'boost', 'increase', 'maximize', 'upgrade', 'fix', 'adjust', 'tune', 'refine', 'perfect', 'scale', 'grow', 'strategies', 'strategy', 'technique', 'techniques', 'tips', 'recommendations', 'suggestions'],
                    
                    // Budget/Cost keywords
                    budgetKeywords: ['budget', 'money', 'cost', 'spend', 'spending', 'expensive', 'cheap', 'price', 'pricing', 'allocation', 'reallocate', 'redistribute', 'investment', 'financial'],
                    
                    // Performance metrics keywords
                    metricsKeywords: ['stats', 'statistics', 'performance', 'metrics', 'data', 'numbers', 'results', 'analytics', 'report', 'kpi', 'roi', 'roas', 'ctr', 'cpc', 'cpm', 'conversion', 'clicks', 'impressions'],
                    
                    // Campaign specific keywords
                    campaignKeywords: ['campaign', 'campaigns', 'ad', 'ads', 'advertisement', 'marketing', 'promotion', 'strategy', 'tactics', 'approach'],
                    
                    // Audience keywords
                    audienceKeywords: ['audience', 'target', 'targeting', 'demographic', 'segment', 'users', 'customers', 'people', 'reach', 'engagement'],
                    
                    // Comparison keywords
                    comparisonKeywords: ['compare', 'comparison', 'vs', 'versus', 'against', 'between', 'difference', 'better than', 'worse than', 'rank', 'ranking'],
                    
                    // Time-based keywords
                    timeKeywords: ['today', 'yesterday', 'week', 'month', 'quarter', 'year', 'recent', 'latest', 'current', 'now', 'trend', 'trending'],
                    
                    // Action keywords
                    actionKeywords: ['start', 'stop', 'pause', 'resume', 'launch', 'create', 'delete', 'modify', 'change', 'update', 'switch'],
                    
                    // Creative keywords
                    creativeKeywords: ['creative', 'ad copy', 'image', 'video', 'content', 'design', 'visual', 'text', 'headline', 'description'],
                    
                    // Geographic keywords
                    geoKeywords: ['location', 'country', 'region', 'city', 'local', 'global', 'international', 'geographic', 'geo', 'area']
                };
                
                // Add dynamic keywords from current campaign data
                const dynamicKeywords = extractCampaignKeywords(campaignData, platformStats);
                console.log('Dynamic keywords extracted:', dynamicKeywords);
                
                // Merge dynamic keywords with static ones
                keywordCategories.platformPerformance.push(...dynamicKeywords.filter(k => platformStats && Object.keys(platformStats).some(p => p.toLowerCase().includes(k))));
                keywordCategories.geoKeywords.push(...dynamicKeywords.filter(k => k.includes('location') || k.includes('region')));
                
                // Enhanced keyword matching function
                const matchesKeywords = (keywords) => {
                    return keywords.some(keyword => userMsg.includes(keyword));
                };
                
                // Determine query type with expanded detection
                const isLossQuestion = matchesKeywords(keywordCategories.lossKeywords);
                const isProfitQuestion = matchesKeywords(keywordCategories.profitKeywords);
                const isOptimizationQuestion = matchesKeywords(keywordCategories.optimizationKeywords);
                const isBudgetQuestion = matchesKeywords(keywordCategories.budgetKeywords);
                const isMetricsQuestion = matchesKeywords(keywordCategories.metricsKeywords);
                const isPlatformQuestion = matchesKeywords(keywordCategories.platformPerformance);
                const isComparisonQuestion = matchesKeywords(keywordCategories.comparisonKeywords);
                const isAudienceQuestion = matchesKeywords(keywordCategories.audienceKeywords);
                const isCreativeQuestion = matchesKeywords(keywordCategories.creativeKeywords);
                const isGeoQuestion = matchesKeywords(keywordCategories.geoKeywords);
                
                // Specific best queries
                const isBestCampaignQuery = (userMsg.includes('best') || userMsg.includes('top')) && 
                                          (userMsg.includes('campaign') || userMsg.includes('campaigns'));
                const isBestPlatformQuery = (userMsg.includes('best') || userMsg.includes('top')) && 
                                          (userMsg.includes('platform') || userMsg.includes('channel'));
                const isBestCampaignOnPlatformQuery = isBestCampaignQuery && 
                                                     (userMsg.includes('of') || userMsg.includes('on') || userMsg.includes('in')) &&
                                                     (userMsg.includes('facebook') || userMsg.includes('instagram') || 
                                                      userMsg.includes('google') || userMsg.includes('twitter') || userMsg.includes('email'));
                
                console.log('Enhanced Question Analysis:');
                console.log('- Loss:', isLossQuestion, '- Profit:', isProfitQuestion, '- Optimization:', isOptimizationQuestion);
                console.log('- Budget:', isBudgetQuestion, '- Metrics:', isMetricsQuestion, '- Platform:', isPlatformQuestion);
                console.log('- Comparison:', isComparisonQuestion, '- Audience:', isAudienceQuestion);
                console.log('- Creative:', isCreativeQuestion, '- Geographic:', isGeoQuestion);
                console.log('- Best Campaign Query:', isBestCampaignQuery, '- Best Platform Query:', isBestPlatformQuery);
                console.log('- Best Campaign on Platform Query:', isBestCampaignOnPlatformQuery);
                console.log('- Has campaign data:', hasData);
                
                // ALWAYS prioritize campaign data analysis for ALL questions
                if (hasData) {
                    // Handle specific campaign queries first
                    if (specificQuery.isSpecificQuery && specificQuery.specificCampaign && specificQuery.campaignData) {
                        const campaigns = Array.isArray(specificQuery.campaignData) ? specificQuery.campaignData : [specificQuery.campaignData];
                        
                        if (campaigns.length === 1) {
                            // Single platform campaign
                            const campaign = campaigns[0];
                            const metrics = campaign.metrics;
                            
                            if (isPlatformQuestion || userMsg.includes('platform') || userMsg.includes('best')) {
                                aiResponse = `${campaign.name} campaign runs only on ${campaign.platform} with ${metrics.roi}% ROI, ${metrics.clicks.toLocaleString()} clicks, ${metrics.conversions} conversions. This is the only platform for this campaign.`;
                            } else {
                                aiResponse = `${campaign.name} campaign on ${campaign.platform}: ${metrics.roi}% ROI, ${metrics.clicks.toLocaleString()} clicks, ${metrics.conversions} conversions, ₹${metrics.cost.toLocaleString()} cost. CTR: ${metrics.ctr}%, Conversion Rate: ${metrics.conversion_rate}%.`;
                            }
                        } else {
                            // Multi-platform campaign
                            const bestCampaign = campaigns.reduce((best, current) => 
                                current.metrics.roi > best.metrics.roi ? current : best
                            );
                            const worstCampaign = campaigns.reduce((worst, current) => 
                                current.metrics.roi < worst.metrics.roi ? current : worst
                            );
                            
                            if (isPlatformQuestion || userMsg.includes('platform') || userMsg.includes('best')) {
                                const platformPerf = campaigns.map(c => `${c.platform}: ${c.metrics.roi}% ROI`).join(', ');
                                aiResponse = `${bestCampaign.name} campaign runs on multiple platforms. Performance: ${platformPerf}. Best performing platform: ${bestCampaign.platform} with ${bestCampaign.metrics.roi}% ROI.`;
                            } else if (isOptimizationQuestion) {
                                const improvement = Math.round((bestCampaign.metrics.roi - worstCampaign.metrics.roi) * 0.3);
                                aiResponse = `${bestCampaign.name} optimization: Move 40% budget from ${worstCampaign.platform} (${worstCampaign.metrics.roi}% ROI) to ${bestCampaign.platform} (${bestCampaign.metrics.roi}% ROI). Improve ${worstCampaign.platform} targeting and creatives. Expected improvement: +${improvement}% ROI.`;
                            } else {
                                const totalClicks = campaigns.reduce((sum, c) => sum + c.metrics.clicks, 0);
                                const totalConversions = campaigns.reduce((sum, c) => sum + c.metrics.conversions, 0);
                                aiResponse = `${bestCampaign.name} campaign across ${campaigns.length} platforms: ${totalClicks.toLocaleString()} total clicks, ${totalConversions} total conversions. Best: ${bestCampaign.platform} (${bestCampaign.metrics.roi}% ROI).`;
                            }
                        }
                    } else if (isBestCampaignOnPlatformQuery && specificQuery.allCampaigns) {
                        // Extract platform from user query
                        const queryPlatform = userMsg.includes('facebook') ? 'Facebook' :
                                            userMsg.includes('instagram') ? 'Instagram' :
                                            userMsg.includes('google') ? 'Google Ads' :
                                            userMsg.includes('twitter') ? 'Twitter' :
                                            userMsg.includes('email') ? 'Email' : null;
                        
                        // Find best campaign on the specified platform
                        let bestCampaign = null;
                        let bestROI = -1;
                        
                        try {
                            for (const [name, campaigns] of Object.entries(specificQuery.allCampaigns)) {
                                const campaignArray = Array.isArray(campaigns) ? campaigns : [campaigns];
                                for (const campaign of campaignArray) {
                                    // Debug logging
                                    console.log(`Checking campaign: ${campaign.name}, platform: ${campaign.platform}, queryPlatform: ${queryPlatform}`);
                                    if (campaign.platform === queryPlatform && campaign.metrics && campaign.metrics.roi > bestROI) {
                                        bestROI = campaign.metrics.roi;
                                        bestCampaign = campaign;
                                        console.log(`New best campaign found: ${campaign.name} with ${campaign.metrics.roi}% ROI`);
                                    }
                                }
                            }
                        } catch (error) {
                            console.error('Error finding best campaign on platform:', error);
                        }
                        
                        if (bestCampaign) {
                            aiResponse = `Best performing campaign on ${queryPlatform}: ${bestCampaign.name} with ${bestCampaign.metrics.roi}% ROI, ${bestCampaign.metrics.clicks.toLocaleString()} clicks, ${bestCampaign.metrics.conversions} conversions.`;
                        } else {
                            aiResponse = `No campaigns found on ${queryPlatform}. Based on your overall data, ${bestPlatform} campaigns are performing best with ${bestStats.roi}% average ROI.`;
                        }
                    } else if (isBestCampaignQuery && specificQuery.allCampaigns) {
                        // Find best campaign across all campaigns
                        let bestCampaign = null;
                        let bestROI = -1;
                        
                        try {
                            for (const [name, campaigns] of Object.entries(specificQuery.allCampaigns)) {
                                const campaignArray = Array.isArray(campaigns) ? campaigns : [campaigns];
                                for (const campaign of campaignArray) {
                                    if (campaign.metrics && campaign.metrics.roi > bestROI) {
                                        bestROI = campaign.metrics.roi;
                                        bestCampaign = campaign;
                                    }
                                }
                            }
                        } catch (error) {
                            console.error('Error finding best campaign:', error);
                        }
                        
                        if (bestCampaign) {
                            aiResponse = `Best performing campaign: ${bestCampaign.name} on ${bestCampaign.platform} with ${bestCampaign.metrics.roi}% ROI, ${bestCampaign.metrics.clicks.toLocaleString()} clicks, ${bestCampaign.metrics.conversions} conversions.`;
                        } else {
                            aiResponse = `Based on your data, ${bestPlatform} campaigns are performing best with ${bestStats.roi}% average ROI.`;
                        }
                    } else if (isBestPlatformQuery) {
                        const performanceDiff = worstStats.roi > 0 ? Math.round(((bestStats.roi - worstStats.roi) / worstStats.roi) * 100) : Math.round(bestStats.roi);
                        aiResponse = `Best performing platform: ${bestPlatform} with ${bestStats.roi}% ROI, ${bestStats.clicks?.toLocaleString() || '0'} clicks, ${bestStats.conversions?.toLocaleString() || '0'} conversions. It outperforms ${worstPlatform} by ${performanceDiff}%. Focus your budget on ${bestPlatform} for maximum returns.`;
                    } else if (specificQuery.isSpecificQuery && specificQuery.specificPlatform) {
                        const platformData = platformStats[specificQuery.specificPlatform];
                        if (platformData) {
                            aiResponse = `${specificQuery.specificPlatform} performance: ${platformData.roi}% ROI, ${platformData.clicks?.toLocaleString() || '0'} clicks, ${platformData.conversions?.toLocaleString() || '0'} conversions, ₹${platformData.cost?.toLocaleString() || '0'} cost. ${platformData.roi > (bestStats?.roi || 0) ? 'This is your top-performing platform!' : platformData.roi < (worstStats?.roi || Infinity) ? 'This platform needs optimization.' : 'This platform is performing moderately.'}`;
                        } else {
                            aiResponse = `I don't have specific data for ${specificQuery.specificPlatform} campaigns. However, based on your overall data, ${bestPlatform} is performing best with ${bestStats.roi}% ROI.`;
                        }
                    } else if (isLossQuestion) {
                        aiResponse = `Based on your campaign analysis: ${worstPlatform} is causing losses with ${worstStats.roi}% ROI (${worstStats.clicks?.toLocaleString() || '0'} clicks, ${worstStats.conversions?.toLocaleString() || '0'} conversions). In contrast, ${bestPlatform} is profitable with ${bestStats.roi}% ROI. I recommend reducing ${worstPlatform} budget by 50% and reallocating it to ${bestPlatform} for better returns.`;
                    } else if (isProfitQuestion || isPlatformQuestion) {
                        const performanceDiff = worstStats.roi > 0 ? Math.round(((bestStats.roi - worstStats.roi) / worstStats.roi) * 100) : Math.round(bestStats.roi);
                        aiResponse = `${bestPlatform} is your most profitable platform with ${bestStats.roi}% ROI (${bestStats.clicks?.toLocaleString() || '0'} clicks, ${bestStats.conversions?.toLocaleString() || '0'} conversions). It performs ${performanceDiff}% better than ${worstPlatform} (${worstStats.roi}% ROI). Focus more budget on ${bestPlatform} to maximize profits.`;
                    } else if (isMetricsQuestion) {
                        aiResponse = `Your campaign performance: Total impressions ${metrics.totalImpressions}, clicks ${metrics.totalClicks}, conversions ${metrics.totalConversions}, average ROI ${metrics.avgROI}. ${bestPlatform} leads with ${bestStats.roi}% ROI while ${worstPlatform} has ${worstStats.roi}% ROI.`;
                    } else if (isOptimizationQuestion) {
                        const roiDiff = bestStats.roi - worstStats.roi;
                        const potentialIncrease = Math.round(roiDiff * 0.3);
                        const bestCTR = Object.values(platformStats).reduce((max, p) => p.ctr > max ? p.ctr : max, 0);
                        const avgConversionRate = Object.values(platformStats).reduce((sum, p) => sum + (p.conversion_rate || 0), 0) / Object.keys(platformStats).length;
                        
                        aiResponse = `Optimization strategies based on your data: 1) Reallocate 30% budget from ${worstPlatform} (${worstStats.roi}% ROI) to ${bestPlatform} (${bestStats.roi}% ROI) for +${potentialIncrease}% ROI boost. 2) Improve ${worstPlatform} targeting - current CTR ${worstStats.ctr || 0}% vs best ${bestCTR}%. 3) A/B test creatives on underperforming platforms. 4) Scale ${bestPlatform} with lookalike audiences. Expected overall improvement: +${potentialIncrease + 5}% ROI.`;
                    } else if (isBudgetQuestion) {
                        const totalCost = campaignData?.total_cost || campaignData?.cost || campaignData?.totalCost || 0;
                        aiResponse = `Current total cost: ${totalCost > 0 ? '₹' + totalCost.toLocaleString() : 'Data not available'}. Best investment: ${bestPlatform} with ${bestStats.roi}% ROI. Worst investment: ${worstPlatform} with ${worstStats.roi}% ROI. Reallocate budget from ${worstPlatform} to ${bestPlatform} for better returns.`;
                    } else if (isComparisonQuestion) {
                        const platforms = Object.keys(platformStats);
                        if (platforms.length >= 2) {
                            const comparison = platforms.map(p => `${p}: ${platformStats[p].roi}% ROI, ${platformStats[p].conversions || 0} conversions`).join('; ');
                            aiResponse = `Platform comparison: ${comparison}. ${bestPlatform} is your top performer while ${worstPlatform} needs optimization.`;
                        } else {
                            aiResponse = `${bestPlatform} is performing with ${bestStats.roi}% ROI and ${bestStats.conversions || 0} conversions. Consider expanding to additional platforms for comparison.`;
                        }
                    } else if (isAudienceQuestion) {
                        aiResponse = `Your ${bestPlatform} campaigns are performing best with ${bestStats.roi}% ROI. Focus on expanding similar audience segments on ${bestPlatform} and test these audiences on ${worstPlatform} to improve its ${worstStats.roi}% ROI performance.`;
                    } else if (isCreativeQuestion) {
                        aiResponse = `Based on performance data, ${bestPlatform} creatives are generating ${bestStats.roi}% ROI vs ${worstPlatform}'s ${worstStats.roi}% ROI. Analyze your top-performing ${bestPlatform} creatives and adapt similar styles for ${worstPlatform} campaigns.`;
                    } else if (isGeoQuestion) {
                        const locationData = campaignData?.location_breakdown || {};
                        const topLocation = Object.keys(locationData).length > 0 ? Object.keys(locationData)[0] : 'your target regions';
                        aiResponse = `Geographic analysis shows ${bestPlatform} performing best with ${bestStats.roi}% ROI. Consider expanding ${bestPlatform} campaigns in ${topLocation} and reducing ${worstPlatform} presence in underperforming regions.`;
                    } else {
                        // Default comprehensive response with campaign data
                        const responses = [
                            `Based on your campaign analysis: ${bestPlatform} is your most profitable platform with ${bestStats.roi}% ROI (${bestStats.clicks?.toLocaleString() || '0'} clicks, ${bestStats.conversions?.toLocaleString() || '0'} conversions). ${worstPlatform} is underperforming with ${worstStats.roi}% ROI. I recommend focusing more budget on ${bestPlatform}.`,
                            `Your campaign data shows ${bestPlatform} generating ${bestStats.roi}% ROI while ${worstPlatform} only achieves ${worstStats.roi}% ROI. Consider reallocating 40% of ${worstPlatform} budget to ${bestPlatform} for better returns.`,
                            `Campaign performance analysis: ${bestPlatform} leads with ${bestStats.roi}% ROI and ${bestStats.conversions || 0} conversions. ${worstPlatform} needs optimization with ${worstStats.roi}% ROI. Shift budget from ${worstPlatform} to ${bestPlatform} for improved results.`
                        ];
                        aiResponse = responses[Math.floor(Math.random() * responses.length)];
                    }
                } else {
                    // No campaign data available - provide enhanced general advice based on query type
                    console.log('No campaign data available, providing enhanced general advice');
                    if (isLossQuestion) {
                        const lossAdvice = [
                            `To identify loss-making platforms, look for: 1) High cost-per-click with low conversions 2) Low engagement rates 3) Poor audience targeting 4) High bounce rates. I recommend analyzing your cost-per-acquisition and return-on-ad-spend for each platform.`,
                            `Common causes of campaign losses: 1) Broad targeting without audience refinement 2) Outdated ad creatives 3) Wrong bidding strategies 4) Poor landing page experience. Focus on platforms with proven ROI like Facebook and Google Ads.`
                        ];
                        aiResponse = lossAdvice[Math.floor(Math.random() * lossAdvice.length)];
                    } else if (isProfitQuestion || isPlatformQuestion) {
                        const profitAdvice = [
                            `Most profitable platforms typically have: 1) High conversion rates 2) Low cost-per-acquisition 3) Strong audience engagement 4) Good return-on-ad-spend. Facebook and Google Ads often provide highest ROI for most businesses, while Instagram works well for visual products.`,
                            `Top-performing platforms usually show: 1) CTR above 2% 2) Conversion rates above 3% 3) ROAS above 4:1 4) Low CPC relative to industry. Consider testing Facebook, Instagram, and Google Ads for optimal results.`
                        ];
                        aiResponse = profitAdvice[Math.floor(Math.random() * profitAdvice.length)];
                    } else if (isOptimizationQuestion) {
                        const optimizationTips = [
                            `Data-driven optimization strategies: 1) Focus budget on platforms with CTR >2% and conversion rate >3% 2) A/B test headlines - winning variants can improve CTR by 25% 3) Use retargeting for 40% higher conversion rates 4) Optimize for mobile (70% of traffic) 5) Test video content - 2.3x higher engagement than static ads.`,
                            `Advanced optimization techniques: 1) Implement lookalike audiences based on top 10% customers 2) Use dynamic product ads for 35% better ROAS 3) Schedule ads during peak hours (typically 6-9 PM) 4) Exclude low-performing demographics 5) Use urgency in ad copy for 15% conversion boost.`
                        ];
                        aiResponse = optimizationTips[Math.floor(Math.random() * optimizationTips.length)];
                    } else if (isBudgetQuestion) {
                        aiResponse = `Budget optimization tips: 1) Start with 80/20 rule - 80% on proven platforms, 20% on testing 2) Allocate more budget to high-converting time slots 3) Use automated bidding for efficiency 4) Set daily caps to control spending 5) Monitor cost-per-acquisition closely and adjust accordingly.`;
                    } else if (isMetricsQuestion) {
                        aiResponse = `Key metrics to track: 1) ROI/ROAS (target 4:1 or higher) 2) Cost-per-click (varies by industry) 3) Click-through rate (aim for 2%+) 4) Conversion rate (target 3%+) 5) Customer lifetime value 6) Cost-per-acquisition. Use Google Analytics and platform insights for comprehensive tracking.`;
                    } else if (isComparisonQuestion) {
                        aiResponse = `Platform comparison framework: 1) Facebook: Great for detailed targeting, visual content 2) Google Ads: High intent traffic, search-based 3) Instagram: Visual products, younger demographics 4) LinkedIn: B2B, professional services 5) Twitter: Real-time engagement, news-related content. Test each with small budgets first.`;
                    } else if (isAudienceQuestion) {
                        aiResponse = `Audience optimization strategies: 1) Create detailed buyer personas 2) Use lookalike audiences based on your best customers 3) Test different age groups and interests 4) Exclude irrelevant audiences 5) Use retargeting for website visitors 6) Analyze audience insights regularly and refine targeting.`;
                    } else if (isCreativeQuestion) {
                        aiResponse = `Creative optimization tips: 1) Use high-quality, relevant images 2) Test video vs static content 3) Keep text minimal on images 4) Use strong, action-oriented headlines 5) Include clear call-to-action buttons 6) A/B test different creative variations 7) Ensure mobile-friendly designs.`;
                    } else if (isGeoQuestion) {
                        aiResponse = `Geographic targeting strategies: 1) Start with your primary market 2) Analyze location performance data 3) Adjust bids based on regional performance 4) Consider time zones for ad scheduling 5) Test different regions with separate campaigns 6) Use location-specific ad copy and offers.`;
                    } else {
                        aiResponse = `For effective campaign optimization: 1) Focus on high-converting platforms like Facebook and Google Ads 2) Use A/B testing for headlines and visuals 3) Target specific audience segments 4) Optimize for mobile devices 5) Track and analyze your ROI regularly 6) Implement retargeting campaigns 7) Use compelling call-to-action buttons.`;
                    }
                }
            }
            
            // Translate the response to selected language
            const translatedResponse = await translateText(aiResponse, selectedLanguage);
            
            const aiMessage = {
                id: Date.now(),
                message: translatedResponse,
                isAI: true,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => [...prev, aiMessage]);
            setIsTyping(false);
        }, 300);
    };

    const sendMessage = async () => {
        if (!inputMessage.trim()) return;
        
        const newMessage = {
            id: Date.now(),
            message: inputMessage,
            isAI: false,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        
        setMessages(prev => [...prev, newMessage]);
        const currentInput = inputMessage;
        setInputMessage('');
        setIsTyping(true);
        
        // Translate user input to English for better AI understanding (same as voice input)
        const englishInput = selectedLanguage !== 'en-US' ? await translateText(currentInput, 'en-US') : currentInput;
        // Process with both original and translated text for better detection (same as voice input)
        const combinedInput = englishInput && englishInput !== currentInput ? `${currentInput} ${englishInput}` : currentInput;
        console.log('Text input - Original:', currentInput, 'English:', englishInput, 'Combined:', combinedInput);
        processAIResponse(combinedInput);
    };

    // Download Report Function with Conversations, Trending Alerts, and Smart Recommendations
    const downloadReport = () => {
        const reportContent = {
            title: "AI Marketing Assistant - Campaign Analysis Report",
            generatedAt: new Date().toLocaleString(),
            conversations: messages.filter(msg => msg.message && msg.message.trim()),
            trendingAlerts: [
                { type: "Hot Trend", message: "Short-form video content is trending +180% in your industry!" },
                { type: "Market Update", message: "Instagram Reels engagement up 45% this week" },
                { type: "Opportunity", message: "User-generated content campaigns trending" }
            ],
            smartRecommendations: [
                {
                    title: "Reallocate Budget",
                    description: "Instagram ads are outperforming other platforms. Recommend shifting budget from underperforming platforms for better ROI.",
                    impact: "15%"
                },
                {
                    title: "Video Content Priority",
                    description: "Video ads are generating 2.3x higher engagement. Consider increasing video ad spend by 30%.",
                    impact: "23%"
                },
                {
                    title: "Lookalike Expansion",
                    description: "Current lookalike audiences show strong performance. Expanding to 2% lookalike could increase reach by 40%.",
                    impact: "12%"
                }
            ],
            recommendations: [
                "Reallocate Rs.500 from Facebook to Instagram for 15% ROI increase",
                "Increase video content by 30% for 23% engagement boost",
                "Expand lookalike audiences to 2% for 40% reach increase"
            ],
            performanceMetrics: {
                currentROI: "180%",
                projectedROI: "225%",
                monthlySavings: "Rs.900",
                annualProjection: "Rs.10,800"
            },
            competitorAnalysis: {
                ctr: "3.2% vs 2.1% (Industry)",
                cpc: "Rs.1.45 vs Rs.1.89 (Industry)",
                roas: "4.2x vs 3.1x (Industry)",
                ranking: "Outperforming 78% of competitors"
            }
        };
        
        // Create PDF content using jsPDF
        const { jsPDF } = window.jspdf || {};
        
        if (!jsPDF) {
            // Fallback: Load jsPDF dynamically
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
            script.onload = () => {
                generatePDF();
            };
            document.head.appendChild(script);
        } else {
            generatePDF();
        }
        
        function generatePDF() {
            const doc = new window.jspdf.jsPDF();
            
            // Header
            doc.setFontSize(20);
            doc.setTextColor(79, 70, 229); // Indigo color
            doc.text('AI Marketing Assistant', 20, 30);
            doc.setFontSize(16);
            doc.text('Campaign Analysis Report', 20, 40);
            
            doc.setFontSize(10);
            doc.setTextColor(107, 114, 128); // Gray color
            doc.text(`Generated: ${reportContent.generatedAt}`, 20, 50);
            
            // Line separator
            doc.setDrawColor(79, 70, 229);
            doc.line(20, 55, 190, 55);
            
            let yPos = 70;
            
            // Key Recommendations
            doc.setFontSize(14);
            doc.setTextColor(79, 70, 229);
            doc.text('Key Recommendations', 20, yPos);
            yPos += 10;
            
            doc.setFontSize(10);
            doc.setTextColor(51, 51, 51);
            reportContent.recommendations.forEach((rec, index) => {
                doc.text(`${index + 1}. ${rec}`, 25, yPos);
                yPos += 8;
            });
            
            yPos += 10;
            
            // Performance Metrics
            doc.setFontSize(14);
            doc.setTextColor(79, 70, 229);
            doc.text('Performance Metrics', 20, yPos);
            yPos += 15;
            
            doc.setFontSize(10);
            doc.setTextColor(51, 51, 51);
            doc.text(`Current ROI: ${reportContent.performanceMetrics.currentROI}`, 25, yPos);
            doc.text(`Projected ROI: ${reportContent.performanceMetrics.projectedROI}`, 100, yPos);
            yPos += 8;
            doc.text(`Monthly Savings: ${reportContent.performanceMetrics.monthlySavings}`, 25, yPos);
            doc.text(`Annual Projection: ${reportContent.performanceMetrics.annualProjection}`, 100, yPos);
            
            yPos += 20;
            
            // Competitor Analysis
            doc.setFontSize(14);
            doc.setTextColor(79, 70, 229);
            doc.text('Competitor Analysis', 20, yPos);
            yPos += 10;
            
            doc.setFontSize(10);
            doc.setTextColor(51, 51, 51);
            doc.text(`CTR: ${reportContent.competitorAnalysis.ctr}`, 25, yPos);
            yPos += 8;
            doc.text(`CPC: ${reportContent.competitorAnalysis.cpc}`, 25, yPos);
            yPos += 8;
            doc.text(`ROAS: ${reportContent.competitorAnalysis.roas}`, 25, yPos);
            yPos += 8;
            doc.text(`Market Position: ${reportContent.competitorAnalysis.ranking}`, 25, yPos);
            
            // Add new page for additional content
            doc.addPage();
            yPos = 30;
            
            // Trending Alerts
            doc.setFontSize(16);
            doc.setTextColor(79, 70, 229);
            doc.text('Trending Alerts', 20, yPos);
            yPos += 15;
            
            reportContent.trendingAlerts.forEach((alert, index) => {
                doc.setFontSize(12);
                doc.setTextColor(220, 38, 38); // Red for alerts
                doc.text(`${index + 1}. ${alert.type}`, 25, yPos);
                yPos += 8;
                doc.setFontSize(10);
                doc.setTextColor(51, 51, 51);
                const alertLines = doc.splitTextToSize(alert.message, 160);
                alertLines.forEach(line => {
                    doc.text(line, 30, yPos);
                    yPos += 6;
                });
                yPos += 5;
            });
            
            yPos += 10;
            
            // Smart Recommendations
            doc.setFontSize(16);
            doc.setTextColor(79, 70, 229);
            doc.text('Smart Recommendations', 20, yPos);
            yPos += 15;
            
            reportContent.smartRecommendations.forEach((rec, index) => {
                doc.setFontSize(12);
                doc.setTextColor(34, 197, 94); // Green for recommendations
                doc.text(`${index + 1}. ${rec.title} (+${rec.impact} impact)`, 25, yPos);
                yPos += 8;
                doc.setFontSize(10);
                doc.setTextColor(51, 51, 51);
                const recLines = doc.splitTextToSize(rec.description, 160);
                recLines.forEach(line => {
                    doc.text(line, 30, yPos);
                    yPos += 6;
                });
                yPos += 8;
            });
            
            // Conversations (if space allows, otherwise new page)
            if (reportContent.conversations.length > 0) {
                if (yPos > 200) {
                    doc.addPage();
                    yPos = 30;
                }
                
                doc.setFontSize(16);
                doc.setTextColor(79, 70, 229);
                doc.text('AI Assistant Interaction Summary', 20, yPos);
                yPos += 10;
                
                doc.setFontSize(9);
                doc.setTextColor(107, 114, 128);
                doc.text(`Total Interactions: ${reportContent.conversations.length} | Format: Question & Answer`, 20, yPos);
                yPos += 15;
                
                // Group conversations into Q&A pairs
                const qaPairs = [];
                let currentQuery = null;
                
                reportContent.conversations.forEach(msg => {
                    if (!msg.isAI && !currentQuery) {
                        currentQuery = msg;
                    } else if (msg.isAI && currentQuery) {
                        qaPairs.push({ query: currentQuery, response: msg });
                        currentQuery = null;
                    }
                });
                
                qaPairs.slice(0, 5).forEach((pair, index) => {
                    if (yPos > 210) {
                        doc.addPage();
                        yPos = 30;
                        doc.setFontSize(14);
                        doc.setTextColor(79, 70, 229);
                        doc.text('AI Assistant Interaction Summary (continued)', 20, yPos);
                        yPos += 15;
                    }
                    
                    // Section number and timestamp
                    doc.setFontSize(11);
                    doc.setTextColor(79, 70, 229);
                    doc.text(`${index + 1}.`, 20, yPos);
                    doc.setFontSize(8);
                    doc.setTextColor(107, 114, 128);
                    doc.text(`${pair.query.timestamp}`, 160, yPos);
                    yPos += 10;
                    
                    // Question section
                    doc.setFontSize(10);
                    doc.setTextColor(34, 197, 94);
                    doc.text('QUESTION:', 25, yPos);
                    yPos += 6;
                    
                    doc.setFontSize(9);
                    doc.setTextColor(51, 51, 51);
                    const cleanQuery = pair.query.message.replace(/[🎯📊💰🚀📈💡🎥🎨👥📱⏰🔥💪🎆✅🚨📉🏆👋🤖📱📈🎯💡🔮🎄📋]/g, '').trim();
                    const queryLines = doc.splitTextToSize(cleanQuery, 155);
                    
                    queryLines.forEach(line => {
                        if (yPos > 270) {
                            doc.addPage();
                            yPos = 30;
                        }
                        doc.text(line, 25, yPos);
                        yPos += 5;
                    });
                    yPos += 6;
                    
                    // Answer section
                    doc.setFontSize(10);
                    doc.setTextColor(79, 70, 229);
                    doc.text('ANSWER:', 25, yPos);
                    yPos += 6;
                    
                    doc.setFontSize(9);
                    doc.setTextColor(51, 51, 51);
                    const cleanResponse = pair.response.message.replace(/[🎯📊💰🚀📈💡🎥🎨👥📱⏰🔥💪🎆✅🚨📉🏆👋🤖📱📈🎯💡🔮🎄📋]/g, '').trim();
                    const responseLines = doc.splitTextToSize(cleanResponse, 155);
                    
                    responseLines.forEach(line => {
                        if (yPos > 270) {
                            doc.addPage();
                            yPos = 30;
                        }
                        doc.text(line, 25, yPos);
                        yPos += 5;
                    });
                    
                    yPos += 10;
                    
                    // Add separator line
                    if (index < qaPairs.slice(0, 5).length - 1) {
                        doc.setDrawColor(200, 200, 200);
                        doc.line(20, yPos, 190, yPos);
                        yPos += 8;
                    }
                });
                
                // Add note if conversations were truncated
                if (qaPairs.length > 5) {
                    yPos += 5;
                    doc.setFontSize(8);
                    doc.setTextColor(107, 114, 128);
                    doc.text(`Note: Displaying first 5 of ${qaPairs.length} total interactions for report brevity.`, 25, yPos);
                }
            }
            
            // Footer
            doc.setFontSize(8);
            doc.setTextColor(107, 114, 128);
            doc.text('Report generated by AI Marketing Assistant', 20, 280);
            
            // Save PDF
            doc.save(`AI-Marketing-Report-${new Date().toISOString().split('T')[0]}.pdf`);
        }
    };

    const handleQuickAction = async (action) => {
        const quickMessages = {
            optimize: "Please analyze my current campaigns and suggest optimizations",
            budget: "Help me reallocate my budget for better ROI",
            audience: "Analyze my audience segments and suggest improvements",
            creative: "Review my ad creatives and recommend changes"
        };
        
        const message = quickMessages[action] || action;
        const newMessage = {
            id: Date.now(),
            message: message,
            isAI: false,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        
        setMessages(prev => [...prev, newMessage]);
        setIsTyping(true);
        
        // Simulate AI response based on action
        setTimeout(async () => {
            let aiResponse = "";
            switch(action) {
                case 'optimize':
                    aiResponse = "I've analyzed your campaigns! Instagram is performing 40% better than Facebook. I recommend reallocating $500 from Facebook to Instagram for a potential 15% ROI increase!";
                    break;
                case 'budget':
                    aiResponse = "Based on current performance data, I suggest moving 30% of your budget to video ads and increasing Instagram spend by $300. This could improve overall ROAS by 22%!";
                    break;
                case 'audience':
                    aiResponse = "Your current audience segments show strong engagement in the 25-34 age group! I recommend expanding your lookalike audiences and testing interest-based targeting for better reach.";
                    break;
                case 'creative':
                    aiResponse = "Your video creatives are outperforming static images by 2.3x! I suggest creating more short-form video content and testing carousel ads for product showcases.";
                    break;
                default:
                    aiResponse = "I understand your request. Let me analyze the data and provide specific recommendations based on your current campaign performance!";
            }
            
            // Translate the response
            const translatedResponse = await translateText(aiResponse, selectedLanguage);
            
            const aiMessage = {
                id: Date.now() + 1,
                message: translatedResponse,
                isAI: true,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => [...prev, aiMessage]);
            setIsTyping(false);
        }, 2000);
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {/* Always show the AI Assistant interface */}
            {/* Chat Interface */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden h-[600px] flex flex-col">
                {/* Chat Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center">
                                <Bot className="w-5 h-5 text-indigo-600" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                    AI Marketing Assistant
                                    {isSpeaking && (
                                        <div className="flex items-center gap-1">
                                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                            <span className="text-xs text-green-600 dark:text-green-400 font-normal">Speaking</span>
                                        </div>
                                    )}
                                </h1>
                                <p className="text-sm text-gray-500">
                                    Online • Ready to optimize • {SUPPORTED_LANGUAGES[selectedLanguage]?.flag} {SUPPORTED_LANGUAGES[selectedLanguage]?.name.split(' ')[0]}
                                </p>
                            </div>
                        </div>
                        
                        {/* Language Settings */}
                        <div className="relative language-dropdown">
                            <button
                                onClick={() => setShowLanguageSettings(!showLanguageSettings)}
                                className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 hover:from-indigo-100 hover:to-purple-100 dark:hover:from-indigo-900/50 dark:hover:to-purple-900/50 border border-indigo-200 dark:border-indigo-700/50 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md group"
                                title="Language Settings"
                            >
                                <Languages className="w-4 h-4 text-indigo-600 dark:text-indigo-400 group-hover:rotate-12 transition-transform duration-200" />
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    {SUPPORTED_LANGUAGES[selectedLanguage]?.flag} {SUPPORTED_LANGUAGES[selectedLanguage]?.name.split(' ')[0]}
                                </span>
                            </button>
                            
                            {/* Enhanced Language Dropdown */}
                            {showLanguageSettings && (
                                <div className="absolute right-0 top-full mt-2 w-64 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 rounded-xl shadow-xl z-50 max-h-80 overflow-y-auto">
                                    {/* Header */}
                                    <div className="p-3 bg-gradient-to-r from-indigo-50/80 to-purple-50/80 dark:from-indigo-900/20 dark:to-purple-900/20 border-b border-gray-200/50 dark:border-gray-700/50 rounded-t-xl">
                                        <h3 className="font-medium text-gray-900 dark:text-gray-100 text-sm flex items-center gap-2">
                                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                            Language Settings
                                        </h3>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Select your preferred language</p>
                                    </div>
                                    
                                    {/* Auto-speak Setting */}
                                    <div className="p-3 border-b border-gray-200/30 dark:border-gray-700/30 bg-gray-50/30 dark:bg-gray-900/10">
                                        <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-white/60 dark:hover:bg-gray-800/60 transition-all">
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Auto-speak responses</span>
                                            <button
                                                onClick={() => setAutoSpeak(!autoSpeak)}
                                                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-all shadow-sm ${
                                                    autoSpeak ? 'bg-gradient-to-r from-indigo-500 to-purple-500 shadow-indigo-200 dark:shadow-indigo-900/50' : 'bg-gray-300 dark:bg-gray-600'
                                                }`}
                                            >
                                                <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform ${
                                                    autoSpeak ? 'translate-x-5' : 'translate-x-1'
                                                }`} />
                                            </button>
                                        </div>
                                    </div>
                                    

                                    
                                    {/* Language Selection */}
                                    <div className="p-2">
                                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 px-3 py-2 flex items-center gap-1">
                                            🌍 Select Language
                                            <div className="ml-auto text-xs bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-full">
                                                {Object.keys(SUPPORTED_LANGUAGES).length}
                                            </div>
                                        </div>
                                        
                                        {/* Popular Languages */}
                                        {['en-US', 'hi-IN', 'es-ES', 'fr-FR'].map((code) => {
                                            const lang = SUPPORTED_LANGUAGES[code];
                                            return (
                                                <button
                                                    key={code}
                                                    onClick={() => handleLanguageChange(code)}
                                                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all group ${
                                                        selectedLanguage === code 
                                                            ? 'bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 text-indigo-600 dark:text-indigo-400 shadow-sm border border-indigo-200/50 dark:border-indigo-700/50' 
                                                            : 'hover:bg-gray-100/80 dark:hover:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:shadow-sm'
                                                    }`}
                                                >
                                                    <div className="relative">
                                                        <span className="text-lg group-hover:scale-110 transition-transform inline-block">{lang.flag}</span>
                                                        {selectedLanguage === code && (
                                                            <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                                        )}
                                                    </div>
                                                    <span className="text-xs font-medium flex-1">{lang.name}</span>
                                                    {selectedLanguage === code && (
                                                        <CheckCircle className="w-4 h-4 text-indigo-500" />
                                                    )}
                                                </button>
                                            );
                                        })}
                                        
                                        {/* Other Languages */}
                                        {Object.entries(SUPPORTED_LANGUAGES).filter(([code]) => !['en-US', 'hi-IN', 'es-ES', 'fr-FR'].includes(code)).map(([code, lang]) => (
                                            <button
                                                key={code}
                                                onClick={() => handleLanguageChange(code)}
                                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all group ${
                                                    selectedLanguage === code 
                                                        ? 'bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 text-indigo-600 dark:text-indigo-400 shadow-sm border border-indigo-200/50 dark:border-indigo-700/50' 
                                                        : 'hover:bg-gray-100/80 dark:hover:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:shadow-sm'
                                                }`}
                                            >
                                                <div className="relative">
                                                    <span className="text-lg group-hover:scale-110 transition-transform inline-block">{lang.flag}</span>
                                                    {selectedLanguage === code && (
                                                        <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                                    )}
                                                </div>
                                                <span className="text-xs font-medium flex-1">{lang.name}</span>
                                                {selectedLanguage === code && (
                                                    <CheckCircle className="w-4 h-4 text-indigo-500" />
                                                )}
                                            </button>
                                        ))}
                                    </div>

                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50 dark:bg-gray-900 flex flex-col-reverse">
                    <div ref={messagesEndRef} />
                    {isTyping && (
                        <div className="flex gap-3 mb-6">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                                <Bot className="w-4 h-4 text-indigo-600" />
                            </div>
                            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                                <div className="flex gap-1">
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}
                    {[...messages].reverse().map(msg => (
                        <ChatMessage key={msg.id} {...msg} />
                    ))}
                </div>

                {/* Quick Actions */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    {/* Message Input */}
                    <div className="flex gap-3">
                        <div className="flex-1 relative">
                            <input
                                type="text"
                                value={inputMessage}
                                onChange={(e) => setInputMessage(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                placeholder="Ask me anything about your campaigns..."
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                            />
                        </div>

                        <button 
                            onClick={() => {
                                if (isSpeaking) {
                                    speechSynthesis.cancel();
                                    setIsSpeaking(false);
                                } else {
                                    if (messages.length > 0) {
                                        const lastAIMessage = [...messages].reverse().find(msg => msg.isAI);
                                        if (lastAIMessage) {
                                            speakMessage(lastAIMessage.message);
                                        }
                                    }
                                }
                            }}
                            className={`p-3 rounded-xl transition-colors ${
                                isSpeaking 
                                    ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' 
                                    : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-400'
                            }`}
                            title={`${isSpeaking ? 'Stop speaking' : 'Speak last AI response'} (${SUPPORTED_LANGUAGES[selectedLanguage]?.name})`}
                        >
                            {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                        </button>
                        <button 
                            onClick={sendMessage}
                            className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors"
                        >
                            <Send className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Professional Action Panels Below Chat */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Quick Actions Panel */}
                <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">Quick Actions</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Instant AI analysis</p>
                        </div>
                    </div>
                    <div className="space-y-3">
                        <button 
                            onClick={() => { setSelectedAction('seasonal'); setShowQuickActionsModal(true); }}
                            className="w-full p-3 text-sm bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-lg hover:bg-orange-100 dark:hover:bg-orange-900/50 transition-all flex items-center gap-3 group"
                        >
                            <Calendar className="w-4 h-4 group-hover:scale-110 transition-transform" />
                            <span className="font-medium">Seasonal Strategy</span>
                        </button>
                        <button 
                            onClick={() => { setSelectedAction('export'); setShowQuickActionsModal(true); }}
                            className="w-full p-3 text-sm bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/50 transition-all flex items-center gap-3 group"
                        >
                            <Download className="w-4 h-4 group-hover:scale-110 transition-transform" />
                            <span className="font-medium">Export Report</span>
                        </button>
                    </div>
                </div>

                {/* Trending Alerts Panel */}
                <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-xl p-6 border border-orange-200 dark:border-orange-700/50 shadow-sm">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/50 rounded-lg flex items-center justify-center">
                            <Bell className="w-5 h-5 text-orange-600 dark:text-orange-400 animate-bounce" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">Trending Alerts</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Live market insights</p>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div className="bg-white/50 dark:bg-gray-800/50 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Hot Trend</span>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                                🔥 Short-form video content is trending +180% in your industry!
                            </p>
                            <button 
                                onClick={() => setShowTrendingModal(true)}
                                className="w-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors"
                            >
                                Get Trend Analysis
                            </button>
                        </div>
                        <div className="bg-white/50 dark:bg-gray-800/50 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Market Update</span>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                                📈 Instagram Reels engagement up 45% this week
                            </p>
                        </div>
                    </div>
                </div>

                {/* Today's AI Impact Panel */}
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-indigo-200 dark:border-indigo-700/50 shadow-sm">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center">
                            <Zap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">Today's AI Impact</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Performance boost</p>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="text-center bg-white/50 dark:bg-gray-800/50 rounded-lg p-3">
                                <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mb-1">
                                    {campaignData?.total_roi ? `+${Math.round(campaignData.total_roi * 0.1)}%` : '+18%'}
                                </div>
                                <div className="text-xs text-gray-600 dark:text-gray-400">ROI Improvement</div>
                            </div>
                            <div className="text-center bg-white/50 dark:bg-gray-800/50 rounded-lg p-3">
                                <div className="text-2xl font-bold text-green-600 dark:text-green-400 mb-1">
                                    ₹{campaignData?.total_cost ? Math.round(campaignData.total_cost * 0.12).toLocaleString() : '2.4K'}
                                </div>
                                <div className="text-xs text-gray-600 dark:text-gray-400">Cost Saved</div>
                            </div>
                        </div>
                        <div className="bg-white/50 dark:bg-gray-800/50 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Optimization Progress</span>
                                <span className="text-sm text-indigo-600 dark:text-indigo-400 font-medium">78%</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                <div className="bg-indigo-500 h-2 rounded-full" style={{ width: '78%' }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Smart Recommendations */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-100 dark:bg-green-900/50 rounded-lg flex items-center justify-center">
                            <Target className="w-5 h-5 text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Smart Recommendations</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">AI-powered optimization suggestions</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        Live Analysis
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <SmartCard
                        type="Budget Optimization"
                        title={`Reallocate ${Object.keys(platformStats).length > 0 ? Object.entries(platformStats).reduce((best, [platform, stats]) => stats.roi > (platformStats[best]?.roi || 0) ? platform : best, 'Instagram') : 'Instagram'} Budget`}
                        description={`${Object.keys(platformStats).length > 0 ? Object.entries(platformStats).reduce((best, [platform, stats]) => stats.roi > (platformStats[best]?.roi || 0) ? platform : best, 'Instagram') : 'Instagram'} ads are outperforming other platforms. Recommend shifting budget from underperforming platforms for better ROI.`}
                        impact={campaignData?.total_roi ? Math.round(campaignData.total_roi * 0.08).toString() : "15"}
                        status="ready"
                        onAction={(message) => {
                            const newMessage = {
                                id: Date.now(),
                                message: message,
                                isAI: false,
                                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            };
                            setMessages(prev => [...prev, newMessage]);
                            setIsTyping(true);
                            setTimeout(() => {
                                const bestPlatform = Object.keys(platformStats).length > 0 ? Object.entries(platformStats).reduce((best, [platform, stats]) => stats.roi > (platformStats[best]?.roi || 0) ? platform : best, 'Instagram') : 'Instagram';
                                const aiResponse = {
                                    id: Date.now() + 1,
                                    message: `🚀 Perfect! I'll help you reallocate your ${bestPlatform} budget. Based on current performance data, this change could increase your ROI significantly! 📈 This change should take effect within 24 hours. Would you like me to set up automated monitoring for this change?`,
                                    isAI: true,
                                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                };
                                setMessages(prev => [...prev, aiResponse]);
                                setIsTyping(false);
                            }, 2000);
                        }}
                    />
                    
                    <SmartCard
                        type="Creative Optimization"
                        title="Video Content Priority"
                        description="Video ads are generating 2.3x higher engagement. Consider increasing video ad spend by 30%."
                        impact="23"
                        status="ready"
                        onAction={(message) => {
                            const newMessage = {
                                id: Date.now(),
                                message: message,
                                isAI: false,
                                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            };
                            setMessages(prev => [...prev, newMessage]);
                            setIsTyping(true);
                            setTimeout(() => {
                                const aiResponse = {
                                    id: Date.now() + 1,
                                    message: "🎥 Excellent choice! Video content is definitely the way to go. I'll increase your video ad spend by 30% and focus on short-form content. 🚀 This should boost engagement by 23%! I'll also suggest some trending video formats for your campaigns. 📈",
                                    isAI: true,
                                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                };
                                setMessages(prev => [...prev, aiResponse]);
                                setIsTyping(false);
                            }, 2000);
                        }}
                    />
                    
                    <SmartCard
                        type="Audience Targeting"
                        title="Lookalike Expansion"
                        description="Current lookalike audiences show strong performance. Expanding to 2% lookalike could increase reach by 40%."
                        impact="12"
                        status="analyzing"
                        onAction={(message) => {
                            const newMessage = {
                                id: Date.now(),
                                message: message,
                                isAI: false,
                                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            };
                            setMessages(prev => [...prev, newMessage]);
                            setIsTyping(true);
                            setTimeout(() => {
                                const aiResponse = {
                                    id: Date.now() + 1,
                                    message: "🎯 Great decision! I'm expanding your lookalike audiences to 2% which should increase your reach by 40%! 🚀 The analysis shows strong potential for a 12% performance boost. 📈 I'll monitor the results and adjust targeting parameters as needed. This might take 2-3 days to fully optimize.",
                                    isAI: true,
                                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                };
                                setMessages(prev => [...prev, aiResponse]);
                                setIsTyping(false);
                            }, 2000);
                        }}
                    />
                </div>
            </div>

            {/* Quick Actions Modal */}
            {showQuickActionsModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowQuickActionsModal(false)}>
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4 border border-gray-200 dark:border-gray-700" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                {selectedAction === 'competitor' && 'Competitor Analysis'}
                                {selectedAction === 'forecast' && 'Performance Forecast'}
                                {selectedAction === 'seasonal' && 'Seasonal Strategy'}
                                {selectedAction === 'export' && 'Export Report'}
                            </h3>
                            <button onClick={() => setShowQuickActionsModal(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                                ✕
                            </button>
                        </div>
                        <div className="space-y-4">
                            {selectedAction === 'competitor' && (
                                <div>
                                    <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">🏆 Industry Benchmark Comparison</h4>
                                    <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                                        <div className="flex justify-between"><span>CTR:</span><span className="text-green-600">3.2% vs 2.1% ✅</span></div>
                                        <div className="flex justify-between"><span>CPC:</span><span className="text-green-600">₹1.45 vs ₹1.89 ✅</span></div>
                                        <div className="flex justify-between"><span>ROAS:</span><span className="text-green-600">4.2x vs 3.1x ✅</span></div>
                                    </div>
                                    <p className="text-sm text-indigo-600 dark:text-indigo-400 mt-3">You're outperforming 78% of competitors!</p>
                                </div>
                            )}
                            {selectedAction === 'forecast' && (
                                <div>
                                    <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">🔮 Next Month Projection</h4>
                                    <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                                        <div className="flex justify-between"><span>Revenue:</span><span className="text-green-600">₹28,500 (+12%)</span></div>
                                        <div className="flex justify-between"><span>ROAS:</span><span className="text-green-600">4.8x (+15%)</span></div>
                                        <div className="flex justify-between"><span>Conversions:</span><span className="text-green-600">1,240 (+18%)</span></div>
                                    </div>
                                    <p className="text-sm text-indigo-600 dark:text-indigo-400 mt-3">89% confidence level</p>
                                </div>
                            )}
                            {selectedAction === 'seasonal' && (
                                <div>
                                    <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">🎄 Holiday Strategy</h4>
                                    <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                                        <div>• Increase video ad budget by 40%</div>
                                        <div>• Focus on gift-related keywords</div>
                                        <div>• Extend audience to gift-buyers</div>
                                        <div>• Create urgency with countdown timers</div>
                                    </div>
                                    <p className="text-sm text-green-600 dark:text-green-400 mt-3">Expected holiday boost: +65% revenue!</p>
                                </div>
                            )}
                            {selectedAction === 'export' && (
                                <div>
                                    <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">📋 Report Contents</h4>
                                    <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                                        <div>• Full conversation transcript</div>
                                        <div>• Recommended action items</div>
                                        <div>• Performance projections</div>
                                        <div>• Implementation timeline</div>
                                    </div>
                                    <button 
                                        onClick={() => {
                                            downloadReport();
                                            setShowQuickActionsModal(false);
                                        }}
                                        className="w-full mt-3 bg-green-500 text-white py-2 px-4 rounded-lg hover:bg-green-600 transition-colors"
                                    >
                                        Download Report
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Trending Modal */}
            {showTrendingModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowTrendingModal(false)}>
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4 border border-gray-200 dark:border-gray-700" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">🔥 Trending Opportunities</h3>
                            <button onClick={() => setShowTrendingModal(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                                ✕
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
                                <h4 className="font-medium text-red-700 dark:text-red-300 mb-1">🔥 Hot Trend</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Short-form video content +180% engagement</p>
                            </div>
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                                <h4 className="font-medium text-blue-700 dark:text-blue-300 mb-1">📱 Platform Update</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Instagram Reels engagement up 45% this week</p>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
                                <h4 className="font-medium text-purple-700 dark:text-purple-300 mb-1">🎯 Opportunity</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">User-generated content campaigns trending</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AIAssistant;
