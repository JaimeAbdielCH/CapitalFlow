import React, { useState } from 'react';
import { Loader2, Globe, Shield, Zap, AlertCircle } from 'lucide-react';
import { UserProfile } from '../types';
import { loginWithSocial } from '../services/authService';
import Logo from './Logo';

interface LoginScreenProps {
  onLogin: (user: UserProfile) => void;
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [loading, setLoading] = useState<'GOOGLE' | 'FACEBOOK' | 'TWITTER' | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (provider: 'GOOGLE' | 'FACEBOOK' | 'TWITTER') => {
    setError(null);
    
    if (!agreed) {
        setError("Please acknowledge the Risk Waiver to continue.");
        return;
    }

    setLoading(provider);
    try {
      console.log(`Attempting login with ${provider}...`);
      const user = await loginWithSocial(provider);
      console.log("Login successful:", user);
      if (user) {
          onLogin(user);
      } else {
          setError("Authentication service returned empty profile.");
          setLoading(null);
      }
    } catch (err) {
      console.error("Login failed:", err);
      setError("Login failed. Check connection.");
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
         <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 z-10 relative">
        <div className="text-center mb-10">
          <div className="mx-auto flex items-center justify-center mb-6 h-20">
            <Logo size="xl" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Welcome to Capital Flow</h1>
          <p className="text-slate-400 text-sm">Professional Algorithmic Strategy Builder</p>
        </div>

        <div className="space-y-4 mb-6">
          <button 
            onClick={() => handleLogin('GOOGLE')}
            disabled={loading !== null}
            className={`w-full bg-slate-800 hover:bg-slate-700 text-white font-medium py-3 rounded-lg border border-slate-700 transition-all flex items-center justify-center gap-3 relative overflow-hidden group 
            ${!agreed ? 'opacity-50 cursor-not-allowed' : 'hover:border-blue-500 hover:shadow-lg hover:shadow-blue-900/20 cursor-pointer'}`}
          >
             {loading === 'GOOGLE' ? (
                 <>
                    <Loader2 className="animate-spin" size={20} />
                    <span>Signing in...</span>
                 </>
             ) : (
                 <>
                    <div className="w-5 h-5 flex items-center justify-center bg-white rounded-full p-0.5">
                       <GoogleIcon />
                    </div>
                    <span>Continue with Google</span>
                 </>
             )}
          </button>
        </div>

        <div className={`bg-slate-950/50 border rounded-lg p-4 mb-6 transition-colors ${error ? 'border-red-500/50 bg-red-900/10' : 'border-slate-800'}`}>
            <div className="flex items-start gap-3">
                <input 
                    type="checkbox" 
                    id="tos" 
                    checked={agreed} 
                    onChange={(e) => {
                        setAgreed(e.target.checked);
                        if (e.target.checked) setError(null);
                    }}
                    className="mt-1 cursor-pointer accent-blue-500 h-4 w-4 shrink-0 rounded border-slate-700 bg-slate-900 focus:ring-blue-500"
                />
                <label htmlFor="tos" className="text-xs text-slate-400 cursor-pointer select-none leading-relaxed">
                    I acknowledge that algorithmic trading involves <strong className="text-slate-200">high risk</strong>. Capital Flow is a software drafting tool, not a financial advisor. I agree to <strong className="text-slate-200">audit and backtest</strong> all generated code in a safe environment before use.
                </label>
            </div>
        </div>

        {error && (
            <div className="mb-6 flex items-center gap-2 text-red-400 text-xs justify-center animate-in fade-in slide-in-from-top-1 bg-red-950/30 p-2 rounded border border-red-900/50">
                <AlertCircle size={14} />
                {error}
            </div>
        )}

        <div className="grid grid-cols-3 gap-4 text-center text-[10px] text-slate-500 border-t border-slate-800 pt-6">
            <div className="flex flex-col items-center gap-1">
                <Globe size={16} className="text-blue-500" />
                <span>Cloud SSR</span>
            </div>
            <div className="flex flex-col items-center gap-1">
                <Shield size={16} className="text-green-500" />
                <span>Secure Auth</span>
            </div>
            <div className="flex flex-col items-center gap-1">
                <Zap size={16} className="text-purple-500" />
                <span>Real-time</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;