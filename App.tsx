import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import BuilderCanvas from './components/BuilderCanvas';
import MarketPreview from './components/MarketPreview';
import CodeViewer from './components/CodeViewer';
import AIStrategyBuilder from './components/AIStrategyBuilder';
import MarketDashboard from './components/MarketDashboard';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import SettingsScreen from './components/SettingsScreen';
import LoginScreen from './components/LoginScreen';
import PaywallModal from './components/PaywallModal';
import { StrategyBlock, ViewMode, UserProfile } from './types';
import { Loader2 } from 'lucide-react';
import { auth } from './firebaseConfig';
import { logoutUser } from './services/authService';

const App: React.FC = () => {
  // Authentication State
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authInitializing, setAuthInitializing] = useState(true);

  // App State
  const [view, setView] = useState<ViewMode>('BUILDER');
  const [blocks, setBlocks] = useState<StrategyBlock[]>([]);
  const [generatedStrategy, setGeneratedStrategy] = useState<{code: string, explanation: string} | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPaywall, setShowPaywall] = useState<string | null>(null);

  const isPro = user?.subscriptionTier === 'PRO';

  // Listen for Firebase Auth changes
  useEffect(() => {
    // If auth is not initialized (Demo Mode), skip listener
    if (!auth) {
        setAuthInitializing(false);
        return;
    }

    // Auth listener removed due to missing modules in current environment.
    // In a real environment with valid firebase modules, onAuthStateChanged logic would go here.
    
    setAuthInitializing(false);
  }, []);

  const handleLogin = (userProfile: UserProfile) => {
    // handled by onAuthStateChanged for real auth, 
    // but used here for Demo Mode login coming from LoginScreen
    setUser(userProfile);
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setView('BUILDER');
  };

  const handleCodeGenerated = (code: string, explanation: string) => {
    setGeneratedStrategy({ code, explanation });
    setView('CODE');
  };

  const handleViewChange = (newView: ViewMode) => {
    const proViews = ['AI_STRATEGY', 'MARKET_DATA', 'ANALYTICS'];
    
    if (proViews.includes(newView) && !isPro) {
       setShowPaywall(newView.replace('_', ' '));
    } else {
       setView(newView);
    }
  };

  const handleUpgrade = () => {
    if (user) {
        setUser({ ...user, subscriptionTier: 'PRO' });
        setShowPaywall(null);
        // Automatically redirect to the feature they wanted if applicable, or just close modal
        if (showPaywall) {
            // Find the view enum key that matches
             if (showPaywall === 'AI STRATEGY') setView('AI_STRATEGY');
             if (showPaywall === 'MARKET DATA') setView('MARKET_DATA');
             if (showPaywall === 'ANALYTICS') setView('ANALYTICS');
        }
    }
  };

  if (authInitializing) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 size={48} className="animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
      return <LoginScreen onLogin={handleLogin} />;
  }

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 text-slate-400">
          <Loader2 size={48} className="animate-spin text-blue-500 mb-4" />
          <h2 className="text-xl font-semibold text-white">Synthesizing Strategy...</h2>
          <p className="text-sm mt-2 opacity-70">Gemini AI is optimizing your Freqtrade configuration</p>
        </div>
      );
    }

    switch (view) {
      case 'BUILDER':
        return (
          <BuilderCanvas 
            blocks={blocks} 
            setBlocks={setBlocks} 
            onGenerateCode={handleCodeGenerated}
            setLoading={setLoading}
          />
        );
      case 'AI_STRATEGY':
        return (
          <AIStrategyBuilder 
            setBlocks={setBlocks} 
            onNavigateToBuilder={() => setView('BUILDER')} 
          />
        );
      case 'MARKET_DATA':
        return (
          <MarketDashboard />
        );
      case 'ANALYTICS':
        return (
          <AnalyticsDashboard />
        );
      case 'SETTINGS':
        return (
          <SettingsScreen 
            user={user} 
            onUpgrade={handleUpgrade} 
            onLogout={handleLogout}
          />
        );
      case 'CODE':
        return generatedStrategy ? (
          <CodeViewer 
            code={generatedStrategy.code} 
            explanation={generatedStrategy.explanation} 
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-slate-950 text-slate-500">
            <p>No strategy generated yet. Go to Builder to create one.</p>
          </div>
        );
      case 'BACKTEST':
        return (
          <div className="flex-1 flex items-center justify-center bg-slate-950 text-slate-400">
            <div className="text-center p-8 border border-slate-800 rounded-xl bg-slate-900/50 max-w-md">
               <h2 className="text-xl font-bold text-white mb-2">Backtesting Engine</h2>
               <p className="mb-6">Connect to a local Freqtrade instance or upload historical data to run simulations.</p>
               <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors">
                 Connect Instance
               </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen w-screen bg-slate-950 text-slate-200 font-sans overflow-hidden relative">
      
      {showPaywall && (
          <PaywallModal 
            featureName={showPaywall} 
            onClose={() => setShowPaywall(null)} 
            onUpgrade={handleUpgrade}
          />
      )}

      <Sidebar currentView={view} setView={handleViewChange} isPro={isPro} />
      
      <main className="flex-1 flex flex-col min-w-0">
        {renderContent()}
      </main>

      {/* Right panel is only visible in Builder mode for immediate feedback */}
      {view === 'BUILDER' && <MarketPreview />}
    </div>
  );
};

export default App;