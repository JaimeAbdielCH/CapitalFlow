import React from 'react';
import { Crown, Check, X } from 'lucide-react';

interface PaywallModalProps {
  featureName: string;
  onClose: () => void;
  onUpgrade: () => void;
}

const PaywallModal: React.FC<PaywallModalProps> = ({ featureName, onClose, onUpgrade }) => {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
       <div className="max-w-md w-full bg-gradient-to-b from-slate-900 to-slate-950 border border-yellow-500/30 rounded-2xl shadow-2xl relative overflow-hidden p-8 text-center">
          
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white">
              <X size={24} />
          </button>

          <div className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-yellow-900/40">
             <Crown size={40} className="text-yellow-500" />
          </div>

          <h2 className="text-2xl font-bold text-white mb-2">Unlock {featureName}</h2>
          <p className="text-slate-400 mb-8">
              This advanced feature requires a Pro subscription. Upgrade now to access real-time AI insights, cloud deployment, and advanced market analytics.
          </p>

          <div className="space-y-3 mb-8 text-left max-w-xs mx-auto">
             <div className="flex items-center gap-3 text-slate-300 text-sm">
                 <div className="bg-green-500/20 p-1 rounded-full"><Check size={10} className="text-green-500"/></div>
                 <span>AI Strategy Architect</span>
             </div>
             <div className="flex items-center gap-3 text-slate-300 text-sm">
                 <div className="bg-green-500/20 p-1 rounded-full"><Check size={10} className="text-green-500"/></div>
                 <span>Real-time Market Data</span>
             </div>
             <div className="flex items-center gap-3 text-slate-300 text-sm">
                 <div className="bg-green-500/20 p-1 rounded-full"><Check size={10} className="text-green-500"/></div>
                 <span>Cloud Bot Deployment</span>
             </div>
          </div>

          <button 
             onClick={onUpgrade}
             className="w-full bg-gradient-to-r from-yellow-600 to-yellow-500 hover:from-yellow-500 hover:to-yellow-400 text-slate-950 font-bold py-3 rounded-xl transition-all shadow-lg shadow-yellow-900/20 mb-3"
          >
              Upgrade to Pro - $15.00/mo
          </button>
          
          <button onClick={onClose} className="text-sm text-slate-500 hover:text-slate-300">
              Maybe later
          </button>
       </div>
    </div>
  );
};

export default PaywallModal;