export type MarketCategory = 'CRYPTO' | 'STOCK' | 'FOREX' | 'INDEX';

export interface Instrument {
  symbol: string;
  name: string;
  exchange: string;
  tvSymbol: string; // TradingView formatted symbol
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
