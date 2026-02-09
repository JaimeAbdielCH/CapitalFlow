import React, { useState } from 'react';
import { User, CreditCard, Cloud, Book, Check, Server, Zap, BrainCircuit, Shield, LogOut, Link as LinkIcon, Coins, Star, X, ExternalLink } from 'lucide-react';
import { UserProfile } from '../types';
import { upgradeUserSubscription, buyCredits } from '../services/authService';

interface SettingsScreenProps {
  user: UserProfile;
  onUpgrade: () => void;
  onLogout: () => void;
}

type SettingsTab = 'PROFILE' | 'SUBSCRIPTION' | 'AFFILIATES' | 'DOCS';

const SettingsScreen: React.FC<SettingsScreenProps> = ({ user, onUpgrade, onLogout }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('PROFILE');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleBuyCredits = async (amount: number) => {
      setIsProcessing(true);
      await buyCredits(user.id, amount);
      onUpgrade(); // Trigger refresh
      setIsProcessing(false);
      alert(`Success! Added ${amount} credits.`);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'PROFILE':
        return (
          <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-300">
             {/* Credit Balance Card */}
             <div className="bg-gradient-to-r from-blue-900/40 to-slate-900 border border-blue-500/30 rounded-xl p-6 relative overflow-hidden">
                <div className="flex justify-between items-start z-10 relative">
                    <div>
                        <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">AI Credits Balance</h3>
                        <div className="text-4xl font-bold text-white flex items-center gap-2">
                            {user.credits} <span className="text-base text-slate-500 font-medium">credits</span>
                        </div>
                    </div>
                    <div className="bg-blue-500/20 p-3 rounded-full">
                        <Zap className="text-blue-400" size={24} />
                    </div>
                </div>
                
                <div className="mt-6 grid grid-cols-2 gap-3 z-10 relative">
                     <button 
                        onClick={() => handleBuyCredits(50)}
                        disabled={isProcessing}
                        className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                     >
                        <Coins size={14} className="text-yellow-500" /> +50 ($4.99)
                     </button>
                     <button 
                         onClick={() => handleBuyCredits(100)}
                         disabled={isProcessing}
                         className="bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20"
                     >
                        <Zap size={14} className="text-yellow-300" /> +100 ($8.99)
                     </button>
                </div>
             </div>

             <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-white">User Profile</h3>
                    <span className={`text-xs px-2 py-1 rounded font-bold uppercase ${
                        user.subscriptionTier === 'HOBBYIST' ? 'bg-slate-700 text-slate-300' :
                        user.subscriptionTier === 'TRADER' ? 'bg-blue-600/20 text-blue-400' :
                        'bg-purple-600/20 text-purple-400'
                    }`}>
                        {user.subscriptionTier} PLAN
                    </span>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Display Name</label>
                        <input type="text" defaultValue={user.name} className="w-full bg-slate-950 border border-slate-800 rounded px-4 py-2 text-white focus:border-blue-500 outline-none"/>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Email Address</label>
                        <input type="email" defaultValue={user.email} disabled className="w-full bg-slate-950 border border-slate-800 rounded px-4 py-2 text-slate-500 cursor-not-allowed"/>
                    </div>
                    
                    <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
                        <button onClick={onLogout} className="text-red-400 hover:text-red-300 text-sm flex items-center gap-2">
                            <LogOut size={16} /> Sign Out
                        </button>
                        <button className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-medium transition-colors">
                            Save Changes
                        </button>
                    </div>
                </div>
             </div>
          </div>
        );
      
      case 'SUBSCRIPTION':
          return (
            <div className="max-w-4xl mx-auto animate-in fade-in duration-300">
                <div className="text-center mb-10">
                    <h3 className="text-2xl font-bold text-white mb-2">Choose Your Edge</h3>
                    <p className="text-slate-400">Upgrade to automate your workflow and access real-time intelligence.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Hobbyist */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col opacity-80 hover:opacity-100 transition-opacity">
                        <h4 className="text-slate-400 font-bold uppercase tracking-wider text-sm mb-2">Hobbyist</h4>
                        <div className="text-3xl font-bold text-white mb-4">$0 <span className="text-sm font-normal text-slate-500">/mo</span></div>
                        <ul className="space-y-3 mb-8 flex-1">
                            <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-slate-500"/> Manual Builder</li>
                            <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-slate-500"/> Delayed Market Data (15m)</li>
                            <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-slate-500"/> 3 Backtests / Day</li>
                            <li className="flex items-center gap-2 text-sm text-slate-500"><X size={14}/> No AI Architect</li>
                        </ul>
                        <button disabled className="w-full bg-slate-800 text-slate-500 py-2 rounded-lg font-medium cursor-default">Current Plan</button>
                    </div>

                    {/* Trader */}
                    <div className="bg-slate-900 border border-blue-500 rounded-xl p-6 flex flex-col relative transform md:-translate-y-4 shadow-2xl shadow-blue-900/20">
                        <div className="absolute top-0 left-0 right-0 bg-blue-600 text-white text-xs font-bold text-center py-1 rounded-t-xl uppercase tracking-wider">Recommended</div>
                        <h4 className="text-blue-400 font-bold uppercase tracking-wider text-sm mb-2 mt-2">Trader</h4>
                        <div className="text-3xl font-bold text-white mb-4">$29 <span className="text-sm font-normal text-slate-500">/mo</span></div>
                        <ul className="space-y-3 mb-8 flex-1">
                            <li className="flex items-center gap-2 text-sm text-white"><Check size={14} className="text-blue-500"/> <strong>Real-time Data</strong></li>
                            <li className="flex items-center gap-2 text-sm text-white"><Check size={14} className="text-blue-500"/> <strong>50 AI Credits / Mo</strong></li>
                            <li className="flex items-center gap-2 text-sm text-white"><Check size={14} className="text-blue-500"/> Unlimited Backtesting</li>
                            <li className="flex items-center gap-2 text-sm text-white"><Check size={14} className="text-blue-500"/> Cloud Strategy Sync</li>
                        </ul>
                        {user.subscriptionTier === 'TRADER' ? (
                            <button disabled className="w-full bg-blue-600/20 text-blue-400 py-2 rounded-lg font-bold">Active Plan</button>
                        ) : (
                            <button onClick={async () => { await upgradeUserSubscription(user.id, 'TRADER'); onUpgrade(); }} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg font-bold shadow-lg shadow-blue-900/20">Upgrade Now</button>
                        )}
                    </div>

                    {/* Quant */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col hover:border-purple-500 transition-colors">
                        <h4 className="text-purple-400 font-bold uppercase tracking-wider text-sm mb-2">Quant</h4>
                        <div className="text-3xl font-bold text-white mb-4">$99 <span className="text-sm font-normal text-slate-500">/mo</span></div>
                        <ul className="space-y-3 mb-8 flex-1">
                            <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-purple-500"/> <strong>Unlimited AI</strong></li>
                            <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-purple-500"/> API Bot Deployment</li>
                            <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-purple-500"/> Hosted Paper Trading</li>
                            <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-purple-500"/> Advanced Reasoning Models</li>
                        </ul>
                        <button onClick={() => alert("Contact Sales for API Access")} className="w-full bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-lg font-medium">Contact Sales</button>
                    </div>
                </div>
            </div>
          );

      case 'AFFILIATES':
          return (
              <div className="max-w-2xl mx-auto animate-in fade-in duration-300">
                  <div className="bg-gradient-to-br from-yellow-500/10 to-slate-900 border border-yellow-500/20 rounded-xl p-8 mb-6">
                      <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                          <Star className="text-yellow-500 fill-yellow-500" /> Partner Rewards
                      </h3>
                      <p className="text-slate-400 mb-6">
                          Connect your exchange accounts using our referral links. You get trading fee discounts, and we keep the lights on. It's a win-win.
                      </p>
                      
                      <div className="space-y-4">
                          <a href="#" className="block bg-slate-900 border border-slate-700 hover:border-yellow-500 p-4 rounded-xl group transition-all">
                              <div className="flex justify-between items-center">
                                  <div className="flex items-center gap-4">
                                      <div className="w-10 h-10 bg-[#F3BA2F] rounded-full flex items-center justify-center font-bold text-slate-900">B</div>
                                      <div>
                                          <h4 className="font-bold text-white">Binance</h4>
                                          <p className="text-xs text-slate-500">Get 10% off trading fees</p>
                                      </div>
                                  </div>
                                  <ExternalLink size={18} className="text-slate-500 group-hover:text-yellow-500" />
                              </div>
                          </a>
                          
                          <a href="#" className="block bg-slate-900 border border-slate-700 hover:border-blue-500 p-4 rounded-xl group transition-all">
                              <div className="flex justify-between items-center">
                                  <div className="flex items-center gap-4">
                                      <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold text-white">C</div>
                                      <div>
                                          <h4 className="font-bold text-white">Coinbase Advanced</h4>
                                          <p className="text-xs text-slate-500">$10 BTC Sign-up Bonus</p>
                                      </div>
                                  </div>
                                  <ExternalLink size={18} className="text-slate-500 group-hover:text-blue-500" />
                              </div>
                          </a>
                      </div>
                  </div>
              </div>
          );

      default: return null;
    }
  };

  return (
    <div className="flex-1 h-full bg-slate-950 overflow-hidden flex flex-col">
      <div className="p-6 border-b border-slate-800 bg-slate-900 shrink-0">
        <h1 className="text-xl font-bold text-white">Settings & Account</h1>
      </div>
      
      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          <div className="w-full md:w-64 bg-slate-900/50 border-b md:border-b-0 md:border-r border-slate-800 p-2 md:p-4 flex flex-row md:flex-col gap-1 overflow-x-auto shrink-0 no-scrollbar">
              <button onClick={() => setActiveTab('PROFILE')} className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${activeTab === 'PROFILE' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}> <User size={18}/> Profile </button>
              <button onClick={() => setActiveTab('SUBSCRIPTION')} className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${activeTab === 'SUBSCRIPTION' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}> <CreditCard size={18}/> Subscription </button>
              <button onClick={() => setActiveTab('AFFILIATES')} className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${activeTab === 'AFFILIATES' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}> <LinkIcon size={18}/> Partners </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-950 relative">
              {renderContent()}
          </div>
      </div>
    </div>
  );
};

export default SettingsScreen;