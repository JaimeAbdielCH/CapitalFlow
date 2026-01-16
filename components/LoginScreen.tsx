import React, { useState } from 'react';
import { Loader2, Globe, Shield, Zap } from 'lucide-react';
import { UserProfile } from '../types';
import { loginWithSocial } from '../services/authService';

interface LoginScreenProps {
  onLogin: (user: UserProfile) => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [loading, setLoading] = useState<'GOOGLE' | 'FACEBOOK' | 'TWITTER' | null>(null);

  const handleLogin = async (provider: 'GOOGLE' | 'FACEBOOK' | 'TWITTER') => {
    setLoading(provider);
    try {
      const user = await loginWithSocial(provider);
      onLogin(user);
    } catch (error) {
      console.error(error);
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
         <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-3xl"></div>
         <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-purple-600/20 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 z-10 relative">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-blue-900/50">
            <span className="text-3xl font-bold text-white">C</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Welcome to Capital Flow</h1>
          <p className="text-slate-400 text-sm">The professional grade visual strategy builder for algorithmic trading.</p>
        </div>

        <div className="space-y-4 mb-8">
          <button 
            onClick={() => handleLogin('GOOGLE')}
            disabled={loading !== null}
            className="w-full bg-slate-800 hover:bg-slate-700 text-white font-medium py-3 rounded-lg border border-slate-700 transition-all flex items-center justify-center gap-3 relative overflow-hidden group"
          >
             {loading === 'GOOGLE' ? (
                 <Loader2 className="animate-spin" size={20} />
             ) : (
                 <>
                    {/* Simple Google G Icon Representation */}
                    <div className="w-5 h-5 rounded-full bg-white flex items-center justify-center">
                        <span className="text-slate-900 font-bold text-xs">G</span>
                    </div>
                    Continue with Google
                 </>
             )}
          </button>

          <button 
            onClick={() => handleLogin('FACEBOOK')}
            disabled={loading !== null}
            className="w-full bg-[#1877F2] hover:bg-[#166fe5] text-white font-medium py-3 rounded-lg transition-all flex items-center justify-center gap-3"
          >
             {loading === 'FACEBOOK' ? (
                 <Loader2 className="animate-spin text-white" size={20} />
             ) : (
                 <>
                    <span className="font-bold text-lg">f</span>
                    Continue with Facebook
                 </>
             )}
          </button>

          <button 
            onClick={() => handleLogin('TWITTER')}
            disabled={loading !== null}
            className="w-full bg-black hover:bg-slate-900 text-white font-medium py-3 rounded-lg border border-slate-800 transition-all flex items-center justify-center gap-3"
          >
             {loading === 'TWITTER' ? (
                 <Loader2 className="animate-spin" size={20} />
             ) : (
                 <>
                    <span className="font-bold text-lg">𝕏</span>
                    Continue with X
                 </>
             )}
          </button>
        </div>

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
      
      <p className="mt-8 text-xs text-slate-600">
          By continuing, you agree to our Terms of Service and Privacy Policy.
      </p>
    </div>
  );
};

export default LoginScreen;