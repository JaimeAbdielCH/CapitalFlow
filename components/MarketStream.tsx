import React, { useState, useEffect } from 'react';
import { Activity, ChevronDown, BarChart3, Star, Clock } from 'lucide-react';
import TradingViewWidget from './TradingViewWidget';
import { 
  CATEGORIES, 
  MarketCategory, 
  getInstrumentsByCategory, 
  getDefaultInstrument, 
  Instrument 
} from '../services/marketDataService';

interface MarketStreamProps {
    isPro: boolean;
}

const MarketStream: React.FC<MarketStreamProps> = ({ isPro }) => {
  const [category, setCategory] = useState<MarketCategory | 'FAVORITES'>('CRYPTO');
  const [instrument, setInstrument] = useState<Instrument | null>(getDefaultInstrument('CRYPTO'));
  const [availableInstruments, setAvailableInstruments] = useState<Instrument[]>(getInstrumentsByCategory('CRYPTO'));
  const [interval, setInterval] = useState(isPro ? 'D' : 'D'); // Default
  const [favorites, setFavorites] = useState<Instrument[]>([]);

  useEffect(() => {
    const savedFavs = localStorage.getItem('capital_flow_favorites');
    if (savedFavs) {
        try { setFavorites(JSON.parse(savedFavs)); } catch (e) {}
    }
  }, []);

  useEffect(() => {
      if (category === 'FAVORITES') {
          setAvailableInstruments(favorites);
      } else {
          setAvailableInstruments(getInstrumentsByCategory(category as MarketCategory));
      }
  }, [category, favorites]);

  useEffect(() => {
      if (availableInstruments.length > 0) {
          if (!instrument || !availableInstruments.find(i => i.symbol === instrument.symbol)) {
              setInstrument(availableInstruments[0]);
          }
      } else {
          setInstrument(null);
      }
  }, [availableInstruments, instrument]);

  const toggleFavorite = () => {
      if (!instrument) return;
      const isFav = favorites.some(f => f.symbol === instrument.symbol);
      let newFavs = isFav ? favorites.filter(f => f.symbol !== instrument.symbol) : [...favorites, instrument];
      setFavorites(newFavs);
      localStorage.setItem('capital_flow_favorites', JSON.stringify(newFavs));
  };

  const isCurrentFavorite = instrument ? favorites.some(f => f.symbol === instrument.symbol) : false;

  const timeframes = [
    { label: '15m', value: '15', proOnly: false },
    { label: '1H', value: '60', proOnly: false },
    { label: '4H', value: '240', proOnly: false },
    { label: '1D', value: 'D', proOnly: false },
    { label: '1W', value: 'W', proOnly: false },
  ];

  return (
    <div className="flex-1 bg-slate-950 flex flex-col h-full relative">
      {/* Delayed Data Banner for Free Users */}
      {!isPro && (
          <div className="bg-yellow-600/20 border-b border-yellow-600/30 px-4 py-1 flex items-center justify-center gap-2 text-xs font-bold text-yellow-500">
              <Clock size={12} />
              <span>Hobbyist Plan: Market Data Delayed 15 Minutes. Upgrade to Trader for Real-time.</span>
          </div>
      )}

      {/* Header / Controls */}
      <div className="p-4 border-b border-slate-800 bg-slate-900 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <Activity className="text-blue-500" /> Market Stream
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block">
                {isPro ? "Real-time Live Feed" : "Delayed Technical Charting"}
            </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Selectors Omitted for Brevity - Keeping functionality same as before */}
          <div className="relative min-w-[140px] flex-1 md:flex-none">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full bg-slate-800 text-white text-sm border border-slate-700 rounded-lg px-3 py-2 appearance-none focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="FAVORITES">★ Favorites</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
          </div>

          <div className="relative min-w-[160px] flex-1 md:flex-none">
            <select
              value={instrument?.symbol || ''}
              onChange={(e) => {
                const selected = availableInstruments.find(i => i.symbol === e.target.value);
                if (selected) setInstrument(selected);
              }}
              disabled={!instrument}
              className="w-full bg-slate-950 text-blue-400 font-mono text-sm border border-slate-700 rounded-lg px-3 py-2 appearance-none focus:outline-none focus:border-blue-500 cursor-pointer font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {availableInstruments.map(i => <option key={i.symbol} value={i.symbol}>{i.symbol}</option>)}
              {!instrument && <option>No Instruments</option>}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
          </div>
            
          <button
            onClick={toggleFavorite}
            disabled={!instrument}
            className={`p-2 rounded-lg border transition-all flex items-center justify-center ${
                isCurrentFavorite
                ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-500'
                : 'bg-slate-800 border-slate-700 text-slate-600 hover:text-yellow-500 hover:border-yellow-500/30'
            }`}
          >
            <Star size={18} fill={isCurrentFavorite ? "currentColor" : "none"} />
          </button>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="flex-1 p-0 md:p-4 flex flex-col min-h-0 bg-slate-950">
        <div className="flex-1 flex flex-col border-0 md:border border-slate-800 md:rounded-xl overflow-hidden bg-slate-900 shadow-2xl relative">
          
          {instrument ? (
              <>
                <div className="h-12 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 flex-shrink-0">
                    <div className="flex items-center gap-2">
                        <BarChart3 size={16} className="text-slate-500" />
                        <span className="text-sm font-bold text-white ml-2">{instrument.name}</span>
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {timeframes.map((tf) => (
                        <button
                        key={tf.value}
                        onClick={() => setInterval(tf.value)}
                        className={`text-xs px-2.5 py-1 rounded transition-colors whitespace-nowrap ${
                            interval === tf.value 
                            ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-900/20' 
                            : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                        }`}
                        >
                        {tf.label}
                        </button>
                    ))}
                    </div>
                </div>

                <div className="flex-1 relative w-full h-full bg-slate-950">
                    <TradingViewWidget 
                        key={`${instrument.tvSymbol}-${interval}`} 
                        symbol={instrument.tvSymbol} 
                        theme="Dark" 
                        interval={interval}
                    />
                </div>
              </>
          ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-600 p-6 text-center">
                  <p className="text-lg font-medium text-slate-400">No active instrument</p>
              </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MarketStream;