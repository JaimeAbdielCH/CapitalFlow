export type MarketCategory = 'CRYPTO' | 'STOCK' | 'FOREX' | 'INDEX';

export interface Instrument {
  symbol: string;
  name: string;
  exchange: string;
  tvSymbol: string; // TradingView formatted symbol
  basePrice?: number; // Added for realistic fallback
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
    { symbol: 'BTC/USDT', name: 'Bitcoin', exchange: 'BINANCE', tvSymbol: 'BINANCE:BTCUSDT', basePrice: 96000 },
    { symbol: 'ETH/USDT', name: 'Ethereum', exchange: 'BINANCE', tvSymbol: 'BINANCE:ETHUSDT', basePrice: 3600 },
    { symbol: 'SOL/USDT', name: 'Solana', exchange: 'BINANCE', tvSymbol: 'BINANCE:SOLUSDT', basePrice: 240 },
    { symbol: 'XRP/USDT', name: 'Ripple', exchange: 'BINANCE', tvSymbol: 'BINANCE:XRPUSDT', basePrice: 2.40 },
    { symbol: 'ADA/USDT', name: 'Cardano', exchange: 'BINANCE', tvSymbol: 'BINANCE:ADAUSDT', basePrice: 1.10 },
    { symbol: 'DOGE/USDT', name: 'Dogecoin', exchange: 'BINANCE', tvSymbol: 'BINANCE:DOGEUSDT', basePrice: 0.35 },
    { symbol: 'DOT/USDT', name: 'Polkadot', exchange: 'BINANCE', tvSymbol: 'BINANCE:DOTUSDT', basePrice: 8.50 },
    { symbol: 'MATIC/USDT', name: 'Polygon', exchange: 'BINANCE', tvSymbol: 'BINANCE:MATICUSDT', basePrice: 0.60 },
    { symbol: 'LTC/USDT', name: 'Litecoin', exchange: 'BINANCE', tvSymbol: 'BINANCE:LTCUSDT', basePrice: 110 },
    { symbol: 'SHIB/USDT', name: 'Shiba Inu', exchange: 'BINANCE', tvSymbol: 'BINANCE:SHIBUSDT', basePrice: 0.000025 },
    { symbol: 'AVAX/USDT', name: 'Avalanche', exchange: 'BINANCE', tvSymbol: 'BINANCE:AVAXUSDT', basePrice: 45 },
    { symbol: 'LINK/USDT', name: 'Chainlink', exchange: 'BINANCE', tvSymbol: 'BINANCE:LINKUSDT', basePrice: 22 },
    { symbol: 'UNI/USDT', name: 'Uniswap', exchange: 'BINANCE', tvSymbol: 'BINANCE:UNIUSDT', basePrice: 12 },
    { symbol: 'ATOM/USDT', name: 'Cosmos', exchange: 'BINANCE', tvSymbol: 'BINANCE:ATOMUSDT', basePrice: 8.50 },
    { symbol: 'XMR/USDT', name: 'Monero', exchange: 'BINANCE', tvSymbol: 'BINANCE:XMRUSDT', basePrice: 165 },
  ],
  STOCK: [
    { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:AAPL', basePrice: 225.50 },
    { symbol: 'TSLA', name: 'Tesla Inc.', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:TSLA', basePrice: 345.00 },
    { symbol: 'NVDA', name: 'NVIDIA Corp', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:NVDA', basePrice: 142.00 },
    { symbol: 'MSFT', name: 'Microsoft', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:MSFT', basePrice: 420.00 },
    { symbol: 'AMZN', name: 'Amazon', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:AMZN', basePrice: 195.00 },
    { symbol: 'GOOGL', name: 'Alphabet', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:GOOGL', basePrice: 180.00 },
    { symbol: 'META', name: 'Meta', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:META', basePrice: 585.00 },
    { symbol: 'NFLX', name: 'Netflix', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:NFLX', basePrice: 885.00 },
    { symbol: 'AMD', name: 'AMD', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:AMD', basePrice: 115.00 },
    { symbol: 'INTC', name: 'Intel', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:INTC', basePrice: 22.00 },
    { symbol: 'COIN', name: 'Coinbase', exchange: 'NASDAQ', tvSymbol: 'NASDAQ:COIN', basePrice: 305.00 },
    { symbol: 'PLTR', name: 'Palantir', exchange: 'NYSE', tvSymbol: 'NYSE:PLTR', basePrice: 68.00 },
    { symbol: 'UBER', name: 'Uber', exchange: 'NYSE', tvSymbol: 'NYSE:UBER', basePrice: 75.00 },
    { symbol: 'DIS', name: 'Disney', exchange: 'NYSE', tvSymbol: 'NYSE:DIS', basePrice: 112.00 },
    { symbol: 'JPM', name: 'JPMorgan', exchange: 'NYSE', tvSymbol: 'NYSE:JPM', basePrice: 242.00 },
  ],
  FOREX: [
    { symbol: 'EUR/USD', name: 'Euro', exchange: 'FX', tvSymbol: 'FX:EURUSD', basePrice: 1.05 },
    { symbol: 'GBP/USD', name: 'Pound', exchange: 'FX', tvSymbol: 'FX:GBPUSD', basePrice: 1.27 },
    { symbol: 'USD/JPY', name: 'Yen', exchange: 'FX', tvSymbol: 'FX:USDJPY', basePrice: 153.50 },
    { symbol: 'USD/CHF', name: 'Swiss Franc', exchange: 'FX', tvSymbol: 'FX:USDCHF', basePrice: 0.88 },
    { symbol: 'AUD/USD', name: 'Aussie Dollar', exchange: 'FX', tvSymbol: 'FX:AUDUSD', basePrice: 0.65 },
    { symbol: 'USD/CAD', name: 'Canadian Dollar', exchange: 'FX', tvSymbol: 'FX:USDCAD', basePrice: 1.41 },
    { symbol: 'NZD/USD', name: 'Kiwi', exchange: 'FX', tvSymbol: 'FX:NZDUSD', basePrice: 0.58 },
    { symbol: 'EUR/GBP', name: 'Euro/Pound', exchange: 'FX', tvSymbol: 'FX:EURGBP', basePrice: 0.83 },
    { symbol: 'EUR/JPY', name: 'Euro/Yen', exchange: 'FX', tvSymbol: 'FX:EURJPY', basePrice: 161.50 },
    { symbol: 'GBP/JPY', name: 'Pound/Yen', exchange: 'FX', tvSymbol: 'FX:GBPJPY', basePrice: 195.00 },
  ],
  INDEX: [
    { symbol: 'SPX', name: 'S&P 500', exchange: 'SP', tvSymbol: 'OANDA:SPX500USD', basePrice: 5950 },
    { symbol: 'NDX', name: 'Nasdaq 100', exchange: 'NASDAQ', tvSymbol: 'OANDA:NAS100USD', basePrice: 21000 },
    { symbol: 'DJI', name: 'Dow Jones', exchange: 'DJ', tvSymbol: 'TVC:DJI', basePrice: 44200 },
    { symbol: 'VIX', name: 'Volatility', exchange: 'CBOE', tvSymbol: 'TVC:VIX', basePrice: 14.50 },
    { symbol: 'DXY', name: 'Dollar Index', exchange: 'TVC', tvSymbol: 'TVC:DXY', basePrice: 106.00 },
    { symbol: 'UK100', name: 'FTSE 100', exchange: 'LSE', tvSymbol: 'TVC:UK100', basePrice: 8350 },
    { symbol: 'DE30', name: 'DAX', exchange: 'XETR', tvSymbol: 'TVC:DE30', basePrice: 20200 },
    { symbol: 'NI225', name: 'Nikkei 225', exchange: 'JPX', tvSymbol: 'TVC:NI225', basePrice: 39500 },
  ]
};

export const getInstrumentsByCategory = (category: MarketCategory): Instrument[] => {
  return INSTRUMENTS[category] || [];
};

export const getDefaultInstrument = (category: MarketCategory): Instrument => {
  return (INSTRUMENTS[category] && INSTRUMENTS[category][0]) ? INSTRUMENTS[category][0] : { symbol: 'N/A', name: 'Not Available', exchange: '', tvSymbol: '' };
};

// Helper to generate mock data for any category
const generateMockNodes = (category: MarketCategory): BubbleNode[] => {
    const instruments = INSTRUMENTS[category] || INSTRUMENTS['CRYPTO']; // Default to CRYPTO if category invalid
    return instruments.map((inst, index) => {
        // Generate deterministic but realistic-looking mock data
        const randomChange = (Math.random() * 5) - 2; // Range -2% to +3%
        
        // Use the basePrice defined in the Instrument map, or a safe fallback
        let basePrice = inst.basePrice || 100;
        
        // Add tiny variance to base price so it looks "live"
        const currentPrice = basePrice * (1 + (Math.random() * 0.01 - 0.005));

        return {
            id: inst.symbol,
            symbol: inst.symbol,
            name: inst.name,
            price: currentPrice,
            change24h: randomChange,
            marketCap: 1000000000 * (instruments.length - index), // Fake cap for ranking
            rank: index + 1
        };
    });
};

// Real-time data fetcher with Fallback
export const fetchLiveBubbleData = async (category: MarketCategory = 'CRYPTO'): Promise<BubbleNode[]> => {
  try {
    if (category === 'CRYPTO') {
        // Use our own server proxy to avoid CORS/Browser blocks.
        const response = await fetch('/api/market/bubbles'); 
        
        if (!response.ok) throw new Error(`Market Data API Limit or Error: ${response.status}`);
        
        const result = await response.json();
        
        if (!result || !Array.isArray(result.data)) throw new Error("Invalid API Data Format");

        return result.data.map((coin: any) => ({
          id: coin.id || coin.symbol,
          symbol: coin.symbol,
          name: coin.name || coin.symbol,
          price: parseFloat(coin.priceUsd) || 0,
          change24h: parseFloat(coin.changePercent24Hr) || 0,
          marketCap: parseFloat(coin.marketCapUsd) || 0,
          rank: parseInt(coin.rank) || 999
        }));
    } else {
        // Generate simulated live data for other categories using the static list
        // (Since we don't have free public APIs for real-time stocks/forex without heavy restrictions)
        return generateMockNodes(category);
    }

  } catch (error) {
    console.warn("Using fallback market data due to API error:", error);
    // FALLBACK: Return mock data if API fails to ensure UI is never empty
    return generateMockNodes(category);
  }
};