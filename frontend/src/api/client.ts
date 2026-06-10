const BASE = '/api';

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface Listing {
  id: number;
  seller: string;
  kwh: number;
  pricePerKwh: number;
  source: string;
  createdAt: string;
}

export interface Stats {
  totalGenerated: number;
  totalTraded: number;
  activeProsumers: number;
  avgPrice: number;
  chartData: { date: string; solar: number; wind: number; hydro: number }[];
}

export const api = {
  getListings: () => req<Listing[]>('/listings'),
  createListing: (body: Omit<Listing, 'id' | 'createdAt'>) =>
    req<Listing>('/listings', { method: 'POST', body: JSON.stringify(body) }),
  buyListing: (id: number, kwh: number, buyer: string) =>
    req(`/listings/${id}/buy`, { method: 'POST', body: JSON.stringify({ kwh, buyer }) }),
  getStats: () => req<Stats>('/stats'),
  recordGeneration: (generator: string, kwh: number, source: string) =>
    req('/generation', { method: 'POST', body: JSON.stringify({ generator, kwh, source }) }),
};
