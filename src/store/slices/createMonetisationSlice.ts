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
    // Premium members bypass consumable token tracking paths completely
    if (isSubscribed) return true;
    if (tokens <= 0) return false;

    set((state: any) => ({ tokens: state.tokens - 1 }));
    return true;
  },

  purchaseTokens: (amount) => {
    console.log(
      `[Zustand Monetisation] Crediting wallet with ${amount} tokens.`,
    );
    set((state: any) => ({ tokens: state.tokens + amount }));
  },

  toggleSubscription: (active) => {
    console.log(
      `[Zustand Monetisation] Syncing entitlement flag: isSubscribed = ${active}`,
    );
    set({ isSubscribed: active });
  },

  executeAutoLineup: () => {
    const { isSubscribed, tokens } = get();

    // ✅ FIX: Determine deduction status deterministically BEFORE mutating state
    const tokenWillBeDeducted = !isSubscribed && tokens > 0;

    const didDeduct = get().deductToken();
    if (!didDeduct) {
      console.warn(
        "[Zustand Monetisation] Auto-Lineup blocked: Insufficient token balances.",
      );
      return { success: false, tokenDeducted: false };
    }

    return {
      success: true,
      tokenDeducted: tokenWillBeDeducted,
    };
  },
});
