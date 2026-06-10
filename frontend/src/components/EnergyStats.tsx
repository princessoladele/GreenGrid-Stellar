import { useEffect, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { api, Stats } from '../api/client';

export function EnergyStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error);
    const t = setInterval(() => api.getStats().then(setStats).catch(console.error), 15_000);
    return () => clearInterval(t);
  }, []);

  if (!stats) return <div className="text-gray-400 text-sm">Loading stats…</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Generated', value: `${stats.totalGenerated.toLocaleString()} kWh` },
          { label: 'Total Traded', value: `${stats.totalTraded.toLocaleString()} kWh` },
          { label: 'Active Prosumers', value: stats.activeProsumers },
          { label: 'Avg Price', value: `${stats.avgPrice} XLM/kWh` },
        ].map((s) => (
          <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className="text-2xl font-bold text-green-400">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <h3 className="text-sm font-medium text-gray-400 mb-4">Energy Generation (kWh)</h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={stats.chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151' }} />
            <Legend />
            <Area type="monotone" dataKey="solar" stroke="#f59e0b" fill="#f59e0b22" strokeWidth={2} />
            <Area type="monotone" dataKey="wind" stroke="#3b82f6" fill="#3b82f622" strokeWidth={2} />
            <Area type="monotone" dataKey="hydro" stroke="#22c55e" fill="#22c55e22" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
