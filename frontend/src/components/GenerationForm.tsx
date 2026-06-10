import { useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api/client';
import { useWallet } from '../store/wallet';

export function GenerationForm() {
  const { address } = useWallet();
  const [form, setForm] = useState({ kwh: '', source: 'solar' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return toast.error('Connect wallet first');
    setLoading(true);
    try {
      await api.recordGeneration(address, Number(form.kwh), form.source);
      toast.success(`Recorded ${form.kwh} kWh from ${form.source}`);
      setForm(f => ({ ...f, kwh: '' }));
    } catch (e: any) { toast.error(e.message); }
    setLoading(false);
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <h3 className="font-semibold mb-4">Record Energy Generation</h3>
      <form onSubmit={handleSubmit} className="flex flex-wrap gap-3">
        <input
          type="number" min="1" placeholder="kWh generated"
          value={form.kwh} onChange={e => setForm(f => ({ ...f, kwh: e.target.value }))}
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm w-40 focus:outline-none focus:border-green-500"
          required
        />
        <select
          value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
        >
          {['solar', 'wind', 'hydro'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button type="submit" disabled={loading}
          className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          {loading ? 'Recording…' : 'Record Generation'}
        </button>
      </form>
    </div>
  );
}
