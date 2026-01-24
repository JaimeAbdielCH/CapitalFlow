import React from 'react';
import { Layers, BarChart2, Settings, Code, Database, Terminal, BrainCircuit, Lock, X, CircleDashed, Activity, HelpCircle } from 'lucide-react';
import { ViewMode } from '../types';

interface SidebarProps {
  currentView: ViewMode;
  setView: (view: ViewMode) => void;
  isPro: boolean;
  onClose?: () => void;
  onRestartTour?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView, isPro, onClose, onRestartTour }) => {
  const navItems = [
    { id: 'BUILDER', label: 'Strategy Builder', icon: <Layers size={20} />, locked: false },
    { id: 'MARKET_STREAM', label: 'Market Stream', icon: <Activity size={20} />, locked: false },
    { id: 'BACKTEST', label: 'Backtesting', icon: <Terminal size={20} />, locked: false },
    { id: 'CODE', label: 'Code View', icon: <Code size={20} />, locked: false },
  ];

  const proTools = [
    { id: 'AI_STRATEGY', label: 'AI Strategy', icon: <BrainCircuit size={20} />, locked: !isPro },
    { id: 'MARKET_DATA', label: 'Market Data', icon: <Database size={20} />, locked: !isPro },
    { id: 'CRYPTO_BUBBLE', label: 'Bubble Map', icon: <CircleDashed size={20} />, locked: !isPro },
    { id: 'ANALYTICS', label: 'Analytics', icon: <BarChart2 size={20} />, locked: !isPro },
  ];

  return (
    <div className="w-full h-full bg-slate-900 border-r border-slate-700 flex flex-col text-slate-300 shadow-xl md:shadow-none">
      <div className="p-6 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
            C
            </div>
            <div>
            <div className="flex items-center gap-2">
                <h1 className="font-bold text-white tracking-tight">Capital Flow</h1>
                {onRestartTour && (
                    <button 
                        onClick={onRestartTour}
                        className="text-slate-600 hover:text-blue-400 transition-colors"
                        title="Restart Onboarding Tour"
                    >
                        <HelpCircle size={14} />
                    </button>
                )}
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
                v2.1.0 
                {isPro && <span className="bg-yellow-500 text-slate-900 px-1 rounded text-[9px] font-bold">PRO</span>}
            </p>
            </div>
        </div>
        {/* Mobile Close Button */}
        {onClose && (
            <button onClick={onClose} className="md:hidden text-slate-400 hover:text-white">
                <X size={20} />
            </button>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-2">Main</div>
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as ViewMode)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
              currentView === item.id
                ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            {item.icon}
            <span className="font-medium">{item.label}</span>
          </button>
        ))}

        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-8 mb-2 px-2 flex justify-between items-center">
            <span>Pro Tools</span>
            {!isPro && <Lock size={10} className="text-slate-600"/>}
        </div>
        
        {proTools.map((item) => (
            <button 
                key={item.id}
                onClick={() => setView(item.id as ViewMode)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors group ${
                    currentView === item.id
                    ? 'bg-purple-600/10 text-purple-400 border border-purple-600/20'
                    : 'hover:bg-slate-800 hover:text-white text-slate-400'
                }`}
            >
                <div className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                </div>
                {item.locked ? (
                    <Lock size={12} className="text-slate-600 group-hover:text-yellow-500 transition-colors" />
                ) : (
                    <span className="text-[9px] bg-gradient-to-r from-yellow-600 to-yellow-500 text-slate-950 font-bold px-1.5 py-0.5 rounded shadow-sm shadow-yellow-500/20">PRO</span>
                )}
            </button>
        ))}

      </nav>

      <div className="p-4 border-t border-slate-800">
        <button 
          onClick={() => setView('SETTINGS')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
             currentView === 'SETTINGS'
             ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20'
             : 'hover:bg-slate-800 hover:text-white text-slate-400'
          }`}
        >
          <Settings size={20} />
          <span>Settings</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;