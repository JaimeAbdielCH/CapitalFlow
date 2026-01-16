import React, { useState, useEffect } from 'react';
import { Activity, Globe, ChevronDown, BarChart3, Star } from 'lucide-react';
import TradingViewWidget from './TradingViewWidget';
import { 
  CATEGORIES, 
  MarketCategory, 
  getInstrumentsByCategory, 
  getDefaultInstrument, 
  Instrument 
} from '../services/marketDataService';

const MarketPreview: React.FC = () => {
  const [category, setCategory] = useState<MarketCategory | 'FAVORITES'>('CRYPTO');
  const [instrument, setInstrument] = useState<Instrument | null>(getDefaultInstrument('CRYPTO'));
  const [availableInstruments, setAvailableInstruments] = useState<Instrument[]>(getInstrumentsByCategory('CRYPTO'));
  const [interval, setInterval] = useState('D');
  const [favorites, setFavorites] = useState<Instrument[]>([]);

  // Load favorites from local storage on mount
  useEffect(() => {
    const savedFavs = localStorage.getItem('capital_flow_favorites');
    if (savedFavs) {
        try {
            setFavorites(JSON.parse(savedFavs));
        } catch (e) {
            console.error("Error loading favorites", e);
        }
    }
  }, []);

  // Sync available instruments list based on category selection
  useEffect(() => {
      if (category === 'FAVORITES') {
          setAvailableInstruments(favorites);
      } else {
          setAvailableInstruments(getInstrumentsByCategory(category as MarketCategory));
      }
  }, [category, favorites]);

  // Ensure a valid instrument is selected when the list changes
  useEffect(() => {
      if (availableInstruments.length > 0) {
          // If current instrument is null or not in the new list, select the first one
          // We check by symbol to ensure object equality issues don't trigger unnecessary updates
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
      let newFavs;
      
      if (isFav) {
          newFavs = favorites.filter(f => f.symbol !== instrument.symbol);
      } else {
          newFavs = [...favorites, instrument];
      }
      
      setFavorites(newFavs);
      localStorage.setItem('capital_flow_favorites', JSON.stringify(newFavs));
  };

  const isCurrentFavorite = instrument ? favorites.some(f => f.symbol === instrument.symbol) : false;

  const timeframes = [
    { label: '15m', value: '15' },
    { label: '1H', value: '60' },
    { label: '4H', value: '240' },
    { label: '1D', value: 'D' },
  ];

  return (
    <div className="w-80 bg-slate-900 border-l border-slate-800 flex flex-col h-full shadow-2xl z-10">
      {/* Header / Controls */}
      <div className="p-4 border-b border-slate-800 bg-slate-900 flex-shrink-0">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Globe size={14} /> Market Data
        </h2>

        <div className="space-y-3">
          {/* Category Selector */}
          <div className="relative">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full bg-slate-800 text-white text-sm border border-slate-700 rounded-lg px-3 py-2 appearance-none focus:outline-none focus:border-blue-500 transition-colors cursor-pointer"
            >
              <option value="FAVORITES">★ Favorites</option>
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
          </div>

          {/* Instrument Selector & Favorite Toggle */}
          <div className="flex gap-2">
            <div className="relative flex-1">
                <select
                value={instrument?.symbol || ''}
                onChange={(e) => {
                    const selected = availableInstruments.find(i => i.symbol === e.target.value);
                    if (selected) setInstrument(selected);
                }}
                disabled={!instrument}
                className="w-full bg-slate-950 text-blue-400 font-mono text-sm border border-slate-700 rounded-lg px-3 py-2 appearance-none focus:outline-none focus:border-blue-500 transition-colors cursor-pointer font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                {availableInstruments.map(i => (
                    <option key={i.symbol} value={i.symbol}>{i.symbol}</option>
                ))}
                {!instrument && <option>No Instruments</option>}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
            </div>
            
            <button
                onClick={toggleFavorite}
                disabled={!instrument}
                className={`px-2.5 rounded-lg border transition-all flex items-center justify-center ${
                    isCurrentFavorite
                    ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-500'
                    : 'bg-slate-950 border-slate-700 text-slate-600 hover:text-yellow-500 hover:border-yellow-500/30'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
                title={isCurrentFavorite ? "Remove from Favorites" : "Add to Favorites"}
            >
                <Star size={16} fill={isCurrentFavorite ? "currentColor" : "none"} />
            </button>
          </div>
        </div>
      </div>

      {/* Frame for Graph Information */}
      <div className="flex-1 p-3 flex flex-col min-h-0 bg-slate-900 overflow-hidden">
        <div className="flex-1 flex flex-col border border-slate-700 rounded-xl overflow-hidden bg-slate-950 shadow-inner relative">
          
          {instrument ? (
              <>
                {/* Chart Header / Frame Toolbar */}
                <div className="h-10 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-3 flex-shrink-0">
                    <div className="flex items-center gap-2">
                        <BarChart3 size={14} className="text-slate-500" />
                        <span className="text-[10px] font-mono text-slate-400">CHART</span>
                    </div>
                    <div className="flex items-center gap-1">
                    {timeframes.map((tf) => (
                        <button
                        key={tf.value}
                        onClick={() => setInterval(tf.value)}
                        className={`text-[10px] px-2 py-0.5 rounded transition-colors ${
                            interval === tf.value 
                            ? 'bg-blue-600 text-white font-medium' 
                            : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                        }`}
                        >
                        {tf.label}
                        </button>
                    ))}
                    </div>
                </div>

                {/* Chart Viewport */}
                <div className="flex-1 relative w-full h-full bg-slate-950">
                    <TradingViewWidget 
                        key={`${instrument.tvSymbol}-${interval}`} 
                        symbol={instrument.tvSymbol} 
                        theme="Dark" 
                        interval={interval}
                    />
                    {/* Decorational Frame Lines */}
                    <div className="pointer-events-none absolute inset-0 border border-slate-800/50 z-10 rounded-b-xl" />
                </div>
              </>
          ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-600 p-6 text-center">
                  <Star size={32} className="mb-3 opacity-20" />
                  <p className="text-sm font-medium">No favorites selected</p>
                  <p className="text-xs mt-1 max-w-[200px]">Add instruments to your favorites to access them quickly here.</p>
                  {category === 'FAVORITES' && (
                      <button 
                        onClick={() => setCategory('CRYPTO')}
                        className="mt-4 text-xs bg-blue-600/10 text-blue-500 px-3 py-1.5 rounded hover:bg-blue-600/20 transition-colors"
                      >
                          Browse Markets
                      </button>
                  )}
              </div>
          )}
        </div>
      </div>

      {/* Footer / Quick Info */}
      <div className="p-4 border-t border-slate-800 bg-slate-900 flex-shrink-0">
        <div className="flex items-center justify-between text-xs mb-2">
           <span className="text-slate-500">Exchange</span>
           <span className="text-slate-300 font-mono">{instrument?.exchange || '-'}</span>
        </div>
        <div className="flex items-start gap-2 bg-blue-900/10 border border-blue-500/20 rounded p-2">
          <Activity size={14} className="text-blue-500 mt-0.5 shrink-0" />
          <p className="text-[10px] text-blue-200/70 leading-relaxed">
            {instrument ? 'Market Frame Active. Data stream verified.' : 'Select an instrument to view real-time data.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default MarketPreview;