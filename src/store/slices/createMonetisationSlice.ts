// src/store/slices/createMonetisationSlice.ts
import { StateCreator } from "zustand";
import { PlayerStoreState } from "../../types/player";

export interface MonetisationSlice {
  tokens: number;
  isSubscribed: boolean;
  deductToken: () => boolean;
  purchaseTokens: (amount: number) => void;
  toggleSubscription: (active: boolean) => void;
  executeAutoLineup: () => { success: boolean; tokenDeducted: boolean };
}

export const createMonetisationSlice: StateCreator<
  PlayerStoreState,
  [],
  [],
  MonetisationSlice
> = (set, get) => ({
  tokens: 10,
  isSubscribed: false,

  deductToken: () => {
    const { isSubscribed, tokens } = get();
    if (isSubscribed) return true;
    if (tokens <= 0) return false;

    set((state: any) => ({ tokens: state.tokens - 1 }));
    return true;
  },

  purchaseTokens: (amount) => {
    set((state: any) => ({ tokens: state.tokens + amount }));
  },

  toggleSubscription: (active) => {
    set({ isSubscribed: active });
  },

  executeAutoLineup: () => {
    const didDeduct = get().deductToken();
    if (!didDeduct) {
      return { success: false, tokenDeducted: false };
    }
    return { success: true, tokenDeducted: !get().isSubscribed };
  },
});
