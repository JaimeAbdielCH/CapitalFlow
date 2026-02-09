import { StrategyBlock, NewsItem, TrendingTicker } from "../types";
import { analytics } from "../firebaseConfig";

const CACHE_KEY = 'capital_flow_market_data_cache';
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

// --- Security Update: No Client-Side Keys ---
// All requests now go through the backend proxy which holds the API Key.

const trackEvent = (eventName: string, params?: any) => {
    if (analytics) {
        console.log(`[Analytics] ${eventName}`, params);
    }
};

const getAuthHeaders = () => {
  // We no longer send the API Key from the client.
  // The server handles authentication via process.env
  return { 'Content-Type': 'application/json' };
};

export const generateFreqtradeCode = async (blocks: StrategyBlock[], strategyName: string): Promise<{ code: string; explanation: string }> => {
  try {
    trackEvent('generate_strategy_start', { strategy_name: strategyName, block_count: blocks.length });
    
    const response = await fetch('/api/ai/generate-strategy', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ blocks, strategyName })
    });

    if (!response.ok) throw new Error("Strategy generation failed");
    
    const result = await response.json();
    return result;

  } catch (error) {
    console.error("Failed to generate strategy:", error);
    return {
      code: `# Error generating code.\n# Please contact support if this persists.`,
      explanation: `Service Unavailable: ${String(error)}`
    };
  }
};

export const generateMarketStrategy = async (userContext: string): Promise<{ blocks: StrategyBlock[], reasoning: string }> => {
  try {
    trackEvent('ai_architect_request', { context_length: userContext.length });

    const response = await fetch('/api/ai/market-strategy', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ context: userContext })
    });

    if (!response.ok) throw new Error("Architect failed");
    return await response.json();
  } catch (error) {
    console.error("Failed to generate market strategy:", error);
    throw error;
  }
};

export const getMarketNews = async (customInstruction?: string): Promise<{ news: NewsItem[], marketSummary: string, trending: TrendingTicker[], losers: TrendingTicker[], tokenUsage: number }> => {
  // 1. Check Cache (Client Side Optimization)
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached && !customInstruction) {
    try {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.timestamp < CACHE_DURATION) {
        return parsed.data;
      }
    } catch (e) {
      localStorage.removeItem(CACHE_KEY);
    }
  }

  try {
    const response = await fetch('/api/ai/market-news', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ customInstruction })
    });

    if (!response.ok) throw new Error("News fetch failed");
    const result = await response.json();

    if (!customInstruction) {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          timestamp: Date.now(),
          data: result
        }));
    }

    return result;
  } catch (error) {
    console.error("Failed to fetch news", error);
    return {
        news: [],
        marketSummary: "Market data currently unavailable.",
        trending: [],
        losers: [],
        tokenUsage: 0
    };
  }
};