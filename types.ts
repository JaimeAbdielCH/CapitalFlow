
export enum BlockType {
  INDICATOR = 'INDICATOR',
  CONDITION = 'CONDITION',
  ACTION = 'ACTION',
}

export interface StrategyBlock {
  id: string;
  type: BlockType;
  name: string;
  params: Record<string, any>;
  description?: string;
}

export interface MarketDataPoint {
  time: string;
  price: number;
  rsi?: number;
  ema?: number;
  macd?: number;
}

export interface GeneratedStrategy {
  code: string;
  explanation: string;
}

export interface NewsItem {
  title: string;
  source: string;
  url: string;
  summary: string;
  sentiment: 'Bullish' | 'Bearish' | 'Neutral';
}

export interface TrendingTicker {
  symbol: string;
  price: string;
  change: string;
  direction: 'UP' | 'DOWN';
}

export type ViewMode = 'BUILDER' | 'BACKTEST' | 'CODE' | 'MARKET_DATA' | 'AI_STRATEGY' | 'ANALYTICS' | 'SETTINGS' | 'CRYPTO_BUBBLE' | 'MARKET_STREAM';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  subscriptionTier: 'HOBBYIST' | 'TRADER' | 'QUANT'; // Updated Tiers
  provider: 'GOOGLE' | 'FACEBOOK' | 'TWITTER';
  credits: number; // For AI Generation
  dailyBacktestsUsed: number;
  maxDailyBacktests: number;
}

export interface PaymentMethod {
  id: string;
  type: 'CREDIT_CARD' | 'PAYPAL' | 'YAPPY' | 'CRYPTO';
  last4?: string;
  brand?: string;
  email?: string; // For PayPal
  phone?: string; // For Yappy
  walletAddress?: string; // For Crypto
  network?: string; // For Crypto
  isDefault: boolean;
}

// --- Analytics Types ---

export interface Trade {
  id: number;
  pair: string;
  type: 'LONG' | 'SHORT';
  entry: number;
  exit: number;
  profitPct: string; // e.g. "+2.5%"
  profitAbs: number;
  date: string;
  status: 'OPEN' | 'CLOSED';
}

export interface EquityPoint {
  date: string;
  value: number;
}

export interface MonthlyReturn {
  name: string;
  profit: number;
  positive: boolean;
}

export interface PerformanceMetrics {
  totalProfit: number;
  winRate: number;
  profitFactor: number;
  maxDrawdown: number;
  totalTrades: number;
}

export interface AnalyticsData {
  equity: EquityPoint[];
  monthly: MonthlyReturn[];
  trades: Trade[];
  metrics: PerformanceMetrics;
}
