import React, { useState } from 'react';
import { BrainCircuit, ArrowRight, CheckCircle2, AlertCircle, BarChart, TrendingUp, Newspaper, CandlestickChart, Activity, Layers, Hash, Info, ChevronUp, X } from 'lucide-react';
import { StrategyBlock } from '../types';
import { generateMarketStrategy } from '../services/geminiService';

interface AIStrategyBuilderProps {
  setBlocks: (blocks: StrategyBlock[]) => void;
  onNavigateToBuilder: () => void;
}

const RULES = [
  { id: 1, title: 'Trend Analysis', desc: 'Always trade with the prevailing trend (MA, ADX).', icon: <TrendingUp size={18} />, priority: 'Highest' },
  { id: 2, title: 'News & Sentiment', desc: 'Major events override technicals.', icon: <Newspaper size={18} />, priority: 'High' },
  { id: 3, title: 'Candlestick Patterns', desc: 'Reversals/Continuations confirmed by volume.', icon: <CandlestickChart size={18} />, priority: 'High' },
  { id: 4, title: 'Fibonacci Levels', desc: 'Key retracement & extension levels (0.382, 0.618).', icon: <Hash size={18} />, priority: 'Medium' },
  { id: 5, title: 'Volume Profile', desc: 'Confirm breakouts/reversals with volume.', icon: <BarChart size={18} />, priority: 'Medium' },
  { id: 6, title: 'Sentiment Indicators', desc: 'Fear & Greed index for context.', icon: <Activity size={18} />, priority: 'Low' },
  { id: 7, title: 'Divergences', desc: 'Confirmation only, not reliable alone.', icon: <Layers size={18} />, priority: 'Lowest' },
];

const AIStrategyBuilder: React.FC<AIStrategyBuilderProps> = ({ setBlocks, onNavigateToBuilder }) => {
  const [context, setContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ blocks: StrategyBlock[], reasoning: string } | null>(null);
  
  // Mobile state
  const [rulesOpen, setRulesOpen] = useState(false);

  const handleArchitect = async () => {
    if (!context.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const data = await generateMarketStrategy(context);
      setResult(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (result) {
      setBlocks(result.blocks);
      onNavigateToBuilder();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 overflow-hidden relative">
        {/* Background Texture */}
        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/circuit-board.png')]"></div>

        {/* Mobile Header for Rules Toggle */}
        <div className="md:hidden bg-slate-900 border-b border-slate-800 p-3 flex justify-between items-center z-20 shrink-0">
             <button 
                onClick={() => setRulesOpen(!rulesOpen)}
                className="flex items-center gap-2 text-sm text-blue-400 px-3 py-2 bg-blue-900/20 rounded-lg font-medium w-full justify-center transition-colors hover:bg-blue-900/30"
             >
                {rulesOpen ? <ChevronUp size={16}/> : <Info size={16}/>}
                {rulesOpen ? 'Hide Strategy Rules' : 'View Strategy Constitution'}
             </button>
        </div>

        <div className="flex h-full flex-col md:flex-row relative overflow-hidden">
            {/* Left Panel: The Rules */}
            <div className={`
                bg-slate-900 border-r border-slate-800 flex flex-col z-30 transition-all duration-300
                md:w-80 md:h-full md:relative md:flex
                ${rulesOpen ? 'absolute inset-0' : 'hidden'}
            `}>
                <div className="p-6 overflow-y-auto h-full">
                    {/* Mobile Close Header */}
                    <div className="flex justify-between items-center md:hidden mb-6 border-b border-slate-800 pb-4">
                        <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                             Strategy Constitution
                        </h2>
                        <button onClick={() => setRulesOpen(false)} className="text-slate-500 hover:text-white">
                            <X size={20} />
                        </button>
                    </div>

                    <h2 className="hidden md:flex text-sm font-bold text-slate-400 uppercase tracking-wider mb-6 items-center gap-2">
                        <CheckCircle2 size={16} className="text-blue-500"/> Strategy Constitution
                    </h2>
                    
                    <div className="space-y-4">
                        {RULES.map((rule) => (
                            <div key={rule.id} className="relative group">
                                <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l ${
                                    rule.priority === 'Highest' ? 'bg-red-500' :
                                    rule.priority === 'High' ? 'bg-orange-500' :
                                    rule.priority === 'Medium' ? 'bg-yellow-500' : 'bg-blue-500'
                                }`} />
                                <div className="bg-slate-800 p-4 rounded-r border border-slate-700/50 group-hover:border-slate-600 transition-all pl-5">
                                    <div className="flex items-center justify-between mb-1">
                                        <div className="flex items-center gap-2 text-slate-200 font-semibold text-sm">
                                            {rule.icon}
                                            {rule.title}
                                        </div>
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono uppercase ${
                                             rule.priority === 'Highest' ? 'bg-red-500/20 text-red-400' :
                                             rule.priority === 'High' ? 'bg-orange-500/20 text-orange-400' :
                                             rule.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-blue-500/20 text-blue-400'
                                        }`}>{rule.id}</span>
                                    </div>
                                    <p className="text-xs text-slate-400 leading-relaxed">{rule.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content: Architect Interface */}
            <div className="flex-1 p-4 md:p-8 overflow-y-auto z-10 w-full relative">
                <div className="max-w-3xl mx-auto pb-20 md:pb-0">
                    <div className="mb-8 text-center">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-purple-600 mb-4 shadow-lg shadow-purple-600/30">
                            <BrainCircuit size={24} className="text-white" />
                        </div>
                        <h1 className="text-2xl font-bold text-white mb-2">AI Strategy Architect</h1>
                        <p className="text-slate-400 max-w-lg mx-auto text-sm md:text-base">
                            Describe your market thesis. The AI will construct a mathematically sound strategy pipeline adhering strictly to the 7 Priority Rules.
                        </p>
                    </div>

                    {/* Input Area */}
                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 md:p-6 shadow-2xl mb-8">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Market Context / Thesis</label>
                        <textarea 
                            value={context}
                            onChange={(e) => setContext(e.target.value)}
                            placeholder="e.g., Bitcoin is approaching a key resistance at 68k with declining volume, but news sentiment is bullish. I want to catch a potential breakout or a rejection confirmed by RSI divergence."
                            className="w-full bg-slate-950 text-white p-4 rounded-lg border border-slate-800 focus:outline-none focus:border-purple-500 min-h-[150px] mb-4 text-sm font-sans resize-none placeholder:text-slate-600"
                        />
                        <button 
                            onClick={handleArchitect}
                            disabled={loading || !context.trim()}
                            className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <><span className="animate-pulse">Thinking...</span></>
                            ) : (
                                <>Generate Strategy Pipeline <BrainCircuit size={18} /></>
                            )}
                        </button>
                    </div>

                    {/* Results Area */}
                    {result && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                             <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 md:p-6 mb-6">
                                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                                    <AlertCircle size={20} className="text-yellow-500" /> Architect's Reasoning
                                </h3>
                                <div className="prose prose-invert prose-sm text-slate-300 max-w-none">
                                    <p>{result.reasoning}</p>
                                </div>
                             </div>

                             <div className="space-y-2 mb-8">
                                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Proposed Pipeline</h3>
                                {result.blocks.map((block, i) => (
                                    <div key={i} className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
                                        <div className="flex-1 bg-slate-800 border border-slate-700 p-3 rounded flex flex-col md:flex-row md:items-center justify-between gap-2">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-2 h-2 rounded-full shrink-0 ${
                                                    block.type === 'INDICATOR' ? 'bg-purple-500' :
                                                    block.type === 'CONDITION' ? 'bg-yellow-500' : 'bg-green-500'
                                                }`} />
                                                <span className="font-bold text-slate-200">{block.name}</span>
                                                <div className="hidden md:block">
                                                    <span className="text-xs font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded ml-2">
                                                        {JSON.stringify(block.params)}
                                                    </span>
                                                </div>
                                            </div>
                                            
                                            {/* Mobile Params display */}
                                            <div className="md:hidden">
                                                <span className="text-xs font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded break-all">
                                                    {JSON.stringify(block.params)}
                                                </span>
                                            </div>

                                            <span className="text-xs text-slate-400 italic border-t md:border-t-0 border-slate-700 pt-1 md:pt-0 mt-1 md:mt-0">{block.description}</span>
                                        </div>
                                        {i < result.blocks.length - 1 && (
                                            <div className="text-slate-600 flex justify-center py-1 md:py-0">
                                                <ArrowRight size={16} className="transform rotate-90 md:rotate-0" />
                                            </div>
                                        )}
                                    </div>
                                ))}
                             </div>

                             <div className="flex justify-center">
                                <button 
                                    onClick={handleApply}
                                    className="w-full md:w-auto bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-green-900/20 hover:scale-105 transition-transform flex items-center justify-center gap-2"
                                >
                                    Open in Strategy Builder <ArrowRight size={18} />
                                </button>
                             </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
};

export default AIStrategyBuilder;