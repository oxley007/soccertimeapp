// src/hooks/useRevenueCatListener.ts
import { useEffect, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";
import { RevenueCatService } from "../services/revenueCatService";
import { usePlayerStore } from "../store/usePlayerStore";

/**
 * Custom background lifecycle subscription observer for NextSub.
 * Integrates polling loops, foreground wake updates, and native streams.
 */
export const useRevenueCatListener = () => {
  const toggleSubscription = usePlayerStore(
    (state) => state.toggleSubscription,
  );
  const verifySubscriptionGracePeriod = usePlayerStore(
    (state) => state.verifySubscriptionGracePeriod,
  );
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    // 1. Run validation instantly on application cold start
    verifySubscriptionGracePeriod();

    // 2. Poll every 60 seconds to catch real-time expirations while the app is active
    const backgroundCronInterval = setInterval(() => {
      verifySubscriptionGracePeriod();
    }, 60000);

    // 3. Listen to live real-time purchase stream modifications from RevenueCat
    const unsubscribeNativeListener = RevenueCatService.listenToCustomerInfo(
      (isPremium) => {
        toggleSubscription(isPremium);
        // Immediately refresh the store to cache the new absolute expiration timestamp
        verifySubscriptionGracePeriod();
      },
    );

    // 4. Handle foreground catch-ups when waking the device from standby
    const handleAppStateChange = (nextAppState: AppStateStatus): void => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        verifySubscriptionGracePeriod();
      }
      appStateRef.current = nextAppState;
    };

    const appStateSubscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );

    // 5. Clean up all hooks and loops to prevent native heap memory leaks
    return () => {
      clearInterval(backgroundCronInterval);
      unsubscribeNativeListener();
      appStateSubscription.remove();
    };
  }, [toggleSubscription, verifySubscriptionGracePeriod]);
};
