import React, { useEffect, useRef, useState } from 'react';
import { getCryptoBubbleData, BubbleNode } from '../services/marketDataService';
import { RefreshCcw, Maximize2, Minimize2, ZoomIn, ZoomOut, CircleDashed } from 'lucide-react';

interface SimulationNode extends BubbleNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

const CryptoBubbleMap: React.FC = () => {
  const [nodes, setNodes] = useState<SimulationNode[]>([]);
  const [selectedNode, setSelectedNode] = useState<SimulationNode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const [loading, setLoading] = useState(true);

  // Initialize Data
  useEffect(() => {
    loadData();
    return () => {
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const loadData = () => {
      setLoading(true);
      const data = getCryptoBubbleData();
      
      // Calculate Radius based on MarketCap (Sqrt scale)
      // Base scaling to fit screen
      const maxCap = Math.max(...data.map(d => d.marketCap));
      
      const simNodes: SimulationNode[] = data.map(d => ({
          ...d,
          x: Math.random() * 800,
          y: Math.random() * 600,
          vx: 0,
          vy: 0,
          // Min size 40, Max size 120 based on market cap
          radius: 35 + (Math.sqrt(d.marketCap) / Math.sqrt(maxCap)) * 85
      }));
      
      setNodes(simNodes);
      setLoading(false);
  };

  // Physics Loop
  useEffect(() => {
    if (loading || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    const centerX = width / 2;
    const centerY = height / 2;

    const update = () => {
        setNodes(prevNodes => {
            const newNodes = prevNodes.map(n => ({ ...n })); // Shallow copy for mutability in loop

            // 1. Apply Forces
            for (let i = 0; i < newNodes.length; i++) {
                const node = newNodes[i];

                // Gravity to Center (Weak)
                const dx = centerX - node.x;
                const dy = centerY - node.y;
                node.vx += dx * 0.0005; // Very weak pull
                node.vy += dy * 0.0005;

                // Collision Repulsion (Strong)
                for (let j = 0; j < newNodes.length; j++) {
                    if (i === j) continue;
                    const other = newNodes[j];
                    
                    const dx = node.x - other.x;
                    const dy = node.y - other.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const minDist = node.radius + other.radius + 5; // 5px padding

                    if (dist < minDist) {
                        const overlap = minDist - dist;
                        const force = overlap * 0.05; // Spring constant
                        // Prevent division by zero
                        const nx = dist > 0 ? dx / dist : 1; 
                        const ny = dist > 0 ? dy / dist : 0;
                        
                        node.vx += nx * force;
                        node.vy += ny * force;
                        
                        // Apply opposite force to other (though we iterate all, so standard Euler usually applies once per pair, 
                        // but simple iterative is fine for stability here)
                    }
                }

                // Mouse Repulsion / Attraction could go here
                
                // 2. Update Position
                node.x += node.vx;
                node.y += node.vy;

                // 3. Friction / Damping
                node.vx *= 0.94;
                node.vy *= 0.94;

                // 4. Wall Boundaries (Soft bounce)
                if (node.x < node.radius) { node.x = node.radius; node.vx *= -0.5; }
                if (node.x > width - node.radius) { node.x = width - node.radius; node.vx *= -0.5; }
                if (node.y < node.radius) { node.y = node.radius; node.vy *= -0.5; }
                if (node.y > height - node.radius) { node.y = height - node.radius; node.vy *= -0.5; }
            }
            return newNodes;
        });

        animationRef.current = requestAnimationFrame(update);
    };

    animationRef.current = requestAnimationFrame(update);

    return () => {
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [loading]);

  const getColor = (change: number) => {
      // Strong Green > 10%
      if (change > 15) return 'bg-green-500 shadow-[0_0_30px_rgba(34,197,94,0.6)]';
      if (change > 5) return 'bg-green-600 shadow-[0_0_20px_rgba(22,163,74,0.4)]';
      if (change > 0) return 'bg-green-700/80 border-green-600';
      if (change > -5) return 'bg-red-700/80 border-red-600';
      if (change > -15) return 'bg-red-600 shadow-[0_0_20px_rgba(220,38,38,0.4)]';
      return 'bg-red-600 shadow-[0_0_30px_rgba(220,38,38,0.6)]';
  };

  const formatPrice = (price: number) => {
      if (price < 1) return `$${price.toFixed(4)}`;
      if (price < 10) return `$${price.toFixed(2)}`;
      return `$${price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };

  return (
    <div className="flex-1 h-full bg-slate-950 flex flex-col relative overflow-hidden">
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-6 z-20 pointer-events-none flex justify-between items-start">
            <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2 drop-shadow-md">
                    <CircleDashed className="text-blue-500 animate-spin-slow" /> Crypto Bubble Map
                </h1>
                <p className="text-slate-400 text-sm mt-1 drop-shadow">Live market visualization. Size = Market Cap, Color = 24h Change.</p>
            </div>
            <div className="pointer-events-auto flex gap-2">
                 <button 
                    onClick={loadData}
                    className="p-2 bg-slate-800/80 backdrop-blur border border-slate-700 rounded-lg text-white hover:bg-slate-700 transition-colors"
                >
                    <RefreshCcw size={18} />
                 </button>
            </div>
        </div>

        {/* Canvas Container */}
        <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 to-slate-950">
            {nodes.map(node => (
                <div
                    key={node.id}
                    onClick={() => setSelectedNode(node)}
                    className={`absolute rounded-full flex flex-col items-center justify-center text-center cursor-pointer transition-transform hover:scale-110 border ${getColor(node.change24h)}`}
                    style={{
                        width: node.radius * 2,
                        height: node.radius * 2,
                        left: node.x - node.radius,
                        top: node.y - node.radius,
                        // Hardware acceleration
                        transform: 'translate3d(0,0,0)', 
                        // Subtle inner shadow for 3D effect
                        boxShadow: 'inset 0 0 20px rgba(0,0,0,0.3)' 
                    }}
                >
                    <span className="font-bold text-white drop-shadow-md text-sm md:text-base leading-tight">
                        {node.symbol}
                    </span>
                    <span className="text-xs text-white/90 font-mono drop-shadow-md">
                        {node.change24h > 0 ? '+' : ''}{node.change24h}%
                    </span>
                    {/* Detail only visible on large bubbles */}
                    {node.radius > 50 && (
                        <span className="text-[10px] text-white/70 mt-1 opacity-75">
                             {formatPrice(node.price)}
                        </span>
                    )}
                </div>
            ))}
        </div>

        {/* Selected Node Overlay */}
        {selectedNode && (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 animate-in slide-in-from-bottom-4 fade-in duration-300">
                <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-700 rounded-2xl p-6 shadow-2xl min-w-[300px] flex items-center gap-6">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold text-white shadow-lg ${selectedNode.change24h >= 0 ? 'bg-green-500' : 'bg-red-500'}`}>
                        {selectedNode.symbol[0]}
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-white">{selectedNode.name} <span className="text-slate-500 text-sm font-normal">({selectedNode.symbol})</span></h3>
                        <div className="flex items-center gap-4 mt-2">
                             <div>
                                 <p className="text-[10px] text-slate-400 uppercase font-bold">Price</p>
                                 <p className="text-lg font-mono text-white">{formatPrice(selectedNode.price)}</p>
                             </div>
                             <div className="w-px h-8 bg-slate-700"></div>
                             <div>
                                 <p className="text-[10px] text-slate-400 uppercase font-bold">24h Change</p>
                                 <p className={`text-lg font-mono font-bold ${selectedNode.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                     {selectedNode.change24h > 0 ? '+' : ''}{selectedNode.change24h}%
                                 </p>
                             </div>
                             <div className="w-px h-8 bg-slate-700"></div>
                             <div>
                                 <p className="text-[10px] text-slate-400 uppercase font-bold">Market Cap</p>
                                 <p className="text-lg font-mono text-slate-300">${selectedNode.marketCap}B</p>
                             </div>
                        </div>
                    </div>
                    <button 
                        onClick={() => setSelectedNode(null)}
                        className="absolute top-2 right-2 p-1 text-slate-500 hover:text-white"
                    >
                        <Minimize2 size={16} />
                    </button>
                </div>
            </div>
        )}
    </div>
  );
};

export default CryptoBubbleMap;