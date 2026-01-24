import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import BuilderCanvas from './components/BuilderCanvas';
import MarketStream from './components/MarketStream';
import CodeViewer from './components/CodeViewer';
import AIStrategyBuilder from './components/AIStrategyBuilder';
import MarketDashboard from './components/MarketDashboard';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import SettingsScreen from './components/SettingsScreen';
import LoginScreen from './components/LoginScreen';
import PaywallModal from './components/PaywallModal';
import CryptoBubbleMap from './components/CryptoBubbleMap';
import OnboardingTour from './components/OnboardingTour';
import { StrategyBlock, ViewMode, UserProfile } from './types';
import { Loader2, Menu } from 'lucide-react';
import { auth } from './firebaseConfig';
import { logoutUser } from './services/authService';
import { captureAnonymousSession, markAsVisited } from './services/trackingService';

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
  
  // Onboarding State
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [startBuilderTour, setStartBuilderTour] = useState(false);
  
  // Mobile State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const isPro = user?.subscriptionTier === 'PRO';

  // Listen for Firebase Auth changes
  useEffect(() => {
    // If auth is not initialized (Demo Mode), skip listener
    if (!auth) {
        setAuthInitializing(false);
        return;
    }
    setAuthInitializing(false);
  }, []);

  // Check for first visit / anonymous tracking on mount
  useEffect(() => {
    const initTracking = async () => {
        const session = await captureAnonymousSession();
        if (session.isFirstVisit) {
            setShowOnboarding(true);
        }
        console.log("Session Tracker:", session);
    };
    initTracking();
  }, []);

  const closeOnboarding = () => {
      setShowOnboarding(false);
      markAsVisited();
      // Trigger the Builder Tour after the main welcome tour
      setStartBuilderTour(true);
  };

  const handleRestartTour = () => {
      setStartBuilderTour(false); // Reset builder tour state so it can re-trigger
      setShowOnboarding(true); // Start main tour
      if (isSidebarOpen) setIsSidebarOpen(false); // Close mobile sidebar if open
  };

  const handleLogin = (userProfile: UserProfile) => {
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
    const proViews = ['AI_STRATEGY', 'MARKET_DATA', 'ANALYTICS', 'CRYPTO_BUBBLE'];
    
    if (proViews.includes(newView) && !isPro) {
       setShowPaywall(newView.replace('_', ' '));
    } else {
       setView(newView);
       setIsSidebarOpen(false); // Close sidebar on mobile navigation
    }
  };

  const handleUpgrade = () => {
    if (user) {
        setUser({ ...user, subscriptionTier: 'PRO' });
        setShowPaywall(null);
        if (showPaywall) {
             if (showPaywall === 'AI STRATEGY') setView('AI_STRATEGY');
             if (showPaywall === 'MARKET DATA') setView('MARKET_DATA');
             if (showPaywall === 'ANALYTICS') setView('ANALYTICS');
             if (showPaywall === 'CRYPTO BUBBLE') setView('CRYPTO_BUBBLE');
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
        <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 text-slate-400 p-8 text-center">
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
            triggerWalkthrough={startBuilderTour}
          />
        );
      case 'MARKET_STREAM':
        return (
          <MarketStream />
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
      case 'CRYPTO_BUBBLE':
        return (
          <CryptoBubbleMap />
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
          <div className="flex-1 flex items-center justify-center bg-slate-950 text-slate-400 p-4">
            <div className="text-center p-8 border border-slate-800 rounded-xl bg-slate-900/50 max-w-md w-full">
               <h2 className="text-xl font-bold text-white mb-2">Backtesting Engine</h2>
               <p className="mb-6">Connect to a local Freqtrade instance or upload historical data to run simulations.</p>
               <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors w-full sm:w-auto">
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
      
      {showOnboarding && <OnboardingTour onClose={closeOnboarding} />}

      {showPaywall && (
          <PaywallModal 
            featureName={showPaywall} 
            onClose={() => setShowPaywall(null)} 
            onUpgrade={handleUpgrade}
          />
      )}

      {/* Mobile Header */}
      <div className="md:hidden absolute top-0 left-0 right-0 h-16 bg-slate-900 border-b border-slate-800 flex items-center px-4 z-40 justify-between">
          <div className="flex items-center gap-2 font-bold text-white">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">C</div>
            Capital Flow
          </div>
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 text-slate-300 hover:text-white"
          >
            <Menu size={24} />
          </button>
      </div>

      {/* Sidebar Container: Mobile Drawer + Desktop Static */}
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
            className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm"
            onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar Content */}
      <div className={`
          fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
         <Sidebar 
            currentView={view} 
            setView={handleViewChange} 
            isPro={isPro} 
            onClose={() => setIsSidebarOpen(false)}
            onRestartTour={handleRestartTour}
         />
      </div>
      
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 pt-16 md:pt-0 relative">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;