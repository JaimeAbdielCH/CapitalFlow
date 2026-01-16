import React, { useState, useEffect } from 'react';
import { User, CreditCard, Cloud, Book, Check, Server, ArrowRight, Shield, LogOut, Smartphone, Globe, Lock, Loader2, Key, Eye, EyeOff, Bitcoin, Copy, CheckCircle } from 'lucide-react';
import { UserProfile, PaymentMethod } from '../types';
import { upgradeUserSubscription } from '../services/authService';
import { getUserLocation, getStoredPaymentMethods, processPayment } from '../services/paymentService';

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

const SettingsScreen: React.FC<SettingsScreenProps> = ({ user, onUpgrade, onLogout }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('PROFILE');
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
        if (loc.country === 'PA') {
            // Optional: Auto select Yappy if popular in region, but let's stick to Card default
        }
    };
    initPaymentData();
    
    // Load saved API key
    const savedKey = localStorage.getItem('capital_flow_gemini_key');
    if (savedKey) setApiKey(savedKey);
  }, []);

  const handleSaveProfile = () => {
      if (apiKey.trim()) {
          localStorage.setItem('capital_flow_gemini_key', apiKey.trim());
      } else {
          localStorage.removeItem('capital_flow_gemini_key');
      }
      alert("Settings saved successfully.");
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
    // Simulate payment and provisioning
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
      switch(selectedMethod) {
          case 'CARD':
              return (
                  <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                      {savedMethods.length > 0 && (
                          <div className="mb-4">
                              <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Saved Methods</label>
                              {savedMethods.map(m => (
                                  <div key={m.id} className="flex items-center gap-3 p-3 bg-slate-900 border border-slate-700 rounded-lg cursor-pointer hover:border-blue-500">
                                      <CreditCard size={16} className="text-slate-300"/>
                                      <span className="text-sm text-white flex-1">{m.brand} •••• {m.last4}</span>
                                      <input type="radio" name="saved_card" defaultChecked={m.isDefault} className="accent-blue-500"/>
                                  </div>
                              ))}
                              <div className="relative flex items-center gap-2 py-4">
                                  <div className="h-px bg-slate-800 flex-1"></div>
                                  <span className="text-xs text-slate-500">OR PAY WITH NEW CARD</span>
                                  <div className="h-px bg-slate-800 flex-1"></div>
                              </div>
                          </div>
                      )}

                      <div className="space-y-3">
                          <div>
                              <label className="text-xs font-bold text-slate-500 uppercase mb-1">Card Number</label>
                              <div className="relative">
                                <CreditCard className="absolute left-3 top-2.5 text-slate-500" size={16} />
                                <input 
                                    type="text" 
                                    placeholder="0000 0000 0000 0000"
                                    value={cardNumber}
                                    onChange={(e) => setCardNumber(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:outline-none focus:border-blue-500 font-mono text-sm"
                                />
                              </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="text-xs font-bold text-slate-500 uppercase mb-1">Expiry</label>
                                  <input 
                                    type="text" 
                                    placeholder="MM/YY"
                                    value={cardExp}
                                    onChange={(e) => setCardExp(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 font-mono text-sm"
                                  />
                              </div>
                              <div>
                                  <label className="text-xs font-bold text-slate-500 uppercase mb-1">CVC</label>
                                  <div className="relative">
                                    <Lock className="absolute left-3 top-2.5 text-slate-500" size={14} />
                                    <input 
                                        type="text" 
                                        placeholder="123"
                                        value={cardCvc}
                                        onChange={(e) => setCardCvc(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-white focus:outline-none focus:border-blue-500 font-mono text-sm"
                                    />
                                  </div>
                              </div>
                          </div>
                          <div className="flex items-center gap-2 pt-2">
                              <input 
                                type="checkbox" 
                                id="saveCard" 
                                checked={saveCard} 
                                onChange={(e) => setSaveCard(e.target.checked)}
                                className="rounded bg-slate-900 border-slate-700 text-blue-500 focus:ring-0"
                              />
                              <label htmlFor="saveCard" className="text-xs text-slate-400 select-none cursor-pointer">
                                  Securely save for future payments
                              </label>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                               <Shield size={10} className="text-green-500" />
                               <span>256-bit SSL Encrypted • PCI DSS Compliant</span>
                          </div>
                      </div>
                  </div>
              );
          case 'PAYPAL':
              return (
                  <div className="text-center py-6 animate-in fade-in slide-in-from-bottom-2">
                      <p className="text-sm text-slate-400 mb-4">You will be redirected to PayPal to complete your secure transaction.</p>
                      <button className="w-full bg-[#FFC439] hover:bg-[#F4BB2E] text-slate-900 font-bold py-3 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95">
                          <span className="italic font-bold text-[#003087]">Pay<span className="text-[#009cde]">Pal</span></span> Checkout
                      </button>
                  </div>
              );
          case 'YAPPY':
              return (
                  <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                      <div className="bg-[#FF6B00]/10 border border-[#FF6B00]/30 rounded-lg p-4 text-center">
                         <h4 className="text-[#FF6B00] font-bold mb-1">Pay with Yappy</h4>
                         <p className="text-xs text-slate-400">Enter your registered mobile number below.</p>
                      </div>
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase mb-1">Mobile Number</label>
                          <div className="relative">
                            <Smartphone className="absolute left-3 top-2.5 text-slate-500" size={16} />
                            <input 
                                type="tel" 
                                placeholder="6XXX-XXXX"
                                value={yappyPhone}
                                onChange={(e) => setYappyPhone(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:outline-none focus:border-[#FF6B00] font-mono text-sm"
                            />
                          </div>
                      </div>
                      <p className="text-[10px] text-slate-500 text-center">
                          A payment request will be sent to your Yappy app. Please approve it within 5 minutes.
                      </p>
                  </div>
              );
          case 'CRYPTO':
              return (
                  <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase mb-1">Select Currency</label>
                          <select 
                             value={cryptoCurrency}
                             onChange={(e) => setCryptoCurrency(e.target.value)}
                             className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                          >
                              <option value="BTC">Bitcoin (BTC)</option>
                              <option value="ETH">Ethereum (ETH)</option>
                              <option value="USDT">Tether (USDT - TRC20)</option>
                              <option value="SOL">Solana (SOL)</option>
                          </select>
                      </div>

                      <div className="bg-white p-4 rounded-xl flex flex-col items-center">
                          <img 
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${CRYPTO_WALLETS[cryptoCurrency]}`} 
                              alt="QR Code" 
                              className="w-32 h-32 mb-3 mix-blend-multiply"
                          />
                          <p className="text-slate-900 font-bold text-sm mb-1">Send $15.00 worth of {cryptoCurrency}</p>
                          <div className="flex items-center gap-2 w-full bg-slate-100 p-2 rounded border border-slate-200">
                             <span className="text-xs font-mono text-slate-600 truncate flex-1">{CRYPTO_WALLETS[cryptoCurrency]}</span>
                             <button onClick={copyToClipboard} className="text-slate-500 hover:text-slate-900">
                                 {copiedAddress ? <CheckCircle size={16} className="text-green-500"/> : <Copy size={16}/>}
                             </button>
                          </div>
                      </div>

                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase mb-1">Transaction Hash (TxID)</label>
                          <input 
                              type="text" 
                              placeholder="Paste the transaction hash here..."
                              value={txHash}
                              onChange={(e) => setTxHash(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500 font-mono text-xs"
                          />
                      </div>
                      <p className="text-[10px] text-slate-500 text-center">
                          We will verify the transaction on the blockchain. This usually takes 1-5 minutes.
                      </p>
                  </div>
              );
      }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'PROFILE':
        return (
          <div className="max-w-2xl mx-auto space-y-6">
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
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Login Provider</label>
                        <div className="flex items-center gap-2 px-4 py-2 bg-slate-950 border border-slate-800 rounded text-slate-400 text-sm">
                            {user.provider === 'GOOGLE' && <span className="font-bold">Google</span>}
                            {user.provider === 'FACEBOOK' && <span className="font-bold">Facebook</span>}
                            {user.provider === 'TWITTER' && <span className="font-bold">X (Twitter)</span>}
                        </div>
                    </div>

                    <div className="pt-6 border-t border-slate-800 mt-6">
                        <div className="flex items-center gap-2 mb-4">
                            <Key size={18} className="text-yellow-500" />
                            <h4 className="text-sm font-bold text-white uppercase">API Configuration</h4>
                        </div>
                        <div className="bg-slate-950 border border-slate-800 rounded p-4">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Gemini API Key</label>
                            <div className="relative">
                                <input 
                                    type={showKey ? "text" : "password"} 
                                    value={apiKey} 
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="Enter your Gemini API Key"
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-4 py-2 text-white focus:border-blue-500 outline-none text-sm pr-10"
                                />
                                <button 
                                    onClick={() => setShowKey(!showKey)}
                                    className="absolute right-3 top-2.5 text-slate-500 hover:text-white"
                                >
                                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            <p className="text-[10px] text-slate-500 mt-2">
                                If provided, this key overrides the system environment variable. Saved locally in your browser.
                            </p>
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
            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-10">
                    <h3 className="text-2xl font-bold text-white mb-2">Upgrade to Pro</h3>
                    <p className="text-slate-400">Unlock the full potential of algorithmic trading with our premium cloud infrastructure.</p>
                </div>

                <div className={`relative bg-gradient-to-b from-slate-900 to-slate-950 border ${isPro ? 'border-green-500/50' : 'border-blue-500/30'} rounded-2xl p-6 md:p-8 shadow-2xl overflow-hidden`}>
                    <div className={`absolute top-0 right-0 ${isPro ? 'bg-green-600' : 'bg-blue-600'} text-white text-xs font-bold px-3 py-1 rounded-bl-lg`}>
                        {isPro ? 'ACTIVE' : 'RECOMMENDED'}
                    </div>
                    
                    <div className="flex flex-col lg:flex-row gap-8">
                        <div className="flex-1">
                            <h4 className="text-xl font-bold text-white mb-2">Capital Flow Cloud Pro</h4>
                            <div className="flex items-baseline gap-1 mb-6">
                                <span className="text-4xl font-bold text-white">$15.00</span>
                                <span className="text-slate-500">/ month</span>
                            </div>
                            <ul className="space-y-3 mb-8">
                                {[
                                    'Unlimited Backtesting Runs',
                                    '1 Dedicated Cloud Bot Instance',
                                    'Priority AI Strategy Generation',
                                    'Real-time SMS & Email Alerts',
                                    'Advanced Market Metrics'
                                ].map((feat, i) => (
                                    <li key={i} className="flex items-center gap-3 text-slate-300 text-sm">
                                        <div className="bg-green-500/20 rounded-full p-1">
                                            <Check size={12} className="text-green-400"/>
                                        </div>
                                        {feat}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        
                        {/* Payment / Status Column */}
                        <div className="w-full lg:w-80 bg-slate-950 rounded-xl p-6 border border-slate-800">
                            {isPro ? (
                                <div className="text-center space-y-3">
                                    <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto">
                                        <Check size={32} className="text-green-500" />
                                    </div>
                                    <h5 className="font-bold text-white">Active Plan</h5>
                                    <p className="text-xs text-slate-400">Renews on Oct 24, 2024</p>
                                    <button className="text-xs text-red-400 hover:text-red-300 underline">Cancel Subscription</button>
                                </div>
                            ) : (
                                <div>
                                    <div className="mb-4 text-center">
                                        <h5 className="font-bold text-white mb-1">Select Payment Method</h5>
                                        {userCountry === 'PA' && <div className="text-[10px] text-green-400 flex items-center justify-center gap-1"><Globe size={10}/> Panama Region Detected</div>}
                                    </div>
                                    
                                    {renderPaymentMethodSelector()}
                                    {renderPaymentForm()}

                                    {selectedMethod !== 'PAYPAL' && (
                                        <button 
                                            onClick={handlePayment}
                                            disabled={isProcessing}
                                            className="w-full mt-6 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-lg shadow-lg shadow-blue-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {isProcessing ? (
                                                <><Loader2 className="animate-spin" size={18}/> Verifying...</>
                                            ) : (
                                                <><Check size={18} /> Confirm Subscription</>
                                            )}
                                        </button>
                                    )}
                                    <p className="text-[10px] text-slate-500 mt-4 text-center">Secure payment processing via Stripe/PayPal/Crypto.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );

      case 'CLOUD':
        return (
            <div className="max-w-2xl mx-auto">
                {!isPro ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
                        <Cloud size={48} className="text-slate-600 mx-auto mb-4" />
                        <h3 className="text-lg font-bold text-white mb-2">Cloud Deployment Locked</h3>
                        <p className="text-slate-400 mb-6">You need an active Pro subscription to deploy Freqtrade bots to our cloud.</p>
                        <button 
                           onClick={() => setActiveTab('SUBSCRIPTION')}
                           className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-medium"
                        >
                            View Subscription Plans
                        </button>
                    </div>
                ) : botCreated ? (
                     <div className="bg-slate-900 border border-green-500/30 rounded-xl p-8 text-center">
                        <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Server size={32} className="text-green-500" />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Bot Deployed Successfully!</h3>
                        <p className="text-slate-400 mb-6">Your instance <strong>{botName}</strong> is initializing in <strong>{region}</strong>. You will receive an email with SSH keys shortly.</p>
                        <button 
                            onClick={() => setBotCreated(false)}
                            className="text-blue-400 hover:text-blue-300 text-sm underline"
                        >
                            Deploy another instance
                        </button>
                     </div>
                ) : (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8">
                        <div className="flex items-center gap-3 mb-6">
                            <Cloud className="text-blue-500" size={24} />
                            <h3 className="text-lg font-bold text-white">Deploy Cloud Instance</h3>
                        </div>
                        <form onSubmit={handleCreateBot} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Instance Name</label>
                                <input 
                                    required
                                    type="text" 
                                    value={botName}
                                    onChange={(e) => setBotName(e.target.value)}
                                    placeholder="e.g. BTC-Trend-Bot-01" 
                                    className="w-full bg-slate-950 border border-slate-800 rounded px-4 py-2 text-white focus:border-blue-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Region</label>
                                <select 
                                    value={region}
                                    onChange={(e) => setRegion(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded px-4 py-2 text-white focus:border-blue-500 outline-none appearance-none"
                                >
                                    <option value="us-east-1">US East (N. Virginia)</option>
                                    <option value="eu-west-1">EU West (Ireland)</option>
                                    <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
                                </select>
                            </div>
                            
                             {/* Simplified Payment for Cloud One-time fee */}
                            <div className="p-4 bg-slate-950 rounded border border-slate-700 mt-4">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-bold text-slate-400 uppercase">Payment Method</span>
                                    {userCountry === 'PA' && <span className="text-[10px] text-green-500 flex items-center gap-1"><Globe size={8}/> Panama</span>}
                                </div>
                                <div className="flex gap-2">
                                     <select className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-white focus:border-blue-500 outline-none">
                                         {savedMethods.map(m => (
                                             <option key={m.id} value={m.id}>{m.brand} •••• {m.last4}</option>
                                         ))}
                                         <option value="new_card">Add New Card...</option>
                                         <option value="paypal">PayPal</option>
                                         {userCountry === 'PA' && <option value="yappy">Yappy</option>}
                                     </select>
                                </div>
                            </div>

                            <div className="pt-4">
                                <button 
                                    type="submit"
                                    disabled={botLoading}
                                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2"
                                >
                                    {botLoading ? (
                                        <>Provisioning Server...</>
                                    ) : (
                                        <>Pay & Launch ($25.00) <ArrowRight size={16}/></>
                                    )}
                                </button>
                                <p className="text-[10px] text-slate-500 mt-2 text-center">
                                    One-time provisioning fee of $25.00 applies per instance.
                                </p>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        );

      case 'DOCS':
        return (
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-8">
                    <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                        <Book className="text-blue-500" /> Documentation
                    </h3>
                    <div className="space-y-8">
                        <section>
                            <h4 className="text-lg font-semibold text-white mb-2">1. Getting Started</h4>
                            <p className="text-slate-400 text-sm leading-relaxed mb-2">
                                Capital Flow helps you visually build strategies for Freqtrade. Start by using the <strong>Strategy Builder</strong> to drag and drop indicators. Connect logic blocks with conditions (AND/OR) and finalize with Buy/Sell actions.
                            </p>
                        </section>
                        <section>
                            <h4 className="text-lg font-semibold text-white mb-2">2. AI Strategy Architect (PRO)</h4>
                            <p className="text-slate-400 text-sm leading-relaxed mb-2">
                                Go to the "AI Strategy" tab. Describe your market thesis in plain English (e.g., "Buy when Bitcoin dips 5% but volume is high"). The Gemini AI will construct a valid logic pipeline for you.
                            </p>
                        </section>
                        <section>
                            <h4 className="text-lg font-semibold text-white mb-2">3. Market Intelligence (PRO)</h4>
                            <p className="text-slate-400 text-sm leading-relaxed mb-2">
                                The Market Data tab uses Gemini and Google Search to find real-time sentiment. You can customize the AI prompt in the settings or via the gear icon in the Market Dashboard to focus on specific assets.
                            </p>
                        </section>
                        <section>
                            <h4 className="text-lg font-semibold text-white mb-2">4. Cloud Deployment (PRO)</h4>
                            <p className="text-slate-400 text-sm leading-relaxed mb-2">
                                With a Pro subscription ($15/mo), you can spawn a pre-configured Docker instance of Freqtrade in the cloud directly from this dashboard.
                            </p>
                        </section>
                    </div>
                </div>
            </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="flex-1 h-full bg-slate-950 overflow-hidden flex flex-col">
      <div className="p-6 border-b border-slate-800 bg-slate-900">
        <h1 className="text-xl font-bold text-white">Settings & Account</h1>
        <p className="text-xs text-slate-400 mt-1">Manage your profile, subscription, and cloud resources.</p>
      </div>
      
      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Settings Sidebar - Horizontal Scroll on Mobile, Vertical on Desktop */}
          <div className="w-full md:w-64 bg-slate-900/50 border-b md:border-b-0 md:border-r border-slate-800 p-2 md:p-4 flex flex-row md:flex-col gap-1 overflow-x-auto shrink-0 no-scrollbar">
              {[
                  { id: 'PROFILE', label: 'Profile', icon: User },
                  { id: 'SUBSCRIPTION', label: 'Subscription', icon: CreditCard },
                  { id: 'CLOUD', label: 'Cloud', icon: Cloud },
                  { id: 'DOCS', label: 'Docs', icon: Book },
              ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as SettingsTab)}
                    className={`flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                        activeTab === item.id 
                        ? 'bg-blue-600 text-white' 
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                      <item.icon size={18} />
                      <span className="hidden sm:inline">{item.label}</span>
                      <span className="sm:hidden">{item.label === 'Documentation' ? 'Docs' : item.label}</span>
                  </button>
              ))}
          </div>
          
          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8">
              {renderContent()}
          </div>
      </div>
    </div>
  );
};

export default SettingsScreen;