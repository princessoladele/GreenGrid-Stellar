import toast from 'react-hot-toast';
import { useWallet } from '../store/wallet';

export function WalletButton() {
  const { address, network, connecting, connect, disconnect } = useWallet();

  const handleConnect = async () => {
    try {
      await connect();
      toast.success('Wallet connected');
    } catch (e: any) {
      toast.error(e.message || 'Failed to connect');
    }
  };

  if (address) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-xs text-green-400 bg-green-900/30 px-2 py-1 rounded-full">
          {network}
        </span>
        <button
          onClick={disconnect}
          className="text-sm font-mono text-gray-300 hover:text-white bg-gray-800 px-3 py-1.5 rounded-lg"
        >
          {address.slice(0, 6)}…{address.slice(-4)}
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleConnect}
      disabled={connecting}
      className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
    >
      {connecting ? 'Connecting…' : 'Connect Freighter'}
    </button>
  );
}
