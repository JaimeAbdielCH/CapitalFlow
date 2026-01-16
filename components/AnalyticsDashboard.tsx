import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Activity, Calendar, ArrowUpRight, ArrowDownRight, Target, Loader2 } from 'lucide-react';
import { getFreqtradeAnalytics } from '../services/freqtradeService';
import { AnalyticsData } from '../types';

const AnalyticsDashboard: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const analytics = await getFreqtradeAnalytics();
      setData(analytics);
      setLoading(false);
    };
    fetchData();
  }, []);

  const StatCard = ({ title, value, subtext, icon: Icon, color }: any) => (
    <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex items-start justify-between hover:border-slate-700 transition-colors">
      <div>
        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-white mb-1">{value}</h3>
        <p className={`text-xs flex items-center gap-1 ${subtext.includes('+') ? 'text-green-500' : 'text-red-500'}`}>
           {subtext.includes('+') ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}
           {subtext}
        </p>
      </div>
      <div className={`p-3 rounded-lg bg-opacity-10 ${color}`}>
        <Icon size={20} className={color.replace('bg-', 'text-').replace('/10', '')} />
      </div>
    </div>
  );

  if (loading || !data) {
    return (
      <div className="flex-1 h-full bg-slate-950 flex items-center justify-center">
        <Loader2 size={48} className="text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 h-full bg-slate-950 overflow-y-auto p-4 md:p-8 space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Performance Analytics</h1>
          <p className="text-slate-400 text-sm">Real-time tracking of active Freqtrade strategies.</p>
        </div>
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            <button className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded text-xs text-white hover:bg-slate-800 transition-colors">1D</button>
            <button className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded text-xs text-white hover:bg-slate-800 transition-colors">1W</button>
            <button className="px-3 py-1.5 bg-blue-600 border border-blue-500 rounded text-xs text-white font-medium">1M</button>
            <button className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded text-xs text-white hover:bg-slate-800 transition-colors">YTD</button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Net Profit" 
          value={`$${data.metrics.totalProfit.toLocaleString()}`} 
          subtext="+42.5% vs last month" 
          icon={DollarSign} 
          color="bg-green-500/10 text-green-500" 
        />
        <StatCard 
          title="Win Rate" 
          value={`${data.metrics.winRate}%`} 
          subtext="+5.2% improvement" 
          icon={Target} 
          color="bg-blue-500/10 text-blue-500" 
        />
        <StatCard 
          title="Profit Factor" 
          value={data.metrics.profitFactor} 
          subtext="Healthy Risk/Reward" 
          icon={Activity} 
          color="bg-purple-500/10 text-purple-500" 
        />
        <StatCard 
          title="Max Drawdown" 
          value={`${data.metrics.maxDrawdown}%`} 
          subtext="Within safety limits" 
          icon={TrendingDown} 
          color="bg-orange-500/10 text-orange-500" 
        />
      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Equity Curve */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 md:p-6 shadow-xl">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-6 flex items-center gap-2">
            <TrendingUp size={16} /> Equity Curve
          </h3>
          <div className="h-[250px] md:h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.equity}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#64748b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#fff' }}
                  itemStyle={{ color: '#60a5fa' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Performance */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 md:p-6 shadow-xl">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-6 flex items-center gap-2">
            <Calendar size={16} /> Monthly Returns
          </h3>
          <div className="h-[250px] md:h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                   cursor={{fill: '#1e293b'}}
                   contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#fff' }}
                />
                <Bar dataKey="profit" radius={[4, 4, 0, 0]}>
                  {data.monthly.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.positive ? '#22c55e' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Trades Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 md:p-6 border-b border-slate-800 flex justify-between items-center">
             <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Activity size={16} /> Recent Trades
             </h3>
             <button className="text-xs text-blue-500 hover:text-blue-400 font-medium transition-colors">View All ({data.metrics.totalTrades})</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-400 min-w-[800px]">
            <thead className="bg-slate-950 text-slate-500 uppercase text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Pair</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Entry</th>
                <th className="px-6 py-4">Exit</th>
                <th className="px-6 py-4">PnL %</th>
                <th className="px-6 py-4">Abs Profit</th>
                <th className="px-6 py-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {data.trades.map((trade) => (
                <tr key={trade.id} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4 font-mono">{trade.date}</td>
                  <td className="px-6 py-4 font-bold text-white">{trade.pair}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                      trade.type === 'LONG' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                    }`}>
                      {trade.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono">${trade.entry.toLocaleString()}</td>
                  <td className="px-6 py-4 font-mono">{trade.exit > 0 ? `$${trade.exit.toLocaleString()}` : '-'}</td>
                  <td className={`px-6 py-4 font-bold font-mono ${
                    trade.profitPct.includes('+') ? 'text-green-500' : 'text-red-500'
                  }`}>
                    {trade.profitPct}
                  </td>
                  <td className={`px-6 py-4 font-mono ${trade.profitAbs >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {trade.profitAbs >= 0 ? '+' : ''}{trade.profitAbs.toFixed(2)} USDT
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                       trade.status === 'OPEN' 
                       ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' 
                       : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}>
                        {trade.status === 'OPEN' && <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span></span>}
                        {trade.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;