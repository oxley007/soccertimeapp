import * as amplitude from "@amplitude/analytics-react-native";
import { GrowthEventPayloads } from "../types/analytics";

const AMPLITUDE_API_KEY = "sandbox-api-key-for-first-table-review";

// Initialize Amplitude immediately
amplitude.init(AMPLITUDE_API_KEY);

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

        // This is the missing link! Calling the actual library
        amplitude.track(eventName, properties);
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
