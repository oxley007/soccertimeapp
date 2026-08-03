import { useEffect } from "react";
import { RevenueCatService } from "../services/revenueCatService";
import { usePlayerStore } from "../store/usePlayerStore";

export const useRevenueCatListener = () => {
  const toggleSubscription = usePlayerStore(
    (state) => state.toggleSubscription,
  );

  useEffect(() => {
    // 🎧 Listen to live real-time purchase stream modifications from RevenueCat
    // The underlying listener now correctly returns a functional native teardown handler.
    const unsubscribe = RevenueCatService.listenToCustomerInfo((isPremium) => {
      toggleSubscription(isPremium);
    });

    return () => {
      unsubscribe();
    };
  }, [toggleSubscription]);
};
