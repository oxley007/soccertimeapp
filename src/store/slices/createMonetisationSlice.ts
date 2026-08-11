// src/store/slices/createMonetisationSlice.ts
import { StateCreator } from "zustand";
import { RevenueCatService } from "../../services/revenueCatService";
import { PlayerStoreState } from "../../types/player";

export interface MonetisationSlice {
  tokens: number;
  isSubscribed: boolean;
  expirationTimestamp: number | null;
  isCheckingSubscription: boolean;
  deductToken: () => boolean;
  purchaseTokens: (amount: number) => void;
  // 🌟 UPDATED CONTRACT SIGNATURE: Mandates the tracking parameters are processed
  toggleSubscription: (
    active: boolean,
    expirationTimestamp?: number | null,
  ) => void;
  executeAutoLineup: () => { success: boolean; tokenDeducted: boolean };
  verifySubscriptionGracePeriod: () => Promise<boolean>;
}

export const createMonetisationSlice: StateCreator<
  PlayerStoreState,
  [],
  [],
  MonetisationSlice
> = (set, get) => ({
  tokens: 10,
  isSubscribed: false,
  expirationTimestamp: null,
  isCheckingSubscription: false,

  deductToken: () => {
    const { isSubscribed, tokens } = get();
    if (isSubscribed) return true;
    if (tokens <= 0) return false;
    set({ tokens: get().tokens - 1 });
    return true;
  },

  purchaseTokens: (amount) => {
    console.log(
      `[Zustand Monetisation] Crediting wallet with ${amount} tokens.`,
    );
    set({ tokens: get().tokens + amount });
  },

  /**
   * Synchronous modifier invoked directly by native real-time purchase listeners and restorations.
   * Enforces the Double-Lock System clock validation rule to reject stale cache triggers.
   */
  toggleSubscription: (active, expirationTimestamp = null) => {
    const currentEpoch = Date.now();
    let verifiedActive = active;

    // Hard System-Clock Override Check
    if (expirationTimestamp && currentEpoch >= expirationTimestamp) {
      console.log(
        "[Zustand Monetisation] Rejecting streaming active status update: Timestamp has expired.",
      );
      verifiedActive = false;
    }

    console.log(
      `[Zustand Monetisation] Syncing entitlement flag: isSubscribed = ${verifiedActive}, expires = ${expirationTimestamp}`,
    );

    set({
      isSubscribed: verifiedActive,
      expirationTimestamp: expirationTimestamp,
    });
  },

  executeAutoLineup: () => {
    const { isSubscribed, tokens } = get();
    const tokenWillBeDeducted = !isSubscribed && tokens > 0;
    const didDeduct = get().deductToken();
    if (!didDeduct) {
      console.warn(
        "[Zustand Monetisation] Auto-Lineup blocked: Insufficient token balances.",
      );
      return { success: false, tokenDeducted: false };
    }
    return { success: true, tokenDeducted: tokenWillBeDeducted };
  },

  verifySubscriptionGracePeriod: async (): Promise<boolean> => {
    if (get().isCheckingSubscription) return get().isSubscribed;

    set({ isCheckingSubscription: true });

    try {
      const status =
        await RevenueCatService.checkPremiumEntitlement("premium_access");
      const currentEpoch = Date.now();
      let accessValid = status.isActive;

      if (
        status.expirationTimestamp &&
        currentEpoch >= status.expirationTimestamp
      ) {
        accessValid = false;
      }

      set({
        isSubscribed: accessValid,
        expirationTimestamp: status.expirationTimestamp,
        isCheckingSubscription: false,
      });

      return accessValid;
    } catch (error) {
      console.error(
        "[Zustand Monetisation Slice] Background entitlement query failed:",
        error,
      );

      const currentExpiry = get().expirationTimestamp;
      if (currentExpiry && Date.now() >= currentExpiry) {
        set({ isSubscribed: false, isCheckingSubscription: false });
        return false;
      }

      set({ isCheckingSubscription: false });
      return get().isSubscribed;
    }
  },
});
