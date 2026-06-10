import { create } from 'zustand';
import {
  isConnected,
  requestAccess,
  getAddress,
  getNetwork,
} from '@stellar/freighter-api';

interface WalletState {
  address: string | null;
  network: string | null;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
}

export const useWallet = create<WalletState>((set) => ({
  address: null,
  network: null,
  connecting: false,

  connect: async () => {
    set({ connecting: true });
    try {
      const connected = await isConnected();
      if (!connected) throw new Error('Freighter not installed');
      await requestAccess();
      const { address } = await getAddress();
      const { network } = await getNetwork();
      set({ address, network, connecting: false });
    } catch (e) {
      set({ connecting: false });
      throw e;
    }
  },

  disconnect: () => set({ address: null, network: null }),
}));
