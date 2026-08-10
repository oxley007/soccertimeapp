// src/types/analytics.ts
export type GrowthEventName =
  | "SCREEN_VIEW"
  | "ROTATION_SUGGESTION_REQUESTED"
  | "MONETISATION_INTERCEPT_SHOWN"
  | "TOKEN_PURCHASE_ATTEMPTED";

export interface GrowthEventPayloads {
  SCREEN_VIEW: {
    screenName: "live_match_center";
    previousScreen?: string;
  };
  ROTATION_SUGGESTION_REQUESTED: {
    availableBenchCount: number;
    activeFieldCount: number;
    tokenBalanceRemaining: number;
  };
  MONETISATION_INTERCEPT_SHOWN: {
    // 🌟 UPDATED: Added subscription_expired to accurately profile billing drops
    interceptTriggerReason:
      | "zero_balance"
      | "user_browse"
      | "subscription_expired";
  };
  TOKEN_PURCHASE_ATTEMPTED: {
    tierId: "bundle_10" | "bundle_50" | "unlimited_monthly";
    priceInCents: number;
  };
  MATCH_COMPLETED: {
    matchId: string;
    totalDurationMinutes: number;
    playerCount: number;
    timestamp: number;
  };
}
