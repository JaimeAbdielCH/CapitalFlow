import React from 'react';
import { Copy, Check, Download } from 'lucide-react';

interface CodeViewerProps {
  code: string;
  explanation: string;
}

const CodeViewer: React.FC<CodeViewerProps> = ({ code, explanation }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 text-slate-300 h-full overflow-hidden">
      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          
          <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
                </div>
                <span className="ml-2 text-sm font-mono text-slate-400">strategy.py</span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleCopy}
                  className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition-colors"
                  title="Copy Code"
                >
                  {copied ? <Check size={16} className="text-green-500"/> : <Copy size={16}/>}
                </button>
                <button 
                  className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition-colors"
                  title="Download File"
                >
                  <Download size={16}/>
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <pre className="p-4 text-sm font-mono leading-relaxed text-blue-100 bg-[#0d1117]">
                <code>{code}</code>
              </pre>
            </div>
          </div>

          <div className="bg-slate-900/50 rounded-xl border border-slate-800 p-6">
             <h3 className="text-lg font-bold text-white mb-4">Strategy Analysis</h3>
             <div className="prose prose-invert prose-sm max-w-none text-slate-300">
               <p className="whitespace-pre-wrap">{explanation}</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodeViewer;