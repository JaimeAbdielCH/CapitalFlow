import { AnalyticsData } from '../types';

export const getFreqtradeAnalytics = async (): Promise<AnalyticsData> => {
  try {
    const response = await fetch('/api/freqtrade/analytics');
    if (!response.ok) {
      throw new Error('Failed to fetch Freqtrade analytics');
    }
    return await response.json();
  } catch (error) {
    console.error('Freqtrade Service Error:', error);
    // Return empty fallback structure to prevent UI crash
    return {
      equity: [],
      monthly: [],
      trades: [],
      metrics: {
        totalProfit: 0,
        winRate: 0,
        profitFactor: 0,
        maxDrawdown: 0,
        totalTrades: 0
      }
    };
  }
};