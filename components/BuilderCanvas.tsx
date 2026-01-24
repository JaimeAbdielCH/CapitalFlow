import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { StrategyBlock, BlockType } from '../types';
import { Plus, Trash2, ArrowRight, Settings, PlayCircle, Zap, Code, Layers, LayoutTemplate, X, CheckCircle, Search, Filter, Edit, Save, ChevronDown, ChevronUp, Diamond, Brain, Clock, ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { generateFreqtradeCode } from '../services/geminiService';
import BuilderOnboarding from './BuilderOnboarding';
import { checkBuilderTourSeen } from '../services/trackingService';

interface BuilderCanvasProps {
  blocks: StrategyBlock[];
  setBlocks: React.Dispatch<React.SetStateAction<StrategyBlock[]>>;
  onGenerateCode: (code: string, explanation: string) => void;
  setLoading: (loading: boolean) => void;
  triggerWalkthrough?: boolean;
}

// Extended type for the library to include categorization
type LibraryBlock = Omit<StrategyBlock, 'id'> & { category: string };

const availableBlocks: LibraryBlock[] = [
  // --- Trend Indicators ---
  { type: BlockType.INDICATOR, category: 'Trend', name: 'SMA', params: { period: 20 }, description: 'Simple Moving Average' },
  { type: BlockType.INDICATOR, category: 'Trend', name: 'EMA', params: { period: 20 }, description: 'Exponential Moving Average' },
  { type: BlockType.INDICATOR, category: 'Trend', name: 'MACD', params: { fast: 12, slow: 26, signal: 9 }, description: 'Moving Average Convergence Divergence' },
  { type: BlockType.INDICATOR, category: 'Trend', name: 'ADX', params: { period: 14 }, description: 'Average Directional Index (Trend Strength)' },
  { type: BlockType.INDICATOR, category: 'Trend', name: 'Parabolic SAR', params: { step: 0.02, max: 0.2 }, description: 'Stop and Reverse' },
  { type: BlockType.INDICATOR, category: 'Trend', name: 'Ichimoku Cloud', params: {}, description: 'Trend identification system' },

  // --- Momentum Indicators ---
  { type: BlockType.INDICATOR, category: 'Momentum', name: 'RSI', params: { period: 14 }, description: 'Relative Strength Index' },
  { type: BlockType.INDICATOR, category: 'Momentum', name: 'Stochastic', params: { k: 14, d: 3, slow: 3 }, description: 'Stochastic Oscillator' },
  { type: BlockType.INDICATOR, category: 'Momentum', name: 'MFI', params: { period: 14 }, description: 'Money Flow Index' },
  { type: BlockType.INDICATOR, category: 'Momentum', name: 'CCI', params: { period: 14 }, description: 'Commodity Channel Index' },
  { type: BlockType.INDICATOR, category: 'Momentum', name: 'Williams %R', params: { period: 14 }, description: 'Williams Percent Range' },
  { type: BlockType.INDICATOR, category: 'Momentum', name: 'TSI', params: { high: 25, low: 13 }, description: 'True Strength Index' },

  // --- Volatility Indicators ---
  { type: BlockType.INDICATOR, category: 'Volatility', name: 'Bollinger Bands', params: { period: 20, stdDev: 2 }, description: 'Volatility Envelopes' },
  { type: BlockType.INDICATOR, category: 'Volatility', name: 'ATR', params: { period: 14 }, description: 'Average True Range' },
  { type: BlockType.INDICATOR, category: 'Volatility', name: 'Keltner Channels', params: { period: 20, multiplier: 2 }, description: 'Volatility-based envelopes' },

  // --- Smart Money & Advanced (SMC) ---
  { type: BlockType.INDICATOR, category: 'Smart Money', name: 'Fair Value Gap (FVG)', params: { timeframe: '1h', mitigation: '50%' }, description: 'Identifies inefficiencies in price delivery' },
  { type: BlockType.INDICATOR, category: 'Smart Money', name: 'Order Block (OB)', params: { timeframe: '4h', type: 'Bullish' }, description: 'Institutional entry zones' },
  { type: BlockType.CONDITION, category: 'Smart Money', name: 'Liquidity Sweep', params: { target: 'Previous High/Low' }, description: 'Detects stop hunts' },
  { type: BlockType.CONDITION, category: 'Smart Money', name: 'Break of Structure (BOS)', params: { type: 'Body Close' }, description: 'Trend continuation signal' },
  { type: BlockType.CONDITION, category: 'Smart Money', name: 'Market Structure Shift', params: { lookback: 20 }, description: 'Reversal confirmation' },
  
  // --- AI & Sentiment ---
  { type: BlockType.INDICATOR, category: 'AI Analysis', name: 'Global Sentiment Score', params: { source: 'News+Social', threshold: 0.5 }, description: 'NLP-derived market sentiment' },
  { type: BlockType.INDICATOR, category: 'AI Analysis', name: 'Dynamic Volatility Bands', params: { model: 'GARCH' }, description: 'AI-adjusted volatility ranges' },
  { type: BlockType.CONDITION, category: 'AI Analysis', name: 'Regime Filter', params: { type: 'Ranging', confidence: 0.8 }, description: 'AI Market Regime Detection' },

  // --- Time & Session ---
  { type: BlockType.CONDITION, category: 'Time/Session', name: 'Time Window', params: { session: 'New York', duration: '60m' }, description: 'Specific trading hours' },
  { type: BlockType.INDICATOR, category: 'Time/Session', name: 'Linear Regression Channel', params: { period: 50 }, description: 'Statistical trend channel' },
  { type: BlockType.CONDITION, category: 'Time/Session', name: 'Identify Manipulation Leg', params: { lookback: 20 }, description: 'CISD Setup Identification' },

  // --- Volume Indicators ---
  { type: BlockType.INDICATOR, category: 'Volume', name: 'OBV', params: {}, description: 'On-Balance Volume' },
  { type: BlockType.INDICATOR, category: 'Volume', name: 'VWAP', params: {}, description: 'Volume Weighted Average Price' },
  { type: BlockType.INDICATOR, category: 'Volume', name: 'Chaikin Money Flow', params: { period: 20 }, description: 'Volume Flow Indicator' },

  // --- Logic / Conditions ---
  { type: BlockType.CONDITION, category: 'Logic', name: 'Crosses Above', params: { value: 0 }, description: 'Signal Crossover' },
  { type: BlockType.CONDITION, category: 'Logic', name: 'Crosses Below', params: { value: 0 }, description: 'Signal Crossunder' },
  { type: BlockType.CONDITION, category: 'Logic', name: 'Is Greater Than', params: { value: 0 }, description: 'Comparison >' },
  { type: BlockType.CONDITION, category: 'Logic', name: 'Is Less Than', params: { value: 0 }, description: 'Comparison <' },
  { type: BlockType.CONDITION, category: 'Logic', name: 'Is Equal To', params: { value: 0 }, description: 'Comparison ==' },
  { type: BlockType.CONDITION, category: 'Logic', name: 'AND', params: {}, description: 'Logical Operator' },
  { type: BlockType.CONDITION, category: 'Logic', name: 'OR', params: {}, description: 'Logical Operator' },
  { type: BlockType.CONDITION, category: 'Logic', name: 'Volume > SMA', params: { period: 20 }, description: 'Volume Spike Check' },

  // --- Execution ---
  { type: BlockType.ACTION, category: 'Execution', name: 'Enter Long', params: { stake: '100%' }, description: 'Open Long Position' },
  { type: BlockType.ACTION, category: 'Execution', name: 'Exit Long', params: { reason: 'Signal' }, description: 'Close Long Position' },
  { type: BlockType.ACTION, category: 'Execution', name: 'Enter Short', params: { stake: '100%' }, description: 'Open Short Position' },
  { type: BlockType.ACTION, category: 'Execution', name: 'Exit Short', params: { reason: 'Signal' }, description: 'Close Short Position' },
  { type: BlockType.ACTION, category: 'Execution', name: 'Stop Loss', params: { value: -0.10 }, description: 'Risk Management' },
  { type: BlockType.ACTION, category: 'Execution', name: 'Take Profit', params: { value: 0.05 }, description: 'Profit Taking' },
];

const TEMPLATES = [
  {
    name: "SMC 2.0 (Smart Money)",
    description: "Focuses on Order Blocks (OB), Fair Value Gaps (FVG), and Liquidity Sweeps. Entries after a Stop Hunt and BOS.",
    difficulty: "Advanced",
    image: "https://images.pexels.com/photos/6801874/pexels-photo-6801874.jpeg?auto=compress&cs=tinysrgb&w=800",
    blocks: [
      { type: BlockType.CONDITION, name: 'Liquidity Sweep', params: { target: 'Previous High/Low' } },
      { type: BlockType.CONDITION, name: 'Break of Structure (BOS)', params: { timeframe: '1h' } },
      { type: BlockType.INDICATOR, name: 'Fair Value Gap (FVG)', params: { mitigation: '50%' } },
      { type: BlockType.ACTION, name: 'Enter Long', params: { stake: '100%', type: 'Limit Order' } },
      { type: BlockType.ACTION, name: 'Stop Loss', params: { value: 'Below Swing Low' } },
      { type: BlockType.ACTION, name: 'Take Profit', params: { value: 'Next Liquidity Pool (1:3 RR)' } }
    ]
  },
  {
    name: "AI-Adaptive Mean Reversion",
    description: "Dynamic volatility ranges. Fades extremes only when Regime Filter (ADX < 25) confirms ranging market.",
    difficulty: "Intermediate",
    image: "https://images.pexels.com/photos/373543/pexels-photo-373543.jpeg?auto=compress&cs=tinysrgb&w=800",
    blocks: [
      { type: BlockType.INDICATOR, name: 'ADX', params: { period: 14 } },
      { type: BlockType.CONDITION, name: 'Is Less Than', params: { value: 25 } },
      { type: BlockType.INDICATOR, name: 'Dynamic Volatility Bands', params: { model: 'GARCH' } },
      { type: BlockType.CONDITION, name: 'Crosses Below', params: { value: 'Lower Band' } },
      { type: BlockType.ACTION, name: 'Enter Long', params: { stake: '100%' } },
      { type: BlockType.ACTION, name: 'Exit Long', params: { reason: 'Mean Reversion' } }
    ]
  },
  {
    name: "CISD (Change in State)",
    description: "Fractal market structure. Identify Manipulation Leg, entry on reversal, target 4.0 StdDev extension.",
    difficulty: "Expert",
    image: "https://images.pexels.com/photos/256381/pexels-photo-256381.jpeg?auto=compress&cs=tinysrgb&w=800",
    blocks: [
      { type: BlockType.CONDITION, name: 'Identify Manipulation Leg', params: { lookback: 20 } },
      { type: BlockType.CONDITION, name: 'Market Structure Shift', params: { confirm: 'Body Close' } },
      { type: BlockType.ACTION, name: 'Enter Long', params: { stake: '100%' } },
      { type: BlockType.ACTION, name: 'Take Profit', params: { method: 'StdDev Extension', value: 4.0 } },
      { type: BlockType.ACTION, name: 'Stop Loss', params: { value: 'Manipulation Leg Low' } }
    ]
  },
  {
    name: "Power Hour Breakout",
    description: "Trades the high-volume breakout of the Linear Regression Channel during the last 60 mins of the session.",
    difficulty: "Intermediate",
    image: "https://images.pexels.com/photos/315938/pexels-photo-315938.jpeg?auto=compress&cs=tinysrgb&w=800",
    blocks: [
      { type: BlockType.CONDITION, name: 'Time Window', params: { session: 'Close', duration: '60m' } },
      { type: BlockType.INDICATOR, name: 'Linear Regression Channel', params: { period: 50 } },
      { type: BlockType.CONDITION, name: 'Crosses Above', params: { value: 'Upper Channel' } },
      { type: BlockType.CONDITION, name: 'Volume > SMA', params: { period: 20 } },
      { type: BlockType.ACTION, name: 'Enter Long', params: { stake: '100%' } }
    ]
  },
  {
    name: "Sentiment-Weighted Momentum",
    description: "Combines technical momentum (RSI) with AI-derived Sentiment Score from news/socials.",
    difficulty: "Advanced",
    image: "https://images.pexels.com/photos/590022/pexels-photo-590022.jpeg?auto=compress&cs=tinysrgb&w=800",
    blocks: [
      { type: BlockType.INDICATOR, name: 'RSI', params: { period: 14 } },
      { type: BlockType.CONDITION, name: 'Is Greater Than', params: { value: 50 } },
      { type: BlockType.INDICATOR, name: 'Global Sentiment Score', params: { source: 'News+Social' } },
      { type: BlockType.CONDITION, name: 'Is Greater Than', params: { value: 0.6 } },
      { type: BlockType.ACTION, name: 'Enter Long', params: { stake: '100%' } },
      { type: BlockType.ACTION, name: 'Exit Long', params: { reason: 'Sentiment Shift' } }
    ]
  },
  {
    name: "RSI Reversal Classic",
    description: "Ideal for beginners. Buys when the asset is oversold (<30) and sells when overbought (>70).",
    difficulty: "Beginner",
    image: "https://images.pexels.com/photos/187041/pexels-photo-187041.jpeg?auto=compress&cs=tinysrgb&w=800",
    blocks: [
      { type: BlockType.INDICATOR, name: 'RSI', params: { period: 14 } },
      { type: BlockType.CONDITION, name: 'Is Less Than', params: { value: 30 } },
      { type: BlockType.ACTION, name: 'Enter Long', params: { stake: '100%' } },
      { type: BlockType.INDICATOR, name: 'RSI', params: { period: 14 } },
      { type: BlockType.CONDITION, name: 'Is Greater Than', params: { value: 70 } },
      { type: BlockType.ACTION, name: 'Exit Long', params: { reason: 'RSI Overbought' } }
    ]
  },
  {
    name: "MACD Trend Rider",
    description: "Follows market momentum. Enters when the MACD line crosses above the signal line.",
    difficulty: "Intermediate",
    image: "https://images.pexels.com/photos/186461/pexels-photo-186461.jpeg?auto=compress&cs=tinysrgb&w=800",
    blocks: [
      { type: BlockType.INDICATOR, name: 'MACD', params: { fast: 12, slow: 26, signal: 9 } },
      { type: BlockType.CONDITION, name: 'Crosses Above', params: { value: 'Signal Line' } },
      { type: BlockType.ACTION, name: 'Enter Long', params: { stake: '100%' } }
    ]
  },
  {
    name: "Bollinger Mean Reversion",
    description: "Capitalize on volatility. Buy when price hits the lower band, anticipating a return to the mean.",
    difficulty: "Advanced",
    image: "https://images.pexels.com/photos/590041/pexels-photo-590041.jpeg?auto=compress&cs=tinysrgb&w=800",
    blocks: [
      { type: BlockType.INDICATOR, name: 'Bollinger Bands', params: { period: 20, stdDev: 2 } },
      { type: BlockType.CONDITION, name: 'Is Less Than', params: { value: 'Lower Band' } },
      { type: BlockType.ACTION, name: 'Enter Long', params: { stake: '100%' } }
    ]
  }
];

const BuilderCanvas: React.FC<BuilderCanvasProps> = ({ blocks, setBlocks, onGenerateCode, setLoading, triggerWalkthrough }) => {
  const [strategyName, setStrategyName] = useState("MyAlphaStrategy_v1");
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Mobile Library State
  const [libraryOpen, setLibraryOpen] = useState(false);
  
  // Edit Params State
  const [editingBlock, setEditingBlock] = useState<StrategyBlock | null>(null);
  const [tempParams, setTempParams] = useState<Record<string, any>>({});
  
  // Walkthrough State
  const [runWalkthrough, setRunWalkthrough] = useState(false);
  
  // Scroll Controller
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Only trigger if requested by parent AND not seen before
    if (triggerWalkthrough) {
        const seen = checkBuilderTourSeen();
        if (!seen) {
            setRunWalkthrough(true);
        }
    }
  }, [triggerWalkthrough]);

  const handleTourStepChange = (index: number, target: string) => {
    // Mobile-specific logic to handle drawer states during tour
    if (window.innerWidth < 768) {
        if (target === 'library-panel') {
            setLibraryOpen(true);
        } else {
            // Close library when moving to other steps to reveal canvas
            setLibraryOpen(false);
        }
    }
  };

  const addBlock = (template: Omit<StrategyBlock, 'id'>) => {
    const newBlock: StrategyBlock = {
      ...template,
      id: Math.random().toString(36).substr(2, 9),
    };
    setBlocks([...blocks, newBlock]);
    // Optionally close library on mobile after add
    if (window.innerWidth < 768) {
        setLibraryOpen(false);
    }
  };

  const removeBlock = (id: string) => {
    setBlocks(blocks.filter(b => b.id !== id));
  };

  const loadTemplate = (template: typeof TEMPLATES[0]) => {
    const newBlocks = template.blocks.map(b => ({
      ...b,
      id: Math.random().toString(36).substr(2, 9),
    }));
    setBlocks(newBlocks as StrategyBlock[]);
    setStrategyName(template.name.replace(/\s+/g, '') + "_v1");
    setShowTemplateModal(false);
  };
  
  const scrollTemplates = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
        const scrollAmount = 400; // Approx card width + gap
        const currentScroll = scrollContainerRef.current.scrollLeft;
        const targetScroll = direction === 'left' 
            ? currentScroll - scrollAmount 
            : currentScroll + scrollAmount;
            
        scrollContainerRef.current.scrollTo({
            left: targetScroll,
            behavior: 'smooth'
        });
    }
  };

  const handleGenerate = async () => {
    if (blocks.length === 0) return;
    setLoading(true);
    try {
      const result = await generateFreqtradeCode(blocks, strategyName);
      onGenerateCode(result.code, result.explanation);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (block: StrategyBlock) => {
    setEditingBlock(block);
    setTempParams({ ...block.params });
  };

  const handleParamChange = (key: string, value: string) => {
    setTempParams(prev => {
      // Attempt to maintain types (number vs string)
      const numValue = parseFloat(value);
      const isNum = !isNaN(numValue) && value.trim() !== '';
      // If the original was a number, try to keep it a number
      const originalType = typeof prev[key];
      
      let finalValue: any = value;
      if (originalType === 'number' && isNum) {
          finalValue = numValue;
      }
      
      return { ...prev, [key]: finalValue };
    });
  };

  const saveParams = () => {
    if (editingBlock) {
      setBlocks(blocks.map(b => b.id === editingBlock.id ? { ...b, params: tempParams } : b));
      setEditingBlock(null);
    }
  };

  const getBlockColor = (type: BlockType) => {
    switch (type) {
      case BlockType.INDICATOR: return 'border-l-4 border-l-purple-500 bg-slate-800';
      case BlockType.CONDITION: return 'border-l-4 border-l-yellow-500 bg-slate-800';
      case BlockType.ACTION: return 'border-l-4 border-l-green-500 bg-slate-800';
      default: return 'bg-slate-800';
    }
  };

  const filteredBlocks = useMemo(() => {
    return availableBlocks.filter(block => 
      block.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      block.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      block.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  const groupedBlocks = useMemo(() => {
    const groups: Record<string, LibraryBlock[]> = {};
    const categoryOrder = ['Trend', 'Momentum', 'Volatility', 'Smart Money', 'AI Analysis', 'Time/Session', 'Volume', 'Logic', 'Execution'];
    
    // Initialize groups in specific order
    categoryOrder.forEach(cat => groups[cat] = []);

    filteredBlocks.forEach(block => {
      if (!groups[block.category]) groups[block.category] = [];
      groups[block.category].push(block);
    });

    return groups;
  }, [filteredBlocks]);

  return (
    <div className="flex flex-col md:flex-row flex-1 h-full overflow-hidden bg-slate-950 relative">
      <BuilderOnboarding 
        isActive={runWalkthrough} 
        onComplete={() => setRunWalkthrough(false)} 
        onStepChange={handleTourStepChange}
      />

      {/* Params Editor Modal */}
      {editingBlock && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Settings size={20} className="text-blue-500" /> 
                Configure {editingBlock.name}
              </h2>
              <button 
                onClick={() => setEditingBlock(null)}
                className="text-slate-500 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              {Object.keys(tempParams).length > 0 ? (
                Object.keys(tempParams).map((key) => (
                  <div key={key}>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </label>
                    <input 
                      type="text" 
                      value={tempParams[key]} 
                      onChange={(e) => handleParamChange(key, e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 font-mono text-sm transition-colors"
                    />
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-slate-500 italic">
                  No configurable parameters for this block.
                </div>
              )}
            </div>

            <div className="p-6 border-t border-slate-800 flex justify-end gap-3 bg-slate-900/50 rounded-b-xl">
              <button 
                onClick={() => setEditingBlock(null)}
                className="px-4 py-2 text-slate-400 hover:text-white text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={saveParams}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-blue-900/20 transition-all"
              >
                <Save size={16} /> Save Changes
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Template Modal */}
      {showTemplateModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-[95vw] md:max-w-7xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-4 md:p-8 border-b border-slate-800 shrink-0 bg-slate-900/50">
              <div>
                <h2 className="text-lg md:text-2xl font-bold text-white flex items-center gap-2">
                  <LayoutTemplate className="text-blue-500" /> Select a Strategy Template
                </h2>
                <p className="text-slate-400 text-xs md:text-sm mt-1">Start with a pre-configured strategy structure.</p>
              </div>
              
              <div className="flex items-center gap-4">
                  {/* Desktop Scroll Controls */}
                  <div className="hidden md:flex items-center gap-2 mr-4">
                      <button 
                          onClick={() => scrollTemplates('left')}
                          className="p-2 rounded-full bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-blue-500 transition-all hover:scale-105 active:scale-95"
                          title="Scroll Left"
                      >
                          <ChevronLeft size={20} />
                      </button>
                      <button 
                          onClick={() => scrollTemplates('right')}
                          className="p-2 rounded-full bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-blue-500 transition-all hover:scale-105 active:scale-95"
                          title="Scroll Right"
                      >
                          <ChevronRight size={20} />
                      </button>
                  </div>

                  <button 
                    onClick={() => setShowTemplateModal(false)}
                    className="text-slate-500 hover:text-white transition-colors"
                  >
                    <X size={24} />
                  </button>
              </div>
            </div>
            
            <div 
                ref={scrollContainerRef}
                className="
                    p-4 md:p-8 
                    overflow-y-auto md:overflow-y-hidden md:overflow-x-auto 
                    grid grid-cols-1 gap-4 
                    md:flex md:gap-8 md:items-stretch md:snap-x md:scroll-pl-8
                    scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900
            ">
              {TEMPLATES.map((template, idx) => (
                <div 
                  key={idx} 
                  onClick={() => loadTemplate(template)}
                  className="
                      group relative 
                      bg-slate-800/40 hover:bg-slate-800 
                      border border-slate-700 hover:border-blue-500/50 
                      rounded-xl md:rounded-2xl p-0 
                      transition-all duration-300 
                      cursor-pointer 
                      overflow-hidden 
                      hover:shadow-2xl hover:shadow-blue-500/10 
                      w-full
                      md:w-[380px] md:min-w-[380px] md:h-[520px] md:hover:-translate-y-2 md:snap-center
                      flex flex-col
                  "
                >
                  {/* Hero Image Section */}
                  <div className="h-32 md:h-48 w-full relative overflow-hidden bg-slate-900">
                      <img 
                        src={template.image} 
                        alt={template.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-500 group-hover:scale-105 transform"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent" />
                      
                      {/* Floating Badge over Image */}
                      <div className="absolute top-4 right-4 md:top-6 md:right-6">
                          <span className={`text-[10px] md:text-xs px-2 md:px-3 py-1 rounded-full font-bold uppercase tracking-wider border backdrop-blur-md ${
                                template.difficulty === 'Beginner' ? 'bg-green-500/20 text-green-300 border-green-500/30' :
                                template.difficulty === 'Intermediate' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' :
                                template.difficulty === 'Advanced' ? 'bg-orange-500/20 text-orange-300 border-orange-500/30' :
                                'bg-red-500/20 text-red-300 border-red-500/30'
                              }`}>
                                {template.difficulty}
                          </span>
                      </div>
                  </div>

                  {/* Card Header (Mobile Title) */}
                  <div className="px-5 pt-3 md:hidden">
                       <h3 className="text-sm font-bold text-white leading-tight line-clamp-1">
                            {template.name}
                        </h3>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 md:p-6 md:pt-4 flex-1 flex flex-col relative z-10">
                      {/* Desktop Title */}
                      <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-400 transition-colors leading-tight hidden md:block">
                        {template.name}
                      </h3>
                      
                      {/* Description */}
                      <p className="text-xs md:text-sm text-slate-400 leading-relaxed mb-4 line-clamp-3 md:line-clamp-5 group-hover:text-slate-300 transition-colors">
                        {template.description}
                      </p>
                      
                      {/* Block Preview (Mini Tags) */}
                      <div className="mt-auto pt-4 border-t border-slate-700/50 flex flex-wrap gap-1.5 md:gap-2">
                           <div className="contents md:hidden">
                               {template.blocks.slice(0, 3).map((b, i) => (
                                    <span key={i} className="text-[10px] text-slate-400 bg-slate-900/80 border border-slate-700 px-1.5 py-0.5 rounded flex items-center gap-1">
                                       <div className={`w-1.5 h-1.5 rounded-full ${
                                            b.type === BlockType.INDICATOR ? 'bg-purple-500' :
                                            b.type === BlockType.CONDITION ? 'bg-yellow-500' : 'bg-green-500'
                                       }`} />
                                       {b.name}
                                    </span>
                               ))}
                           </div>

                           <div className="hidden md:contents">
                               {template.blocks.slice(0, 5).map((b, i) => (
                                    <span key={i} className="text-xs text-slate-400 bg-slate-900/80 border border-slate-700 px-2 py-1 rounded flex items-center gap-1.5 group-hover:border-slate-600 transition-colors">
                                       <div className={`w-2 h-2 rounded-full ${
                                            b.type === BlockType.INDICATOR ? 'bg-purple-500' :
                                            b.type === BlockType.CONDITION ? 'bg-yellow-500' : 'bg-green-500'
                                       }`} />
                                       {b.name}
                                    </span>
                               ))}
                               {template.blocks.length > 5 && (
                                    <span className="text-xs text-slate-500 px-2 py-1">+ {template.blocks.length - 5} more</span>
                               )}
                           </div>
                      </div>
                  </div>
                  
                  {/* Hover Action Strip */}
                  <div className="absolute bottom-0 left-0 right-0 h-1 md:h-1.5 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
              ))}
              
              {/* Spacer for carousel padding */}
              <div className="hidden md:block w-4 shrink-0" />
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Component Library Sidebar */}
      <div 
        data-tour="library-panel"
        className={`
          border-r border-slate-800 flex flex-col bg-slate-900/50 transition-all duration-300
          md:w-72 md:h-full md:relative md:flex
          ${libraryOpen ? 'h-1/2 border-b absolute top-0 left-0 right-0 z-20 bg-slate-900 shadow-xl' : 'h-0 overflow-hidden md:h-full'}
      `}>
        <div className="p-4 border-b border-slate-800 bg-slate-900 sticky top-0 z-10">
           <div className="flex justify-between items-center mb-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Library</h3>
                {/* Mobile Close Button */}
                <button className="md:hidden text-slate-500" onClick={() => setLibraryOpen(false)}>
                    <X size={16}/>
                </button>
           </div>
           <div className="relative">
             <Search size={14} className="absolute left-3 top-2.5 text-slate-500" />
             <input 
               type="text" 
               placeholder="Search..." 
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
             />
           </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {(Object.entries(groupedBlocks) as [string, LibraryBlock[]][]).map(([category, items]) => (
            items.length > 0 && (
              <div key={category}>
                <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-2 ${
                  category === 'Logic' ? 'text-yellow-500' : 
                  category === 'Execution' ? 'text-green-500' : 
                  category === 'Smart Money' ? 'text-orange-400' :
                  category === 'AI Analysis' ? 'text-blue-400' :
                  'text-purple-400'
                }`}>
                  {category === 'Logic' ? <Settings size={12}/> : 
                   category === 'Execution' ? <PlayCircle size={12}/> : 
                   category === 'Smart Money' ? <Diamond size={12}/> :
                   category === 'AI Analysis' ? <Brain size={12}/> :
                   category === 'Time/Session' ? <Clock size={12}/> :
                   <Zap size={12}/>}
                  {category}
                </h4>
                <div className="space-y-2">
                  {items.map((block, i) => (
                    <div 
                      key={i} 
                      onClick={() => addBlock(block)} 
                      className={`p-3 bg-slate-800 border border-slate-700 rounded cursor-pointer transition-all text-sm shadow-sm group hover:bg-slate-750 ${
                        block.category === 'Logic' ? 'hover:border-yellow-500' :
                        block.category === 'Execution' ? 'hover:border-green-500' :
                        'hover:border-purple-500'
                      }`}
                    >
                      <div className="font-medium text-slate-200 group-hover:text-white flex justify-between items-center">
                        {block.name}
                        <Plus size={14} className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400" />
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{block.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ))}
          {filteredBlocks.length === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">
              <Filter size={24} className="mx-auto mb-2 opacity-50"/>
              No components found
            </div>
          )}
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 flex flex-col h-full relative min-w-0">
        
        {/* Mobile Header for Library Toggle */}
        <div className="md:hidden bg-slate-900 border-b border-slate-800 p-2 flex justify-between items-center">
             <button 
                onClick={() => setLibraryOpen(!libraryOpen)}
                className="flex items-center gap-2 text-sm text-blue-400 px-3 py-1.5 bg-blue-900/20 rounded-md font-medium"
             >
                {libraryOpen ? <ChevronUp size={16}/> : <Plus size={16}/>}
                {libraryOpen ? 'Close Library' : 'Add Component'}
             </button>
        </div>

        {/* Toolbar */}
        <div className="h-auto md:h-16 border-b border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between p-4 bg-slate-900 shrink-0 gap-3">
           <div className="flex flex-col md:flex-row items-start md:items-center gap-2 md:gap-4 w-full md:w-auto">
              <div className="flex items-center gap-2 w-full md:w-auto">
                  <span className="text-slate-400 text-sm whitespace-nowrap">Name:</span>
                  <input 
                    type="text" 
                    value={strategyName} 
                    onChange={(e) => setStrategyName(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded px-3 py-1 text-white text-sm focus:outline-none focus:border-blue-500 w-full md:w-64"
                  />
              </div>
              <button 
                data-tour="templates-btn"
                onClick={() => setShowTemplateModal(true)}
                className="text-slate-400 hover:text-white hover:bg-slate-800 px-3 py-1.5 rounded-md text-sm transition-all flex items-center gap-2 border border-slate-800 hover:border-slate-600 w-full md:w-auto justify-center md:justify-start"
              >
                <LayoutTemplate size={14} />
                Templates
              </button>
           </div>
           <button 
             data-tour="generate-btn"
             onClick={handleGenerate}
             disabled={blocks.length === 0}
             className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-900/20 w-full md:w-auto"
           >
             <Code size={16} />
             Generate Python Code
           </button>
        </div>

        <div 
            data-tour="canvas-area"
            className="flex-1 p-4 md:p-8 overflow-y-auto bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]">
          {blocks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 border-2 border-dashed border-slate-800 rounded-xl p-4 text-center">
              <Layers size={48} className="mb-4 opacity-50" />
              <p className="text-lg font-medium">Build your strategy</p>
              <p className="text-sm mt-2">Open the library to add indicators and logic.</p>
              <button 
                onClick={() => {
                    if (window.innerWidth < 768) setLibraryOpen(true);
                    else setShowTemplateModal(true);
                }}
                className="mt-6 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-blue-400 rounded-lg text-sm font-medium transition-colors border border-slate-700 hover:border-blue-500/50"
              >
                {window.innerWidth < 768 ? 'Open Component Library' : 'Browse Templates'}
              </button>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-4 pb-20 md:pb-0">
              {blocks.map((block, index) => (
                <div key={block.id} className="relative group">
                  {index > 0 && (
                    <div className="flex justify-center py-2">
                      <ArrowRight className="text-slate-600 transform rotate-90" size={20} />
                    </div>
                  )}
                  <div className={`relative p-5 rounded-lg border border-slate-700 shadow-xl ${getBlockColor(block.type)} transition-all hover:shadow-2xl hover:border-slate-500`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{block.type}</span>
                        <h4 className="text-lg font-semibold text-white mt-1">{block.name}</h4>
                        <div className="text-xs text-slate-400 mt-2 font-mono break-all">
                          {Object.keys(block.params).length > 0 ? (
                             Object.entries(block.params).map(([k, v]) => (
                               <span key={k} className="mr-2 opacity-80 inline-block">{k}: {String(v)}</span>
                             ))
                          ) : (
                             <span className="opacity-50">No params</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEditModal(block)}
                            className="text-slate-500 hover:text-white transition-colors p-1.5 hover:bg-slate-700 rounded"
                            title="Edit Parameters"
                          >
                            <Edit size={16} />
                          </button>
                          <button 
                            onClick={() => removeBlock(block.id)}
                            className="text-slate-500 hover:text-red-400 transition-colors p-1.5 hover:bg-slate-700 rounded"
                            title="Delete Block"
                          >
                            <Trash2 size={16} />
                          </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BuilderCanvas;