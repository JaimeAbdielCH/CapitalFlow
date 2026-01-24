import React, { useState, useEffect } from 'react';
import { User, CreditCard, Cloud, Book, Check, Server, ArrowRight, Shield, LogOut, Smartphone, Globe, Lock, Loader2, Key, Eye, EyeOff, Bitcoin, Copy, CheckCircle, ExternalLink, HelpCircle, AlertCircle, Trash2, Zap, Layers, BrainCircuit, Search, Menu, ChevronRight } from 'lucide-react';
import { UserProfile, PaymentMethod } from '../types';
import { upgradeUserSubscription } from '../services/authService';
import { getUserLocation, getStoredPaymentMethods, processPayment } from '../services/paymentService';
import { encryptApiKey, decryptApiKey } from '../services/geminiService';

interface SettingsScreenProps {
  user: UserProfile;
  onUpgrade: () => void;
  onLogout: () => void;
}

type SettingsTab = 'PROFILE' | 'SUBSCRIPTION' | 'CLOUD' | 'DOCS';
type PaymentProvider = 'CARD' | 'PAYPAL' | 'YAPPY' | 'CRYPTO';

const CRYPTO_WALLETS: Record<string, string> = {
    'BTC': 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    'ETH': '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    'USDT': 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb', // TRC20
    'SOL': 'HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrx'
};

const DOCS_SECTIONS = [
    {
        id: 'getting-started',
        title: 'Getting Started',
        icon: Zap,
        content: (
            <div className="space-y-6 text-slate-300 animate-in fade-in duration-300">
                <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Getting Started</h3>
                    <p className="text-lg leading-relaxed">Welcome to Capital Flow. Follow this quick guide to configure your environment and start building strategies.</p>
                </div>
                
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-4 p-5 bg-slate-900 border border-slate-800 rounded-xl hover:border-blue-500/50 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-lg shadow-blue-900/30">1</div>
                        <div>
                            <h4 className="font-bold text-white text-base">Configure API Key</h4>
                            <p className="text-sm mt-1 leading-relaxed">Navigate to the <strong>Profile</strong> tab in settings and paste your Google Gemini API key. This powers the AI Strategy Architect and Code Generation features.</p>
                            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-400 mt-2 hover:underline">Get a Key <ExternalLink size={10}/></a>
                        </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-4 p-5 bg-slate-900 border border-slate-800 rounded-xl hover:border-blue-500/50 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-lg shadow-blue-900/30">2</div>
                        <div>
                            <h4 className="font-bold text-white text-base">Select a Template</h4>
                            <p className="text-sm mt-1 leading-relaxed">Go to the <strong>Builder</strong> view. Click "Templates" to load a pre-configured strategy like "SMC 2.0" or "RSI Reversal" to see how logic blocks interact.</p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 p-5 bg-slate-900 border border-slate-800 rounded-xl hover:border-blue-500/50 transition-colors">
                         <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-lg shadow-blue-900/30">3</div>
                         <div>
                             <h4 className="font-bold text-white text-base">Generate Code</h4>
                             <p className="text-sm mt-1 leading-relaxed">Once your visual strategy is ready, click "Generate Python Code". The AI will compile your visual logic into a production-ready Freqtrade strategy file.</p>
                         </div>
                     </div>
                </div>
            </div>
        )
    },
    {
        id: 'builder',
        title: 'Strategy Builder',
        icon: Layers,
        content: (
             <div className="space-y-6 text-slate-300 animate-in fade-in duration-300">
                 <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Visual Strategy Builder</h3>
                    <p className="text-lg leading-relaxed">The core of Capital Flow. Construct complex algorithms using a visual drag-and-drop interface.</p>
                 </div>
                 
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                        <h5 className="font-bold text-purple-400 mb-2 flex items-center gap-2"><div className="w-2 h-2 bg-purple-500 rounded-full"/> Indicators</h5>
                        <p className="text-xs">Mathematical calculations based on price/volume (e.g., RSI, MACD, EMA). These form the basis of your analysis.</p>
                     </div>
                     <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                        <h5 className="font-bold text-yellow-400 mb-2 flex items-center gap-2"><div className="w-2 h-2 bg-yellow-500 rounded-full"/> Conditions</h5>
                        <p className="text-xs">Logic gates that evaluate indicators to trigger actions (e.g., Crosses Above, Is Greater Than, AND, OR).</p>
                     </div>
                     <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                        <h5 className="font-bold text-green-400 mb-2 flex items-center gap-2"><div className="w-2 h-2 bg-green-500 rounded-full"/> Actions</h5>
                        <p className="text-xs">Execution commands that manage your positions (e.g., Enter Long, Stop Loss, Take Profit).</p>
                     </div>
                 </div>

                 <div className="mt-6 p-5 bg-blue-900/10 rounded-xl border border-blue-500/20">
                     <h4 className="font-bold text-blue-200 mb-2 flex items-center gap-2"><HelpCircle size={16}/> Pro Tip: Logic Flow</h4>
                     <p className="text-sm">
                        Strategies are read top-to-bottom. The Builder interprets connections implicitly. An <strong>Indicator</strong> followed by a <strong>Condition</strong> and then an <strong>Action</strong> creates a trigger.
                        <br/><br/>
                        <em>Example:</em> RSI (Indicator) -&gt; Is Less Than 30 (Condition) -&gt; Enter Long (Action).
                     </p>
                 </div>
             </div>
        )
    },
    {
        id: 'ai-architect',
        title: 'AI Architect',
        icon: BrainCircuit,
        content: (
             <div className="space-y-6 text-slate-300 animate-in fade-in duration-300">
                 <div>
                    <h3 className="text-2xl font-bold text-white mb-2">AI Strategy Architect</h3>
                    <p className="text-lg leading-relaxed">Describe your strategy in plain English, and the AI will construct the visual block pipeline for you.</p>
                 </div>
                 
                 <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 shadow-inner">
                    <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Effective Prompt Example</h4>
                    <div className="font-mono text-sm text-green-400 bg-slate-900 p-4 rounded-lg border border-slate-800">
                        "Create a mean reversion strategy for Bitcoin. Buy when RSI is below 30 and price hits the lower Bollinger Band. Sell when RSI is above 70."
                    </div>
                 </div>
                 
                 <div className="space-y-4">
                     <h4 className="font-bold text-white">The Constitutional Rules</h4>
                     <p className="text-sm">The Architect adheres to 7 constitutional rules to ensure generated strategies are mathematically sound and risk-averse:</p>
                     <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                         {['Trend Analysis (Highest)', 'News & Sentiment', 'Candlestick Patterns', 'Fibonacci Levels', 'Volume Profile', 'Sentiment Indicators', 'Risk Management'].map((rule, i) => (
                             <li key={i} className="flex items-center gap-2 text-sm bg-slate-900 px-3 py-2 rounded border border-slate-800">
                                 <CheckCircle size={14} className="text-blue-500"/> {rule}
                             </li>
                         ))}
                     </ul>
                 </div>
             </div>
        )
    },
    {
        id: 'billing',
        title: 'Billing & Support',
        icon: CreditCard,
        content: (
             <div className="space-y-6 text-slate-300 animate-in fade-in duration-300">
                 <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Billing & Support</h3>
                    <p className="text-lg leading-relaxed">Manage your Pro subscription and get help.</p>
                 </div>
                 
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                     <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl">
                         <h4 className="font-bold text-white mb-2">Pro Subscription</h4>
                         <p className="text-sm mb-4">Includes AI Architect, Real-time Market Data, and Cloud Bot Deployment.</p>
                         <button className="text-blue-400 text-sm font-bold hover:underline">Manage Subscription</button>
                     </div>
                     <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl">
                         <h4 className="font-bold text-white mb-2">Support Channels</h4>
                         <ul className="space-y-2 text-sm">
                             <li>• Email: support@capitalflow.ai</li>
                             <li>• Discord: discord.gg/capitalflow</li>
                             <li>• Documentation: docs.capitalflow.ai</li>
                         </ul>
                     </div>
                 </div>
             </div>
        )
    }
];

const SettingsScreen: React.FC<SettingsScreenProps> = ({ user, onUpgrade, onLogout }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('PROFILE');
  const [activeDocSection, setActiveDocSection] = useState<string>(DOCS_SECTIONS[0].id);
  const isPro = user.subscriptionTier === 'PRO';
  
  // Payment State
  const [userCountry, setUserCountry] = useState<string>('US');
  const [savedMethods, setSavedMethods] = useState<PaymentMethod[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<PaymentProvider>('CARD');
  const [isProcessing, setIsProcessing] = useState(false);
  const [saveCard, setSaveCard] = useState(true);

  // Form States
  const [yappyPhone, setYappyPhone] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExp, setCardExp] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  
  // Crypto Form State
  const [cryptoCurrency, setCryptoCurrency] = useState('BTC');
  const [txHash, setTxHash] = useState('');
  const [copiedAddress, setCopiedAddress] = useState(false);

  // API Key State
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [showApiDocs, setShowApiDocs] = useState(false);

  // Cloud Bot Form State
  const [botName, setBotName] = useState('');
  const [region, setRegion] = useState('us-east-1');
  const [botLoading, setBotLoading] = useState(false);
  const [botCreated, setBotCreated] = useState(false);

  useEffect(() => {
    const initPaymentData = async () => {
        const loc = await getUserLocation();
        setUserCountry(loc.country);
        const methods = await getStoredPaymentMethods();
        setSavedMethods(methods);
    };
    initPaymentData();
    
    // Load saved API key (Decrypt if encrypted)
    const savedKey = localStorage.getItem('capital_flow_gemini_key');
    if (savedKey) {
        setApiKey(decryptApiKey(savedKey));
    }
  }, []);

  const handleSaveProfile = () => {
      if (apiKey.trim()) {
          // Encrypt before saving to localStorage
          const encrypted = encryptApiKey(apiKey.trim());
          localStorage.setItem('capital_flow_gemini_key', encrypted);
          alert("Settings saved successfully.");
      } else {
          // If empty, remove from storage
          if (localStorage.getItem('capital_flow_gemini_key')) {
             localStorage.removeItem('capital_flow_gemini_key');
             alert("API Key removed.");
          } else {
             alert("Settings saved.");
          }
      }
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    let details = {};
    if (selectedMethod === 'CARD') {
        details = { number: cardNumber, save: saveCard };
    } else if (selectedMethod === 'YAPPY') {
        details = { phone: yappyPhone };
    } else if (selectedMethod === 'CRYPTO') {
        details = { currency: cryptoCurrency, txHash };
    }

    try {
        await processPayment(15.00, selectedMethod, details);
        await upgradeUserSubscription(user.id);
        onUpgrade();
    } catch (e) {
        console.error("Payment failed", e);
        alert("Payment processing failed. Please check details.");
    } finally {
        setIsProcessing(false);
    }
  };

  const copyToClipboard = () => {
      navigator.clipboard.writeText(CRYPTO_WALLETS[cryptoCurrency]);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleCreateBot = (e: React.FormEvent) => {
    e.preventDefault();
    setBotLoading(true);
    setTimeout(() => {
        setBotLoading(false);
        setBotCreated(true);
    }, 3000);
  };

  const renderPaymentMethodSelector = () => (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <button 
            onClick={() => setSelectedMethod('CARD')}
            className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${selectedMethod === 'CARD' ? 'bg-blue-600/20 border-blue-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'}`}
          >
              <CreditCard size={20} className="mb-2" />
              <span className="text-xs font-bold hidden sm:block">Card</span>
          </button>
          
          <button 
            onClick={() => setSelectedMethod('PAYPAL')}
            className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${selectedMethod === 'PAYPAL' ? 'bg-[#003087]/20 border-[#003087] text-white' : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'}`}
          >
              <span className="text-lg font-bold italic mb-1 text-[#003087]">Pay<span className="text-[#009cde]">Pal</span></span>
              <span className="text-xs font-bold hidden sm:block">Express</span>
          </button>

          {userCountry === 'PA' && (
              <button 
                onClick={() => setSelectedMethod('YAPPY')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${selectedMethod === 'YAPPY' ? 'bg-[#FF6B00]/20 border-[#FF6B00] text-white' : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'}`}
              >
                  <Smartphone size={20} className="mb-2 text-[#FF6B00]" />
                  <span className="text-xs font-bold text-[#FF6B00] hidden sm:block">Yappy</span>
              </button>
          )}

          <button 
            onClick={() => setSelectedMethod('CRYPTO')}
            className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${selectedMethod === 'CRYPTO' ? 'bg-orange-500/20 border-orange-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'}`}
          >
              <Bitcoin size={20} className="mb-2 text-orange-500" />
              <span className="text-xs font-bold hidden sm:block">Crypto</span>
          </button>
      </div>
  );

  const renderPaymentForm = () => {
     if (selectedMethod === 'CARD') {
         return (
             <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                  <div className="space-y-3">
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase mb-1">Card Number</label>
                          <input type="text" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm" placeholder="0000 0000 0000 0000" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <input type="text" value={cardExp} onChange={(e) => setCardExp(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm" placeholder="MM/YY" />
                          <input type="text" value={cardCvc} onChange={(e) => setCardCvc(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm" placeholder="CVC" />
                      </div>
                  </div>
             </div>
         );
     }
     if (selectedMethod === 'PAYPAL') {
         return <div className="p-4 text-center text-slate-400 text-sm">Redirecting to PayPal...</div>;
     }
     if (selectedMethod === 'YAPPY') {
         return (
             <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Mobile Number</label>
                <input type="text" value={yappyPhone} onChange={(e) => setYappyPhone(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" placeholder="6XXX-XXXX" />
             </div>
         );
     }
     if (selectedMethod === 'CRYPTO') {
         return (
            <div className="space-y-4 text-center">
                <select value={cryptoCurrency} onChange={(e) => setCryptoCurrency(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white">
                    <option value="BTC">Bitcoin</option>
                    <option value="ETH">Ethereum</option>
                </select>
                <div className="bg-white p-2 rounded inline-block">
                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${CRYPTO_WALLETS[cryptoCurrency]}`} alt="QR"/>
                </div>
                <div className="text-xs font-mono text-slate-400 break-all">{CRYPTO_WALLETS[cryptoCurrency]}</div>
                <input type="text" value={txHash} onChange={(e) => setTxHash(e.target.value)} placeholder="Transaction Hash" className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white text-xs font-mono"/>
            </div>
         );
     }
     return null;
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'PROFILE':
        return (
          <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-300">
             <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-white">User Profile</h3>
                    {user.avatar && <img src={user.avatar} alt="Avatar" className="w-10 h-10 rounded-full border border-slate-700" />}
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

                    <div className="pt-6 border-t border-slate-800 mt-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <Key size={18} className="text-yellow-500" />
                                <h4 className="text-sm font-bold text-white uppercase">API Configuration</h4>
                            </div>
                            <button 
                                onClick={() => setShowApiDocs(!showApiDocs)}
                                className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300"
                            >
                                <HelpCircle size={14} /> How to get API Key?
                            </button>
                        </div>

                        {showApiDocs && (
                            <div className="mb-4 bg-blue-900/10 border border-blue-500/20 rounded-lg p-4 animate-in fade-in slide-in-from-top-2">
                                <h5 className="text-sm font-bold text-blue-200 mb-2 flex items-center gap-2">
                                    <ExternalLink size={14} /> Quick Setup Guide
                                </h5>
                                <ol className="list-decimal pl-5 space-y-2 text-xs text-slate-300">
                                    <li>
                                        Visit <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline font-bold">Google AI Studio</a> and log in with your Google account.
                                    </li>
                                    <li>Click the <strong>"Create API key"</strong> button (usually top-left).</li>
                                    <li>Choose a project (or create a new one) to link the key to.</li>
                                    <li>Copy the generated string starting with <code>AIza...</code>.</li>
                                    <li>Paste it below and click "Save Changes". We encrypt it locally.</li>
                                </ol>
                            </div>
                        )}

                        <div className="bg-slate-950 border border-slate-800 rounded p-4">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Gemini API Key</label>
                            <div className="relative">
                                <input 
                                    type={showKey ? "text" : "password"} 
                                    value={apiKey} 
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="Paste your key here (AIza...)"
                                    className="w-full bg-slate-900 border border-slate-700 rounded pl-4 pr-20 py-2 text-white focus:border-blue-500 outline-none text-sm font-mono"
                                />
                                <div className="absolute right-3 top-2.5 flex items-center gap-2">
                                    {apiKey && (
                                        <button 
                                            onClick={() => setApiKey('')}
                                            className="text-slate-500 hover:text-red-400 transition-colors"
                                            title="Clear API Key"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => setShowKey(!showKey)}
                                        className="text-slate-500 hover:text-white transition-colors"
                                        title={showKey ? "Hide Key" : "Show Key"}
                                    >
                                        {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                                <Lock size={10} className="text-green-500" />
                                <p className="text-[10px] text-slate-500">
                                    Your key is <strong>encrypted</strong> in your browser's local storage and never shared with third parties.
                                </p>
                            </div>
                        </div>
                    </div>
                    
                    <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
                        <button 
                            onClick={onLogout}
                            className="text-red-400 hover:text-red-300 text-sm flex items-center gap-2"
                        >
                            <LogOut size={16} /> Sign Out
                        </button>
                        <button 
                            onClick={handleSaveProfile}
                            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                        >
                            Save Changes
                        </button>
                    </div>
                </div>
             </div>
          </div>
        );
      
      case 'SUBSCRIPTION':
          return (
            <div className="max-w-3xl mx-auto animate-in fade-in duration-300">
                <div className="text-center mb-10">
                    <h3 className="text-2xl font-bold text-white mb-2">Upgrade to Pro</h3>
                    <p className="text-slate-400">Unlock the full potential of algorithmic trading.</p>
                </div>
                <div className={`relative bg-gradient-to-b from-slate-900 to-slate-950 border ${isPro ? 'border-green-500/50' : 'border-blue-500/30'} rounded-2xl p-6 md:p-8 shadow-2xl overflow-hidden`}>
                     <div className="flex flex-col lg:flex-row gap-8">
                        <div className="flex-1">
                            <h4 className="text-xl font-bold text-white mb-2">Pro Plan</h4>
                            <span className="text-4xl font-bold text-white">$15.00</span>
                            <span className="text-slate-500">/month</span>
                            
                            <ul className="mt-6 space-y-3">
                                {['Unlimited Strategies', 'AI Architect Access', 'Real-time Market Data', 'Cloud Deployment', 'Priority Support'].map((feature, i) => (
                                    <li key={i} className="flex items-center gap-3 text-sm text-slate-300">
                                        <div className="bg-green-500/20 p-1 rounded-full"><Check size={12} className="text-green-500"/></div>
                                        {feature}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="w-full lg:w-80 bg-slate-950 rounded-xl p-6 border border-slate-800">
                             {!isPro ? (
                                 <>
                                    <div className="mb-4 text-center"><h5 className="font-bold text-white">Payment Method</h5></div>
                                    {renderPaymentMethodSelector()}
                                    {renderPaymentForm()}
                                    {selectedMethod !== 'PAYPAL' && (
                                        <button onClick={handlePayment} disabled={isProcessing} className="w-full mt-6 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2">
                                            {isProcessing ? <Loader2 className="animate-spin" size={18}/> : "Subscribe Now"}
                                        </button>
                                    )}
                                 </>
                             ) : (
                                 <div className="h-full flex flex-col items-center justify-center text-center py-8">
                                     <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
                                         <CheckCircle size={32} className="text-green-500" />
                                     </div>
                                     <h3 className="text-xl font-bold text-white mb-1">Plan Active</h3>
                                     <p className="text-sm text-slate-400">Your next billing date is April 1, 2026</p>
                                     <button className="mt-6 text-sm text-slate-500 hover:text-white underline">Cancel Subscription</button>
                                 </div>
                             )}
                        </div>
                     </div>
                </div>
            </div>
          );
      case 'CLOUD':
          return (
             <div className="max-w-4xl mx-auto animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-xl font-bold text-white">Cloud Instances</h2>
                        <p className="text-sm text-slate-400">Deploy and manage your trading bots in the cloud.</p>
                    </div>
                    <button 
                        onClick={handleCreateBot}
                        disabled={!isPro || botLoading}
                        className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2"
                    >
                        {botLoading ? <Loader2 className="animate-spin" size={16}/> : <Server size={16}/>}
                        Deploy New Bot
                    </button>
                </div>
                
                {!isPro ? (
                    <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl border-dashed">
                        <Cloud size={48} className="mx-auto text-slate-600 mb-4"/>
                        <h3 className="text-lg font-bold text-white mb-2">Cloud Features Locked</h3>
                        <p className="text-slate-400 mb-6 max-w-md mx-auto">Upgrade to Pro to deploy 24/7 trading bots on our high-performance cloud infrastructure.</p>
                        <button onClick={() => setActiveTab('SUBSCRIPTION')} className="text-blue-400 hover:text-blue-300 font-bold">View Plans</button>
                    </div>
                ) : botCreated ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                        <div className="flex items-center gap-4">
                            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                            <div>
                                <h4 className="font-bold text-white">Alpha-Bot-v1</h4>
                                <p className="text-xs text-slate-400 font-mono">ID: i-0x8374... • us-east-1</p>
                            </div>
                            <div className="ml-auto text-right">
                                <span className="text-xs text-slate-500">Uptime</span>
                                <p className="font-mono text-white">00:01:23</p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-12 text-slate-500">
                        No active instances. Click "Deploy New Bot" to get started.
                    </div>
                )}
             </div>
          );
      case 'DOCS':
          return (
            <div className="flex flex-col md:flex-row h-full gap-6 animate-in fade-in duration-300">
                {/* Docs Sidebar / Mobile Nav */}
                <div className="w-full md:w-64 shrink-0 flex flex-col gap-2 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 hidden md:block px-2">Documentation</h3>
                    <div className="flex flex-row md:flex-col gap-2">
                        {DOCS_SECTIONS.map((section) => (
                            <button
                                key={section.id}
                                onClick={() => setActiveDocSection(section.id)}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap text-left w-full ${
                                    activeDocSection === section.id 
                                    ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' 
                                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                                role="tab"
                                aria-selected={activeDocSection === section.id}
                            >
                                <section.icon size={18} className={activeDocSection === section.id ? 'text-blue-400' : 'text-slate-500'} />
                                {section.title}
                                {activeDocSection === section.id && <ChevronRight size={14} className="ml-auto hidden md:block" />}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Docs Content Area */}
                <div className="flex-1 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 md:p-8 overflow-y-auto" role="tabpanel">
                    {DOCS_SECTIONS.find(s => s.id === activeDocSection)?.content}
                </div>
            </div>
          );
      default:
        return null;
    }
  };

  return (
    <div className="flex-1 h-full bg-slate-950 overflow-hidden flex flex-col">
      <div className="p-6 border-b border-slate-800 bg-slate-900 shrink-0">
        <h1 className="text-xl font-bold text-white">Settings & Account</h1>
        <p className="text-xs text-slate-400 mt-1">Manage your profile, subscription, cloud resources, and documentation.</p>
      </div>
      
      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Main Settings Navigation */}
          <div className="w-full md:w-64 bg-slate-900/50 border-b md:border-b-0 md:border-r border-slate-800 p-2 md:p-4 flex flex-row md:flex-col gap-1 overflow-x-auto shrink-0 no-scrollbar" role="tablist">
              {[
                  { id: 'PROFILE', label: 'Profile', icon: User },
                  { id: 'SUBSCRIPTION', label: 'Subscription', icon: CreditCard },
                  { id: 'CLOUD', label: 'Cloud', icon: Cloud },
                  { id: 'DOCS', label: 'Docs', icon: Book },
              ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as SettingsTab)}
                    className={`flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap outline-none focus:ring-2 focus:ring-blue-500/50 ${
                        activeTab === item.id 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' 
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                    role="tab"
                    aria-selected={activeTab === item.id}
                  >
                      <item.icon size={18} />
                      <span className="hidden sm:inline">{item.label}</span>
                  </button>
              ))}
          </div>
          
          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-950 relative">
              {renderContent()}
          </div>
      </div>
    </div>
  );
};

export default SettingsScreen;