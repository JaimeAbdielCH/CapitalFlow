import { StrategyBlock, NewsItem, TrendingTicker } from "../types";
import { analytics } from "../firebaseConfig";

const CACHE_KEY = 'capital_flow_market_data_cache';
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes
const STORAGE_KEY_GEMINI = 'capital_flow_gemini_key';
const ENC_PREFIX = 'ENC_v1_';
const SALT = 'CAPITAL_FLOW_SECURE_SALT';

// --- Security Utilities ---

export const encryptApiKey = (key: string): string => {
  if (!key) return '';
  try {
    const textToChars = (text: string) => text.split('').map(c => c.charCodeAt(0));
    const byteHex = (n: number) => ("0" + Number(n).toString(16)).substr(-2);
    // Simple XOR obfuscation with Salt
    const applySaltToChar = (code: number) => textToChars(SALT).reduce((a, b) => a ^ b, code);

    const obfuscated = key.split('')
      .map(c => c.charCodeAt(0))
      .map(applySaltToChar)
      .map(byteHex)
      .join('');
      
    return ENC_PREFIX + obfuscated;
  } catch (e) {
    console.error("Encryption failed", e);
    return key;
  }
};

export const decryptApiKey = (stored: string): string => {
  if (!stored) return '';
  if (!stored.startsWith(ENC_PREFIX)) return stored; // Return as-is if strictly plain text (legacy support)
  
  try {
    const payload = stored.replace(ENC_PREFIX, '');
    const textToChars = (text: string) => text.split('').map(c => c.charCodeAt(0));
    const applySaltToChar = (code: number) => textToChars(SALT).reduce((a, b) => a ^ b, code);
    
    return (payload.match(/.{1,2}/g) || [])
      .map(hex => parseInt(hex, 16))
      .map(applySaltToChar)
      .map(charCode => String.fromCharCode(charCode))
      .join('');
  } catch (e) {
    console.error("Decryption failed", e);
    return stored;
  }
};

// --- Service Logic ---

// Helper to log analytics safely
const trackEvent = (eventName: string, params?: any) => {
    if (analytics) {
        // Fallback to console if firebase analytics is not available
        console.log(`[Analytics] ${eventName}`, params);
    }
};

const getAuthHeaders = () => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const savedKey = localStorage.getItem(STORAGE_KEY_GEMINI);
  if (savedKey) {
      // Decrypt locally stored key before sending to server/using
      headers['x-gemini-api-key'] = decryptApiKey(savedKey);
  }
  return headers;
};

export const generateFreqtradeCode = async (blocks: StrategyBlock[], strategyName: string): Promise<{ code: string; explanation: string }> => {
  try {
    trackEvent('generate_strategy_start', { strategy_name: strategyName, block_count: blocks.length });
    
    const response = await fetch('/api/ai/generate-strategy', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ blocks, strategyName })
    });

    if (response.status === 401) throw new Error("API Key Missing. Please check Settings.");
    
    // Check for HTML response (server error/fallback)
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/html')) {
        throw new Error("Server error (HTML response). Service may be down.");
    }

    if (!response.ok) throw new Error("AI Generation failed");
    
    const result = await response.json();
    trackEvent('generate_strategy_success', { strategy_name: strategyName });
    return result;

  } catch (error) {
    console.error("Failed to generate strategy:", error);
    trackEvent('generate_strategy_error', { error: String(error) });
    
    return {
      code: `# Error: ${String(error)}\n# Please check if your Gemini API Key is configured in Settings.`,
      explanation: `Failed to connect to the AI service: ${String(error)}`
    };
  }
};

export const analyzeBacktest = async (metrics: any): Promise<string> => {
   try {
     trackEvent('analyze_backtest', { profit: metrics.totalProfit });

     const response = await fetch('/api/ai/analyze-backtest', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ metrics })
     });
     
     if (response.status === 401) return "Please configure Gemini API Key in Settings.";
     if (!response.ok) return "Analysis unavailable.";
     const data = await response.json();
     return data.analysis;
   } catch (e) {
     return "Analysis unavailable due to error.";
   }
}

export const generateMarketStrategy = async (userContext: string): Promise<{ blocks: StrategyBlock[], reasoning: string }> => {
  try {
    trackEvent('ai_architect_request', { context_length: userContext.length });

    const response = await fetch('/api/ai/market-strategy', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ context: userContext })
    });

    if (response.status === 401) throw new Error("API Key Missing. Please check Settings.");
    
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/html')) {
        throw new Error("Server endpoint not found (HTML response).");
    }

    if (!response.ok) throw new Error("Strategy Architect failed");
    return await response.json();
  } catch (error) {
    console.error("Failed to generate market strategy:", error);
    throw error;
  }
};

export const getMarketNews = async (customInstruction?: string): Promise<{ news: NewsItem[], marketSummary: string, trending: TrendingTicker[], losers: TrendingTicker[], tokenUsage: number }> => {
  // 1. Check Cache
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached && !customInstruction) {
    try {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.timestamp < CACHE_DURATION) {
        console.log("Using cached market data");
        if (!parsed.data.losers) parsed.data.losers = [];
        return parsed.data;
      }
    } catch (e) {
      localStorage.removeItem(CACHE_KEY);
    }
  }

  // 2. Fetch from Server
  try {
    trackEvent('fetch_market_news', { custom: !!customInstruction });

    const response = await fetch('/api/ai/market-news', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ customInstruction })
    });

    if (response.status === 401) throw new Error("API Key Missing");

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/html')) {
        throw new Error("Service Unavailable (HTML response).");
    }

    if (!response.ok) throw new Error("News fetch failed");
    const result = await response.json();

    // 3. Cache Result (if default)
    if (!customInstruction) {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          timestamp: Date.now(),
          data: result
        }));
    }

    return result;
  } catch (error) {
    console.error("Failed to fetch news", error);
    let errorMessage = "Failed to load live data.";
    
    if (String(error).includes("API Key")) {
        errorMessage = "Gemini API Key missing. Configure in Settings.";
    } else if (String(error).includes("Service Unavailable")) {
        errorMessage = "Server API endpoint unreachable.";
    }

    return {
        news: [
            { title: "Market Data Unavailable", source: "System", summary: errorMessage, sentiment: "Neutral", url: "" }
        ],
        marketSummary: "Unable to retrieve real-time market sentiment.",
        trending: [],
        losers: [],
        tokenUsage: 0
    };
  }
};