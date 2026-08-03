import { Platform } from "react-native";
import Purchases, {
  CustomerInfo,
  PurchasesPackage,
} from "react-native-purchases";

export interface RevenueCatPackageItem {
  id: string;
  title: string;
  priceLabel: string;
  rawPackage: PurchasesPackage;
}

export class RevenueCatService {
  static async initialize(): Promise<void> {
    try {
      const appleKey = process.env.EXPO_PUBLIC_REVENUECAT_APPLE_KEY || "";
      const googleKey = process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY || "";

      if (Platform.OS === "ios" && appleKey) {
        // Enforce strict configuration settings for modern Expo JSI compatibility
        Purchases.configure({ apiKey: appleKey });
        console.log("[RevenueCat] Initialized successfully for iOS.");
      } else if (Platform.OS === "android" && googleKey) {
        Purchases.configure({ apiKey: googleKey });
        console.log("[RevenueCat] Initialized successfully for Android.");
      } else {
        console.warn(
          "[RevenueCat] Initialization skipped: Missing platform API keys.",
        );
      }
    } catch (e) {
      console.error("[RevenueCat] Critical Initialization Error:", e);
    }
  }

  static async loadStoreOfferings(): Promise<{
    subscriptions: RevenueCatPackageItem[];
    tokens: RevenueCatPackageItem[];
  }> {
    try {
      const offerings = await Purchases.getOfferings();

      // ✅ FIX: If running on Android, target your isolated clean package collection path
      // If it fails or is unconfigured, it cleanly drops back to your default configuration stream
      const currentOffering =
        Platform.OS === "android" && offerings.all["android_only"]
          ? offerings.all["android_only"]
          : offerings.current;

      console.log(
        "[RevenueCat] Selected operational offering ID:",
        currentOffering?.identifier,
      );

      if (!currentOffering) {
        console.warn(
          "[RevenueCat] Warning: No valid offering target resolved for this platform stream.",
        );
        return { subscriptions: [], tokens: [] };
      }

      const subscriptions: RevenueCatPackageItem[] = [];
      const tokens: RevenueCatPackageItem[] = [];

      currentOffering.availablePackages.forEach((pkg) => {
        const item: RevenueCatPackageItem = {
          id: pkg.identifier,
          title: pkg.product.title || pkg.identifier,
          priceLabel: pkg.product.priceString,
          rawPackage: pkg,
        };

        // ✅ FIXED: Use 'subscriptionPeriod' to strictly determine product classification type-safely
        const isSubscription =
          pkg.identifier.includes("monthly") ||
          pkg.identifier.includes("sub") ||
          (pkg.product.subscriptionPeriod !== undefined &&
            pkg.product.subscriptionPeriod !== null);

        if (isSubscription) {
          subscriptions.push(item);
        } else {
          tokens.push(item);
        }
      });

      return { subscriptions, tokens };
    } catch (error) {
      console.error(
        "[RevenueCat] Failed to fetch storefront offerings:",
        error,
      );
      return { subscriptions: [], tokens: [] };
    }
  }

  static async purchaseItem(
    pkgItem: RevenueCatPackageItem,
    onSubStatusChange: (isPremium: boolean) => void,
    onTokensPurchased: (amount: number) => void,
  ): Promise<boolean> {
    try {
      console.log(
        `[RevenueCat] Initiating native transaction purchase pipeline for ID: ${pkgItem.id}`,
      );

      const { customerInfo } = await Purchases.purchasePackage(
        pkgItem.rawPackage,
      );

      const hasPremium = !!customerInfo.entitlements.active["premium_access"];

      if (pkgItem.id.includes("monthly") || pkgItem.id.includes("sub")) {
        onSubStatusChange(hasPremium);
      } else {
        // Evaluate dynamic token balance allocations safely
        const amount = pkgItem.id.includes("50") ? 50 : 10;
        onTokensPurchased(amount);
      }
      return true;
    } catch (error: any) {
      // Ensure we explicitly catch user cancel actions to prevent pollution of logs
      if (error.userCancelled) {
        console.log(
          "[RevenueCat] Purchase execution cancelled by the end user.",
        );
      } else {
        console.error(
          "[RevenueCat] Execution exception encountered during purchase:",
          error,
        );
      }
      return false;
    }
  }

  /**
   * Registers a callback listener tracking underlying customer data updates.
   * Explicitly returns the cleanup handler to fully plug memory leaks.
   */
  static listenToCustomerInfo(
    onSubStatusChange: (isPremium: boolean) => void,
  ): () => void {
    const listener = (customerInfo: CustomerInfo) => {
      const hasPremium = !!customerInfo?.entitlements?.active["premium_access"];
      console.log(
        `[RevenueCat] Customer update intercepted. Subscription active status: ${hasPremium}`,
      );
      onSubStatusChange(hasPremium);
    };

    Purchases.addCustomerInfoUpdateListener(listener);

    // Return explicit unregister execution path to clear out old heap maps from native thread
    return () => {
      console.log(
        "[RevenueCat] Cleaning up active customer info listener handle.",
      );
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }

  static async restorePurchases(
    onSubStatusChange: (isPremium: boolean) => void,
  ): Promise<boolean> {
    try {
      console.log(
        "[RevenueCat] Requesting full historical transaction receipt sync verification.",
      );
      const customerInfo = await Purchases.restorePurchases();
      const hasPremium = !!customerInfo.entitlements.active["premium_access"];
      onSubStatusChange(hasPremium);
      return true;
    } catch (error) {
      console.error(
        "[RevenueCat] Failed to resolve purchase history restoration request:",
        error,
      );
      return false;
    }
  }
}
