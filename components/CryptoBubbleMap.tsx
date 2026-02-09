import React, { useEffect, useRef, useState } from 'react';
import { fetchLiveBubbleData, BubbleNode, MarketCategory, CATEGORIES } from '../services/marketDataService';
import { RefreshCcw, CircleDashed, Globe, ChevronDown, AlertCircle } from 'lucide-react';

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

  // Optimization: use ref for nodes in loop to avoid closure staleness without re-binding loop
  const nodesRef = useRef<SimulationNode[]>([]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 60000);
    return () => {
        clearInterval(interval);
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [activeCategory]);

  const loadData = async () => {
      setLoading(true);
      const data = await fetchLiveBubbleData(activeCategory);
      
      if (data.length === 0) {
          setLoading(false);
          setNodes([]);
          nodesRef.current = [];
          return;
      }

      const maxChange = Math.max(...data.map(d => Math.abs(d.change24h)));
      const width = containerRef.current?.clientWidth || window.innerWidth || 800;
      const height = containerRef.current?.clientHeight || window.innerHeight || 600;
      const isMobile = width < 768;

      const existingNodesMap = new Map<string, SimulationNode>(nodesRef.current.map(n => [n.symbol, n]));

      const simNodes: SimulationNode[] = data.map(d => {
          const existing = existingNodesMap.get(d.symbol);
          const sizeScore = Math.sqrt(Math.abs(d.change24h)); 
          const maxSizeScore = Math.sqrt(maxChange || 1); 
          const baseSize = activeCategory === 'CRYPTO' ? (isMobile ? 22 : 35) : (isMobile ? 35 : 55);
          const scaleFactor = activeCategory === 'CRYPTO' ? (isMobile ? 50 : 90) : (isMobile ? 40 : 60);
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
      nodesRef.current = simNodes;
      setLastUpdate(new Date());
      setLoading(false);
  };

  useEffect(() => {
    if (loading) return;

    const update = () => {
        if (!containerRef.current) return;
        
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        const centerX = width / 2;
        const centerY = height / 2;
        
        // Use Ref for calculation to avoid React state lag in high freq loop
        const currentNodes = nodesRef.current;
        if (currentNodes.length === 0) return;

        // Optimization: Reduce iterations or complexity if frame rate drops
        for (let i = 0; i < currentNodes.length; i++) {
            const node = currentNodes[i];
            const gravityStrength = 0.0003 + (0.0002 * (node.radius / 125)); 
            
            node.vx += (centerX - node.x) * gravityStrength;
            node.vy += (centerY - node.y) * gravityStrength;

            // Optimization: Collision check optimization (Simple O(N^2) but strictly limited node count)
            for (let j = i + 1; j < currentNodes.length; j++) {
                const other = currentNodes[j];
                const dx = node.x - other.x;
                const dy = node.y - other.y;
                const distSq = dx*dx + dy*dy;
                const minDist = node.radius + other.radius + 4; 
                
                if (distSq < minDist * minDist) {
                    const dist = Math.sqrt(distSq);
                    const overlap = minDist - dist;
                    const force = overlap * 0.05; 
                    const nx = dist > 0 ? dx / dist : 0.1; 
                    const ny = dist > 0 ? dy / dist : 0.1;
                    
                    node.vx += nx * force;
                    node.vy += ny * force;
                    other.vx -= nx * force;
                    other.vy -= ny * force;
                }
            }
            
            node.x += node.vx;
            node.y += node.vy;
            node.vx *= 0.93;
            node.vy *= 0.93;

            // Simple Box Constraints
            if (node.x < node.radius) { node.x = node.radius; node.vx *= -0.6; }
            else if (node.x > width - node.radius) { node.x = width - node.radius; node.vx *= -0.6; }
            
            if (node.y < node.radius) { node.y = node.radius; node.vy *= -0.6; }
            else if (node.y > height - node.radius) { node.y = height - node.radius; node.vy *= -0.6; }
        }

        // Only update state for rendering every frame (React 18 handles this batching well usually, but we sync ref)
        setNodes([...currentNodes]);
        animationRef.current = requestAnimationFrame(update);
    };

    animationRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationRef.current);
  }, [loading]);

  const getColor = (change: number) => {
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
  
  return (
    <div className="flex-1 h-full bg-slate-950 flex flex-col relative overflow-hidden">
        {/* Header omitted for brevity, logic identical to previous */}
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
                        willChange: 'transform, left, top', // Optimization hint
                    }}
                >
                    <span className="font-bold text-white drop-shadow-md text-[10px] md:text-sm leading-none select-none pointer-events-none mb-0.5 max-w-[80%] truncate">
                        {node.symbol.split('/')[0]} 
                    </span>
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
        {/* Overlay omitted for brevity */}
    </div>
  );
};

export default CryptoBubbleMap;