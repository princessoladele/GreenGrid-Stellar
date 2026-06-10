import { useState } from 'react';
import { WalletButton } from './components/WalletButton';
import { EnergyStats } from './components/EnergyStats';
import { Marketplace } from './components/Marketplace';
import { GenerationForm } from './components/GenerationForm';

const TABS = ['Dashboard', 'Marketplace', 'Generate'] as const;
type Tab = typeof TABS[number];

export default function App() {
  const [tab, setTab] = useState<Tab>('Dashboard');

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚡</span>
            <span className="font-bold text-lg text-green-400">GreenGrid</span>
            <span className="text-gray-500 text-sm hidden sm:inline">· Stellar</span>
          </div>
          <nav className="hidden md:flex gap-1">
            {TABS.map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  tab === t ? 'bg-green-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >{t}</button>
            ))}
          </nav>
          <WalletButton />
        </div>
        {/* Mobile nav */}
        <div className="md:hidden flex gap-1 px-4 pb-2">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t ? 'bg-green-600 text-white' : 'text-gray-700 hover:text-white'
              }`}
            >{t}</button>
          ))}
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {tab === 'Dashboard' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">Community Energy Dashboard</h1>
            <EnergyStats />
          </div>
        )}
        {tab === 'Marketplace' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Energy Marketplace</h1>
            <p className="text-gray-400 text-sm">Buy and sell clean energy tokens peer-to-peer on Stellar.</p>
            <Marketplace />
          </div>
        )}
        {tab === 'Generate' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Record Generation</h1>
            <p className="text-gray-400 text-sm">Log your clean energy production and mint energy tokens.</p>
            <GenerationForm />
          </div>
        )}
      </main>
    </div>
  );
}
