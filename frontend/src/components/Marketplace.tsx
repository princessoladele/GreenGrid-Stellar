import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api, Listing } from '../api/client';
import { useWallet } from '../store/wallet';

const SOURCES = ['solar', 'wind', 'hydro'];

export function Marketplace() {
  const { address } = useWallet();
  const [listings, setListings] = useState<Listing[]>([]);
  const [form, setForm] = useState({ kwh: '', pricePerKwh: '', source: 'solar' });
  const [buying, setBuying] = useState<number | null>(null);

  const load = () => api.getListings().then(setListings).catch(console.error);
  useEffect(() => { load(); }, []);

  const handleList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return toast.error('Connect wallet first');
    try {
      await api.createListing({
        seller: address,
        kwh: Number(form.kwh),
        pricePerKwh: Number(form.pricePerKwh),
        source: form.source,
      });
      toast.success('Energy listed!');
      setForm({ kwh: '', pricePerKwh: '', source: 'solar' });
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleBuy = async (listing: Listing) => {
    if (!address) return toast.error('Connect wallet first');
    setBuying(listing.id);
    try {
      await api.buyListing(listing.id, listing.kwh, address);
      toast.success(`Bought ${listing.kwh} kWh!`);
      load();
    } catch (e: any) { toast.error(e.message); }
    setBuying(null);
  };

  const sourceIcon: Record<string, string> = { solar: '☀️', wind: '💨', hydro: '💧' };

  return (
    <div className="space-y-6">
      {/* Sell Form */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="font-semibold mb-4">List Energy for Sale</h3>
        <form onSubmit={handleList} className="flex flex-wrap gap-3">
          <input
            type="number" min="1" placeholder="kWh"
            value={form.kwh} onChange={e => setForm(f => ({ ...f, kwh: e.target.value }))}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm w-28 focus:outline-none focus:border-green-500"
            required
          />
          <input
            type="number" min="0.001" step="0.001" placeholder="XLM / kWh"
            value={form.pricePerKwh} onChange={e => setForm(f => ({ ...f, pricePerKwh: e.target.value }))}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm w-32 focus:outline-none focus:border-green-500"
            required
          />
          <select
            value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
          >
            {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="submit"
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            List Energy
          </button>
        </form>
      </div>

      {/* Listings */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {listings.length === 0 && (
          <p className="text-gray-500 text-sm col-span-full">No active listings.</p>
        )}
        {listings.map(l => (
          <div key={l.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-lg">{sourceIcon[l.source] ?? '⚡'} {l.source}</span>
              <span className="text-xs text-gray-500">{new Date(l.createdAt).toLocaleDateString()}</span>
            </div>
            <div className="text-2xl font-bold text-white">{l.kwh} <span className="text-sm text-gray-400">kWh</span></div>
            <div className="text-green-400 font-medium">{l.pricePerKwh} XLM/kWh</div>
            <div className="text-xs text-gray-500 truncate">Seller: {l.seller.slice(0, 8)}…</div>
            <button
              onClick={() => handleBuy(l)}
              disabled={buying === l.id || l.seller === address}
              className="mt-auto bg-green-600 hover:bg-green-700 disabled:opacity-40 text-white py-2 rounded-lg text-sm font-medium transition-colors"
            >
              {buying === l.id ? 'Buying…' : l.seller === address ? 'Your listing' : `Buy · ${(l.kwh * l.pricePerKwh).toFixed(2)} XLM`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
