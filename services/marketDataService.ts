export type MarketCategory = 'CRYPTO' | 'STOCK' | 'FOREX' | 'INDEX';

export interface Instrument {
  symbol: string;
  name: string;
  exchange: string;
  tvSymbol: string; // TradingView formatted symbol
}

export interface BubbleNode {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  marketCap: number; // Used for radius
  rank: number;
}

export const CATEGORIES: MarketCategory[] = ['CRYPTO', 'STOCK', 'FOREX', 'INDEX'];

const INSTRUMENTS: Record<MarketCategory, Instrument[]> = {
  CRYPTO: [
    { symbol: 'BTC/USDT', name: 'Bitcoin', exchange: 'BINANCE', tvSymbol: 'BINANCE:BTCUSDT' },
    { symbol: 'ETH/USDT', name: 'Ethereum', exchange: 'BINANCE', tvSymbol: 'BINANCE:ETHUSDT' },
    { symbol: 'SOL/USDT', name: 'Solana', exchange: 'BINANCE', tvSymbol: 'BINANCE:SOLUSDT' },
    { symbol: 'XRP/USDT', name: 'Ripple', exchange: 'BINANCE', tvSymbol: 'BINANCE:XRPUSDT' },
    { symbol: 'ADA/USDT', name: 'Cardano', exchange: 'BINANCE', tvSymbol: 'BINANCE:ADAUSDT' },
    { symbol: 'DOGE/USDT', name: 'Dogecoin', exchange: 'BINANCE', tvSymbol: 'BINANCE:DOGEUSDT' },
  ],
  STOCK: [
    { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:AAPL' },
    { symbol: 'TSLA', name: 'Tesla Inc.', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:TSLA' },
    { symbol: 'NVDA', name: 'NVIDIA Corp', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:NVDA' },
    { symbol: 'MSFT', name: 'Microsoft', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:MSFT' },
    { symbol: 'AMZN', name: 'Amazon', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:AMZN' },
    { symbol: 'GOOGL', name: 'Alphabet', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:GOOGL' },
  ],
  FOREX: [
    { symbol: 'EUR/USD', name: 'Euro / US Dollar', exchange: 'FX', tvSymbol: 'FX:EURUSD' },
    { symbol: 'GBP/USD', name: 'British Pound / US Dollar', exchange: 'FX', tvSymbol: 'FX:GBPUSD' },
    { symbol: 'USD/JPY', name: 'US Dollar / Japanese Yen', exchange: 'FX', tvSymbol: 'FX:USDJPY' },
    { symbol: 'USD/CHF', name: 'US Dollar / Swiss Franc', exchange: 'FX', tvSymbol: 'FX:USDCHF' },
  ],
  INDEX: [
    { symbol: 'SPX', name: 'S&P 500', exchange: 'SP', tvSymbol: 'OANDA:SPX500USD' },
    { symbol: 'NDX', name: 'Nasdaq 100', exchange: 'NASDAQ', tvSymbol: 'OANDA:NAS100USD' },
    { symbol: 'DJI', name: 'Dow Jones 30', exchange: 'DJ', tvSymbol: 'TVC:DJI' },
  ]
};

export const getInstrumentsByCategory = (category: MarketCategory): Instrument[] => {
  return INSTRUMENTS[category] || [];
};

export const getDefaultInstrument = (category: MarketCategory): Instrument => {
  return INSTRUMENTS[category][0];
};

// Mock data generator for Crypto Bubbles
export const getCryptoBubbleData = (): BubbleNode[] => {
  const coins = [
    { s: 'BTC', n: 'Bitcoin', p: 64230, c: 2.5, m: 1200 },
    { s: 'ETH', n: 'Ethereum', p: 3450, c: 1.8, m: 400 },
    { s: 'SOL', n: 'Solana', p: 145, c: 5.2, m: 65 },
    { s: 'BNB', n: 'Binance', p: 590, c: -1.2, m: 87 },
    { s: 'XRP', n: 'Ripple', p: 0.62, c: -0.5, m: 34 },
    { s: 'ADA', n: 'Cardano', p: 0.45, c: -2.1, m: 16 },
    { s: 'DOGE', n: 'Dogecoin', p: 0.16, c: 8.4, m: 23 },
    { s: 'AVAX', n: 'Avalanche', p: 35, c: 4.1, m: 13 },
    { s: 'SHIB', n: 'Shiba Inu', p: 0.000027, c: 6.7, m: 15 },
    { s: 'DOT', n: 'Polkadot', p: 7.2, c: -3.4, m: 10 },
    { s: 'LINK', n: 'Chainlink', p: 18.5, c: 1.1, m: 10.5 },
    { s: 'MATIC', n: 'Polygon', p: 0.72, c: -4.5, m: 7 },
    { s: 'TRX', n: 'Tron', p: 0.12, c: 0.5, m: 10 },
    { s: 'BCH', n: 'Bitcoin Cash', p: 480, c: 12.3, m: 9 },
    { s: 'NEAR', n: 'Near', p: 6.5, c: 9.1, m: 6.8 },
    { s: 'LTC', n: 'Litecoin', p: 85, c: 0.2, m: 6.3 },
    { s: 'UNI', n: 'Uniswap', p: 11.2, c: -1.5, m: 6.7 },
    { s: 'ICP', n: 'Internet Comp', p: 12.5, c: -5.6, m: 5.8 },
    { s: 'APT', n: 'Aptos', p: 14.2, c: 15.4, m: 5.5 },
    { s: 'FIL', n: 'Filecoin', p: 6.1, c: -2.3, m: 3.2 },
    { s: 'ATOM', n: 'Cosmos', p: 8.9, c: -1.1, m: 3.4 },
    { s: 'IMX', n: 'Immutable', p: 2.1, c: 3.4, m: 3.0 },
    { s: 'STX', n: 'Stacks', p: 2.8, c: 7.8, m: 4.1 },
    { s: 'ETC', n: 'Ethereum Classic', p: 26, c: 0.8, m: 3.8 },
    { s: 'XLM', n: 'Stellar', p: 0.11, c: -0.9, m: 3.2 },
  ];

  return coins.map((c, i) => ({
    id: c.s,
    symbol: c.s,
    name: c.n,
    price: c.p,
    change24h: c.c,
    marketCap: c.m,
    rank: i + 1
  }));
};
