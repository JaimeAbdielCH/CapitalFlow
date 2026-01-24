import React, { useEffect, useRef, useState } from 'react';
import { fetchLiveBubbleData, BubbleNode, MarketCategory, CATEGORIES } from '../services/marketDataService';
import { RefreshCcw, Maximize2, Minimize2, ZoomIn, ZoomOut, CircleDashed, Globe, ChevronDown, AlertCircle } from 'lucide-react';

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
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [activeCategory, setActiveCategory] = useState<MarketCategory>('CRYPTO');

  // Initialize Data
  useEffect(() => {
    loadData();
    // Refresh every 60 seconds
    const interval = setInterval(loadData, 60000);
    return () => {
        clearInterval(interval);
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [activeCategory]); // Reload when category changes

  const loadData = async () => {
      setLoading(true);
      const data = await fetchLiveBubbleData(activeCategory);
      
      if (data.length === 0) {
          setLoading(false);
          setNodes([]);
          return;
      }

      // Calculate Scaling based on Absolute Change (Volatility)
      const maxChange = Math.max(...data.map(d => Math.abs(d.change24h)));
      
      // Default dimensions to prevent NaN if container isn't ready
      const width = containerRef.current?.clientWidth || window.innerWidth || 800;
      const height = containerRef.current?.clientHeight || window.innerHeight || 600;
      
      const isMobile = width < 768;

      // Preserve existing positions if nodes exist to prevent jarring resets on refresh
      const existingNodesMap = new Map<string, SimulationNode>(nodes.map(n => [n.symbol, n]));

      const simNodes: SimulationNode[] = data.map(d => {
          const existing = existingNodesMap.get(d.symbol);
          
          const absChange = Math.abs(d.change24h);
          
          // Scaling Logic:
          const sizeScore = Math.sqrt(absChange); 
          const maxSizeScore = Math.sqrt(maxChange || 1); 
          
          // Adjust base size depending on category count and screen size to fill screen nicely
          const baseSize = activeCategory === 'CRYPTO' 
            ? (isMobile ? 22 : 35) 
            : (isMobile ? 35 : 55);
            
          const scaleFactor = activeCategory === 'CRYPTO' 
            ? (isMobile ? 50 : 90) 
            : (isMobile ? 40 : 60);

          const radius = baseSize + (sizeScore / maxSizeScore) * scaleFactor;

          return {
            ...d,
            x: existing ? existing.x : width / 2 + (Math.random() - 0.5) * 200,
            y: existing ? existing.y : height / 2 + (Math.random() - 0.5) * 200,
            vx: existing ? existing.vx : 0,
            vy: existing ? existing.vy : 0,
            radius: radius
          };
      });
      
      setNodes(simNodes);
      setLastUpdate(new Date());
      setLoading(false);
  };

  // Physics Loop
  useEffect(() => {
    // We only skip if there are absolutely no nodes to render
    if (loading || nodes.length === 0) return;

    const update = () => {
        if (!containerRef.current) return;
        
        const width = containerRef.current.clientWidth || window.innerWidth;
        const height = containerRef.current.clientHeight || window.innerHeight;
        const centerX = width / 2;
        const centerY = height / 2;

        setNodes(prevNodes => {
            const newNodes = prevNodes.map(n => ({ ...n })); // Shallow copy

            // 1. Apply Forces
            for (let i = 0; i < newNodes.length; i++) {
                const node = newNodes[i];

                // Gravity to Center
                // Heavier/Larger bubbles (High Volatility) fall to center faster
                const gravityStrength = 0.0003 + (0.0002 * (node.radius / 125)); 
                
                const dx = centerX - node.x;
                const dy = centerY - node.y;
                node.vx += dx * gravityStrength;
                node.vy += dy * gravityStrength;

                // Collision Repulsion
                for (let j = 0; j < newNodes.length; j++) {
                    if (i === j) continue;
                    const other = newNodes[j];
                    
                    const dx = node.x - other.x;
                    const dy = node.y - other.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const minDist = node.radius + other.radius + 4; // 4px padding

                    if (dist < minDist) {
                        const overlap = minDist - dist;
                        const force = overlap * 0.05; // Spring constant
                        const nx = dist > 0 ? dx / dist : (Math.random() - 0.5); 
                        const ny = dist > 0 ? dy / dist : (Math.random() - 0.5);
                        
                        node.vx += nx * force;
                        node.vy += ny * force;
                    }
                }
                
                // 2. Update Position
                node.x += node.vx;
                node.y += node.vy;

                // 3. Friction
                node.vx *= 0.93;
                node.vy *= 0.93;

                // 4. Wall Boundaries
                if (node.x < node.radius) { node.x = node.radius; node.vx *= -0.6; }
                if (node.x > width - node.radius) { node.x = width - node.radius; node.vx *= -0.6; }
                if (node.y < node.radius) { node.y = node.radius; node.vy *= -0.6; }
                if (node.y > height - node.radius) { node.y = height - node.radius; node.vy *= -0.6; }
            }
            return newNodes;
        });

        animationRef.current = requestAnimationFrame(update);
    };

    animationRef.current = requestAnimationFrame(update);

    return () => {
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [loading, nodes.length]); // Dependencies: Restart loop if data refreshes

  const getColor = (change: number) => {
      // Color grading based on performance
      if (change > 20) return 'bg-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.6)] border-emerald-400';
      if (change > 10) return 'bg-green-500 shadow-[0_0_20px_rgba(34,197,94,0.4)] border-green-400';
      if (change > 0) return 'bg-green-700/90 border-green-600';
      if (change > -5) return 'bg-red-700/90 border-red-600';
      if (change > -15) return 'bg-red-600 shadow-[0_0_20px_rgba(220,38,38,0.4)] border-red-500';
      return 'bg-red-700 shadow-[0_0_30px_rgba(185,28,28,0.6)] border-red-500';
  };

  const formatPrice = (price: number) => {
      if (price < 1) return `$${price.toFixed(4)}`;
      if (price < 10) return `$${price.toFixed(2)}`;
      return `$${price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };
  
  const formatMarketCap = (cap: number) => {
      if (cap >= 1e9) return `$${(cap / 1e9).toFixed(1)}B`;
      if (cap >= 1e6) return `$${(cap / 1e6).toFixed(1)}M`;
      return `$${cap.toLocaleString()}`;
  };

  return (
    <div className="flex-1 h-full bg-slate-950 flex flex-col relative overflow-hidden">
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-4 md:p-6 z-20 pointer-events-none flex flex-row justify-between items-start gap-2 md:gap-4">
            <div className="flex flex-col">
                <h1 className="text-lg md:text-2xl font-bold text-white flex items-center gap-2 drop-shadow-md">
                    <CircleDashed className={`text-blue-500 ${loading ? 'animate-spin' : ''}`} size={20} /> 
                    <span className="hidden xs:inline">Bubble Map</span>
                    <span className="xs:hidden">Map</span>
                </h1>
                <div className="flex items-center gap-2 mt-1">
                    <p className="text-slate-400 text-xs md:text-sm drop-shadow flex items-center gap-1">
                        <Globe size={10} className="md:w-3 md:h-3" /> <span className="hidden sm:inline">Size = </span>Vol<span className="hidden sm:inline">atility</span> (24h)
                    </p>
                    {lastUpdate && (
                        <span className="text-[10px] md:text-xs text-slate-500 border-l border-slate-600 pl-2 hidden sm:inline">
                            Updated: {lastUpdate.toLocaleTimeString()}
                        </span>
                    )}
                </div>
            </div>
            <div className="pointer-events-auto flex items-center gap-2 md:gap-3">
                 {/* Category Selector */}
                 <div className="relative">
                    <select
                        value={activeCategory}
                        onChange={(e) => setActiveCategory(e.target.value as MarketCategory)}
                        className="bg-slate-800/80 backdrop-blur border border-slate-700 text-white text-xs md:text-sm rounded-lg pl-2 pr-6 py-1.5 md:pl-3 md:pr-8 md:py-2 appearance-none focus:outline-none focus:border-blue-500 cursor-pointer shadow-lg max-w-[100px] md:max-w-none"
                    >
                        {CATEGORIES.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                    <ChevronDown size={12} className="absolute right-1.5 top-2.5 md:right-2.5 md:top-3 text-slate-400 pointer-events-none"/>
                 </div>

                 <button 
                    onClick={() => loadData()}
                    disabled={loading}
                    className="p-1.5 md:p-2 bg-slate-800/80 backdrop-blur border border-slate-700 rounded-lg text-white hover:bg-slate-700 transition-colors disabled:opacity-50 shadow-lg"
                >
                    <RefreshCcw size={14} className={`md:w-[18px] md:h-[18px] ${loading ? "animate-spin" : ""}`} />
                </button>
            </div>
        </div>

        {/* Canvas Container */}
        <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 to-slate-950">
            {nodes.length === 0 && !loading && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                    <AlertCircle size={48} className="mb-4 opacity-50"/>
                    <p>No market data available.</p>
                 </div>
            )}
            
            {nodes.map(node => (
                <div
                    key={node.id}
                    onClick={() => setSelectedNode(node)}
                    className={`absolute rounded-full flex flex-col items-center justify-center text-center cursor-pointer transition-transform hover:scale-110 border-2 ${getColor(node.change24h)}`}
                    style={{
                        width: node.radius * 2,
                        height: node.radius * 2,
                        left: node.x - node.radius,
                        top: node.y - node.radius,
                        transform: 'translate3d(0,0,0)', 
                        boxShadow: 'inset 0 0 20px rgba(0,0,0,0.2)',
                    }}
                >
                    <span className="font-bold text-white drop-shadow-md text-[10px] md:text-sm leading-none select-none pointer-events-none mb-0.5 max-w-[80%] truncate">
                        {node.symbol.split('/')[0]} 
                    </span>
                     {/* Added Price Display inside Bubble - Hide on very small bubbles if radius < 30 on mobile */}
                     {(node.radius > 25) && (
                        <span className="text-[9px] md:text-[10px] text-white/90 font-mono drop-shadow-md leading-none select-none pointer-events-none mb-0.5">
                            {formatPrice(node.price)}
                        </span>
                     )}
                    <span className="text-[9px] md:text-[10px] text-white/95 font-bold font-mono drop-shadow-md leading-none select-none pointer-events-none">
                        {node.change24h > 0 ? '+' : ''}{node.change24h.toFixed(1)}%
                    </span>
                </div>
            ))}
        </div>

        {/* Selected Node Overlay */}
        {selectedNode && (
            <div className="absolute bottom-4 left-0 right-0 md:bottom-8 md:left-1/2 md:right-auto md:-translate-x-1/2 z-30 px-4 flex justify-center animate-in slide-in-from-bottom-4 fade-in duration-300 pointer-events-none">
                <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-xl border border-slate-700 rounded-2xl p-4 md:p-6 shadow-2xl w-full max-w-sm md:min-w-[320px] relative">
                    <div className="flex items-start gap-4 mb-4">
                        <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center text-lg md:text-xl font-bold text-white shadow-lg ${selectedNode.change24h >= 0 ? 'bg-gradient-to-br from-green-500 to-emerald-700' : 'bg-gradient-to-br from-red-500 to-red-700'}`}>
                            {selectedNode.symbol[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-base md:text-lg font-bold text-white leading-tight truncate">{selectedNode.name}</h3>
                            <div className="flex items-center gap-2 text-xs md:text-sm">
                                <span className="font-mono text-slate-300">{selectedNode.symbol}</span>
                                <span className="text-slate-600">•</span>
                                <span className="text-slate-400">Rank #{selectedNode.rank}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 bg-slate-950/50 rounded-lg p-2 md:p-3 border border-slate-800">
                         <div className="text-center">
                             <p className="text-[9px] md:text-[10px] text-slate-500 uppercase font-bold mb-1">Price</p>
                             <p className="text-xs md:text-sm font-mono text-white">{formatPrice(selectedNode.price)}</p>
                         </div>
                         <div className="text-center border-l border-slate-800">
                             <p className="text-[9px] md:text-[10px] text-slate-500 uppercase font-bold mb-1">24h Change</p>
                             <p className={`text-xs md:text-sm font-mono font-bold ${selectedNode.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                 {selectedNode.change24h > 0 ? '+' : ''}{selectedNode.change24h.toFixed(2)}%
                             </p>
                         </div>
                         <div className="text-center border-l border-slate-800">
                             <p className="text-[9px] md:text-[10px] text-slate-500 uppercase font-bold mb-1">24h Vol</p>
                             <p className="text-xs md:text-sm font-mono text-slate-300">{formatMarketCap(selectedNode.marketCap)}</p>
                         </div>
                    </div>
                    
                    <button 
                        onClick={() => setSelectedNode(null)}
                        className="absolute -top-3 -right-3 p-1.5 bg-slate-800 rounded-full text-slate-400 hover:text-white border border-slate-700 shadow-md"
                    >
                        <Minimize2 size={14} />
                    </button>
                </div>
            </div>
        )}
    </div>
  );
};

export default CryptoBubbleMap;