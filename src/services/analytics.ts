// src/services/analytics.ts
import * as amplitude from "@amplitude/analytics-react-native";
import { GrowthEventPayloads } from "../types/analytics";

// 👉 Read from environment variables with a clean fallback check
const AMPLITUDE_API_KEY = process.env.EXPO_PUBLIC_AMPLITUDE_API_KEY || "";

// Initialize Amplitude safely only if a valid, non-blank key is present
if (AMPLITUDE_API_KEY && AMPLITUDE_API_KEY.trim().length > 0) {
  amplitude.init(AMPLITUDE_API_KEY);
} else {
  if (__DEV__) {
    console.warn(
      "⚠️ [Analytics Service] Amplitude API Key is blank. Data stream running in log-only mode.",
    );
  }
}

export const analyticsService = {
  /**
   * Dispatches a strongly-typed telemetry event to the underlying analytics providers.
   * Compiles defensively to prevent invalid payloads or untracked strings from breaking schemas.
   */
  trackEvent<E extends keyof GrowthEventPayloads>(
    eventName: E,
    properties: GrowthEventPayloads[E],
  ): void {
    try {
      // Enforce asynchronous, non-blocking execution block
      setTimeout(() => {
        if (__DEV__) {
          console.log(
            `[Analytics Service] Telemetry Stream -> ${eventName}`,
            properties,
          );
        }

        // Only dispatch to the cloud if the SDK was initialized with a key
        if (AMPLITUDE_API_KEY && AMPLITUDE_API_KEY.trim().length > 0) {
          amplitude.track(eventName, properties);
        }
      }, 0);
    } catch (error) {
      if (__DEV__) {
        console.error(
          `Failed to dispatch telemetry event: ${eventName}`,
          error,
        );
      }
    }
  },
};
