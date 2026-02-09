import React, { useState } from 'react';
import { BrainCircuit, ArrowRight, AlertCircle, Zap } from 'lucide-react';
import { StrategyBlock, UserProfile } from '../types';
import { generateMarketStrategy } from '../services/geminiService';
import PaywallModal from './PaywallModal';

interface AIStrategyBuilderProps {
  setBlocks: (blocks: StrategyBlock[]) => void;
  onNavigateToBuilder: () => void;
  user: UserProfile;
  onRefreshUser: () => void; // To update credits after use
}

const AIStrategyBuilder: React.FC<AIStrategyBuilderProps> = ({ setBlocks, onNavigateToBuilder, user, onRefreshUser }) => {
  const [context, setContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ blocks: StrategyBlock[], reasoning: string } | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);

  const handleArchitect = async () => {
    if (!context.trim()) return;

    // CLIENT-SIDE CREDIT CHECK (UX)
    if (user.credits <= 0) {
        setShowPaywall(true);
        return;
    }

    setLoading(true);
    setResult(null);
    try {
      const data = await generateMarketStrategy(context);
      setResult(data);
      onRefreshUser(); // Sync new credit balance
    } catch (e: any) {
      if (e.message.includes('402')) {
          setShowPaywall(true);
      } else {
          console.error(e);
          alert("Strategy generation failed. Please try again.");
      }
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
        {showPaywall && (
            <PaywallModal 
                featureName="AI Strategy Architect" 
                onClose={() => setShowPaywall(false)} 
                onUpgrade={() => {
                    // Redirect to settings is handled by parent, here we just close or show message
                    setShowPaywall(false);
                    alert("Please go to Settings > Subscription to upgrade or top up credits.");
                }} 
            />
        )}

        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/circuit-board.png')]"></div>

        <div className="flex-1 p-4 md:p-8 overflow-y-auto z-10 w-full relative">
            <div className="max-w-3xl mx-auto pb-20 md:pb-0">
                <div className="mb-8 text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-purple-600 mb-4 shadow-lg shadow-purple-600/30">
                        <BrainCircuit size={24} className="text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-2">AI Drafting Assistant</h1>
                    <p className="text-slate-400 max-w-lg mx-auto text-sm md:text-base">
                        Describe your market thesis. The Assistant will draft a preliminary strategy structure.
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-full px-4 py-1">
                        <Zap size={12} className="text-yellow-500" />
                        <span className="text-xs font-bold text-slate-300">Balance: {user.credits} Credits</span>
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 md:p-6 shadow-2xl mb-8">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Market Context / Thesis</label>
                    <textarea 
                        value={context}
                        onChange={(e) => setContext(e.target.value)}
                        placeholder="e.g., Bitcoin is approaching a key resistance at 68k with declining volume..."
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
                            <>
                                Draft Strategy <span className="opacity-70 text-xs font-normal bg-black/20 px-2 py-0.5 rounded ml-2">1 Credit</span>
                            </>
                        )}
                    </button>
                </div>

                {result && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 md:p-6 mb-6">
                            <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                                <AlertCircle size={20} className="text-yellow-500" /> Assistant's Reasoning
                            </h3>
                            <div className="prose prose-invert prose-sm text-slate-300 max-w-none">
                                <p>{result.reasoning}</p>
                            </div>
                            </div>

                            <div className="flex justify-center mt-6">
                            <button 
                                onClick={handleApply}
                                className="w-full md:w-auto bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-green-900/20 hover:scale-105 transition-transform flex items-center justify-center gap-2"
                            >
                                Open in Builder for Review <ArrowRight size={18} />
                            </button>
                            </div>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default AIStrategyBuilder;