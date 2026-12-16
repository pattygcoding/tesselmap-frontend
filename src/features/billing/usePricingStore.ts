import { create } from 'zustand';
import {
  fetchPricingCatalog,
  type PricingCatalog,
  type PricingStatus,
} from './pricingApi';
import { accountCreationDisabled } from './pricingGating';

interface PricingState {
  status: PricingStatus;
  catalog: PricingCatalog | null;
  /** Fetches once on app boot; safe to call from every mount. */
  initialize: () => void;
  /** Re-requests the catalog, used by the retry actions after a failure. */
  refresh: () => Promise<void>;
}

export const usePricingStore = create<PricingState>((set, get) => ({
  status: 'idle',
  catalog: null,

  initialize: () => {
    if (get().status === 'idle') void get().refresh();
  },

  refresh: async () => {
    set({ status: 'loading' });
    try {
      const catalog = await fetchPricingCatalog();
      set({ catalog, status: 'ready' });
    } catch {
      set({ status: 'error' });
    }
  },
}));

/** UI gate shared by the auth dialog; the backend registration route enforces the same rule. */
export function useAccountCreationDisabled(): boolean {
  return usePricingStore((state) => accountCreationDisabled(state.status, state.catalog));
}
