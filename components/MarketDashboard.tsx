import React, { useEffect, useState } from 'react';
import { Globe, TrendingUp, TrendingDown, RefreshCcw, ExternalLink, Zap, AlertTriangle, Settings2, X, Save, RotateCcw } from 'lucide-react';
import { getMarketNews } from '../services/geminiService';
import { NewsItem, TrendingTicker } from '../types';
import Cookies from 'js-cookie';

const encode = (str: string): string => {
    try {
        // This handles unicode characters correctly.
        return btoa(unescape(encodeURIComponent(str)));
    } catch (e) {
        // Fallback for environments where unescape/encodeURIComponent might fail.
        return btoa(str);
    }
};

const decode = (str: string): string => {
    try {
        // This handles unicode characters correctly.
        return decodeURIComponent(escape(atob(str)));
    } catch (e) {
        // Fallback for environments where unescape/encodeURIComponent might fail.
        return atob(str);
    }
};

const DEFAULT_PROMPT = `You are a financial news analyst.
1. Find the top 5 most important and recent news headlines (last 24 hours) affecting the Crypto and Global Financial markets using Google Search.
2. Identify 3 currently trending/gaining financial instruments.
3. Identify 3 currently top losing/underperforming financial instruments.

The system will enforce a strict JSON schema for the output containing: news, marketSummary, trending, losers.`;

const MarketDashboard: React.FC = () => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [trending, setTrending] = useState<TrendingTicker[]>([]);
  const [losers, setLosers] = useState<TrendingTicker[]>([]);
  const [marketSummary, setMarketSummary] = useState('');
  const [tokenUsage, setTokenUsage] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  
  // Prompt Configuration State
  const [showConfig, setShowConfig] = useState(false);
  const [customPrompt, setCustomPrompt] = useState<string>('');

  const fetchNews = async () => {
    setLoading(true);
    
    // Determine which prompt to use
    const savedPromptCookie = Cookies.get('capital_flow_market_prompt');
    let promptToUse: string | undefined = undefined;

    if (savedPromptCookie) {
        try {
            const decodedPrompt = decode(savedPromptCookie);
            if (decodedPrompt && decodedPrompt !== DEFAULT_PROMPT) {
                promptToUse = decodedPrompt;
            }
        } catch (e) {
            console.error("Failed to decode prompt from cookie for fetching news", e);
        }
    } else {
        promptToUse = DEFAULT_PROMPT;
    }
    
    const data = await getMarketNews(promptToUse);
    setNews(data.news);
    setTrending(data.trending);
    setLosers(data.losers || []); 
    setMarketSummary(data.marketSummary);
    setTokenUsage(data.tokenUsage);
    setLoading(false);
  };

  const forceRefresh = () => {
    // The service `getMarketNews` might be using its own caching mechanism (e.g. localStorage).
    // This only clears the cache key this component is aware of.
    // To fully switch to cookies, the service would also need to be updated.
    Cookies.remove('capital_flow_market_data_cache');
    fetchNews();
  };

  const savePrompt = () => {
    // Set cookie with a 1-year expiry.
    Cookies.set('capital_flow_market_prompt', encode(customPrompt), { expires: 365 });
    setShowConfig(false);
    // Force a fetch with the new prompt
    forceRefresh(); 
  };

  const resetPrompt = () => {
    setCustomPrompt(DEFAULT_PROMPT);
    Cookies.remove('capital_flow_market_prompt');
  };

  useEffect(() => {
    fetchNews();
  }, []);

  return (
    <div className="flex-1 h-full bg-slate-950 overflow-hidden flex flex-col relative">
      
      {/* Prompt Configuration Modal */}
      {showConfig && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
              <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-2xl w-full flex flex-col max-h-[90vh]">
                  <div className="flex items-center justify-between p-6 border-b border-slate-800">
                      <div>
                          <h2 className="text-lg font-bold text-white flex items-center gap-2">
                              <Settings2 className="text-blue-500" /> AI System Instructions
                          </h2>
                          <p className="text-slate-400 text-xs mt-1">Modify how the AI gathers and analyzes market data.</p>
                      </div>
                      <button onClick={() => setShowConfig(false)} className="text-slate-500 hover:text-white transition-colors">
                          <X size={24} />
                      </button>
                  </div>
                  <div className="p-6 overflow-y-auto">
                      <div className="bg-blue-900/10 border border-blue-500/20 rounded-lg p-3 mb-4">
                          <p className="text-xs text-blue-200">
                              <Zap size={12} className="inline mr-1"/>
                              Changing this instruction allows you to focus on specific markets (e.g., "Focus only on AI tokens") or change the analysis style.
                          </p>
                      </div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">System Instruction / Prompt</label>
                      <textarea 
                          value={customPrompt}
                          onChange={(e) => setCustomPrompt(e.target.value)}
                          className="w-full h-64 bg-slate-950 border border-slate-700 rounded-lg p-4 text-sm font-mono text-slate-300 focus:outline-none focus:border-blue-500 resize-none"
                      />
                  </div>
                  <div className="p-6 border-t border-slate-800 flex items-center justify-between bg-slate-900 rounded-b-xl">
                      <button 
                          onClick={resetPrompt}
                          className="text-slate-500 hover:text-white text-sm flex items-center gap-2 px-3 py-2 rounded hover:bg-slate-800 transition-colors"
                      >
                          <RotateCcw size={14} /> Reset to Default
                      </button>
                      <button 
                          onClick={savePrompt}
                          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-blue-900/20 transition-all"
                      >
                          <Save size={16} /> Save & Refresh Data
                      </button>
                  </div>
              </div>
          </div>
      )}

      <div className="p-6 border-b border-slate-800 bg-slate-900 flex justify-between items-center">
        <div>
           <h1 className="text-xl font-bold text-white flex items-center gap-2">
             <Globe className="text-blue-500" /> Market Intelligence
           </h1>
           <p className="text-xs text-slate-400 mt-1 hidden sm:block">Real-time insights powered by Gemini Google Search</p>
        </div>
        <div className="flex items-center gap-3">
             <button
                onClick={() => setShowConfig(true)}
                title="Configure AI Instructions"
                className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-blue-400 transition-colors border border-slate-700"
             >
                <Settings2 size={18} />
             </button>
            <div className="flex flex-col items-end gap-1">
                <button 
                onClick={forceRefresh} 
                disabled={loading}
                title="Force Refresh (Clears Cache)"
                className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors border border-slate-700"
                >
                <RefreshCcw size={18} className={loading ? "animate-spin" : ""} />
                </button>
                {tokenUsage > 0 && (
                    <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                    <Zap size={10} className="text-yellow-500/50" /> {tokenUsage}
                    </span>
                )}
            </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {/* Market Sentiment Hero */}
        <div className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Zap size={100} />
          </div>
          <h2 className="text-sm font-bold text-blue-400 uppercase tracking-wider mb-2">Global Market Sentiment</h2>
          {loading ? (
             <div className="space-y-2">
                <div className="h-4 w-full bg-slate-800 rounded animate-pulse"></div>
                <div className="h-4 w-2/3 bg-slate-800 rounded animate-pulse"></div>
             </div>
          ) : (
             <p className="text-base md:text-lg text-slate-200 font-medium leading-relaxed max-w-4xl">
               {marketSummary}
             </p>
          )}
        </div>

        {/* Dynamic Trending Tickers (Gainers) */}
        <div>
            <h3 className="text-xs font-bold text-green-500 uppercase tracking-wider mb-3 flex items-center gap-2">
               <TrendingUp size={14}/> Top Gainers
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {loading ? (
                [1, 2, 3, 4].map(i => (
                    <div key={i} className="h-20 bg-slate-900 rounded-lg animate-pulse border border-slate-800"></div>
                ))
            ) : (
                trending.length > 0 ? (
                    trending.map((ticker, i) => (
                        <div key={i} className="bg-slate-900 border border-slate-800 p-4 rounded-lg flex items-center justify-between group hover:border-green-500/50 transition-colors">
                        <div>
                            <div className="font-bold text-slate-400 text-xs">{ticker.symbol}</div>
                            <div className="font-mono text-white text-lg">{ticker.price}</div>
                        </div>
                        <div className="flex items-center gap-1 text-sm font-bold text-green-500">
                            <TrendingUp size={16} />
                            {ticker.change}
                        </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-1 sm:col-span-2 md:col-span-4 text-center text-xs text-slate-500 py-4 border border-dashed border-slate-800 rounded-lg">
                        No gainers data available
                    </div>
                )
            )}
            </div>
        </div>

        {/* Dynamic Losing Tickers */}
        <div>
            <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider mb-3 flex items-center gap-2">
               <TrendingDown size={14}/> Top Losers
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {loading ? (
                [1, 2, 3, 4].map(i => (
                    <div key={i} className="h-20 bg-slate-900 rounded-lg animate-pulse border border-slate-800"></div>
                ))
            ) : (
                losers.length > 0 ? (
                    losers.map((ticker, i) => (
                        <div key={i} className="bg-slate-900 border border-slate-800 p-4 rounded-lg flex items-center justify-between group hover:border-red-500/50 transition-colors">
                        <div>
                            <div className="font-bold text-slate-400 text-xs">{ticker.symbol}</div>
                            <div className="font-mono text-white text-lg">{ticker.price}</div>
                        </div>
                        <div className="flex items-center gap-1 text-sm font-bold text-red-500">
                            <TrendingDown size={16} />
                            {ticker.change}
                        </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-1 sm:col-span-2 md:col-span-4 text-center text-xs text-slate-500 py-4 border border-dashed border-slate-800 rounded-lg">
                        No losers data available
                    </div>
                )
            )}
            </div>
        </div>

        {/* News Feed - 5 Items */}
        <div>
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Trending Headlines (Top 5)</h3>
          <div className="grid gap-4">
            {loading ? (
              [1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-slate-900 rounded-xl animate-pulse border border-slate-800"></div>
              ))
            ) : (
              news.length > 0 ? (
                news.map((item, idx) => (
                  <div key={idx} className={`bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-xl p-5 transition-all group ${item.source === 'System' ? 'border-red-900/50 bg-red-900/10' : ''}`}>
                    <div className="flex justify-between items-start">
                       <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                             {item.source === 'System' ? (
                                <span className="text-xs font-bold text-red-400 bg-red-400/10 px-2 py-0.5 rounded flex items-center gap-1">
                                    <AlertTriangle size={12} /> System Error
                                </span>
                             ) : (
                                <span className="text-xs font-bold text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded">{item.source}</span>
                             )}
                             <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                               item.sentiment === 'Bullish' ? 'border-green-500/30 text-green-500' :
                               item.sentiment === 'Bearish' ? 'border-red-500/30 text-red-500' :
                               'border-slate-500/30 text-slate-500'
                             }`}>
                               {item.sentiment}
                             </span>
                          </div>
                          <h4 className="text-base font-semibold text-white mb-2 group-hover:text-blue-400 transition-colors">
                            {item.title}
                          </h4>
                          <p className="text-sm text-slate-400 leading-relaxed mb-3">
                            {item.summary}
                          </p>
                          {item.url && item.url !== '' && (
                              <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center text-xs text-blue-500 hover:underline gap-1">
                                  Read full story <ExternalLink size={12} />
                              </a>
                          )}
                       </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl text-slate-500">
                    No news data available.
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketDashboard;