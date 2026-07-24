// src/services/revenueCatService.ts
import { Platform } from "react-native";
import Purchases, { PurchasesPackage } from "react-native-purchases";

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
        Purchases.configure({ apiKey: appleKey });
      } else if (Platform.OS === "android" && googleKey) {
        Purchases.configure({ apiKey: googleKey });
      }
    } catch (e) {
      console.log("[RevenueCat] Initialization catch block handled.");
    }
  }

  static async loadStoreOfferings(): Promise<{
    subscriptions: RevenueCatPackageItem[];
    tokens: RevenueCatPackageItem[];
  }> {
    try {
      // 🛠️ DEBUG BYPASS FOR SIMULATOR PATHS
      if (__DEV__) {
        console.log(
          "[RevenueCat Debug] Injecting sandbox storefront offerings wrapper directly.",
        );
        return {
          subscriptions: [
            {
              id: "rc.monthly",
              title: "Monthly Unlimited Pass",
              priceLabel: "$4.99/mo",
              rawPackage: { identifier: "rc.monthly" } as any,
            },
          ],
          tokens: [
            {
              id: "bundle_10",
              title: "Buy 10 Strategy Credits",
              priceLabel: "$2.99",
              rawPackage: { identifier: "bundle_10" } as any,
            },
            {
              id: "bundle_50",
              title: "Buy 50 Strategy Credits",
              priceLabel: "$9.99",
              rawPackage: { identifier: "bundle_50" } as any,
            },
          ],
        };
      }

      // Live Production Fallbacks
      const offerings = await Purchases.getOfferings();
      console.log(
        "[RevenueCat] Current offering:",
        offerings.current?.identifier,
      );
      console.log(
        "[RevenueCat] Available packages:",
        offerings.current?.availablePackages.map((p) => p.identifier),
      );
      const currentOffering = offerings.current;
      if (!currentOffering) return { subscriptions: [], tokens: [] };

      const subscriptions: RevenueCatPackageItem[] = [];
      const tokens: RevenueCatPackageItem[] = [];

      currentOffering.availablePackages.forEach((pkg) => {
        const item: RevenueCatPackageItem = {
          id: pkg.identifier,
          title: pkg.product.title || pkg.identifier,
          priceLabel: pkg.product.priceString,
          rawPackage: pkg,
        };

        if (
          pkg.identifier.includes("monthly") ||
          pkg.identifier.includes("sub")
        ) {
          subscriptions.push(item);
        } else {
          tokens.push(item);
        }
      });

      return { subscriptions, tokens };
    } catch (error) {
      return { subscriptions: [], tokens: [] };
    }
  }

  static async purchaseItem(
    pkgItem: RevenueCatPackageItem,
    onSubStatusChange: (isPremium: boolean) => void,
    onTokensPurchased: (amount: number) => void,
  ): Promise<boolean> {
    try {
      // 🛠️ SIMULATOR CLICK INTERCEPT BYPASS
      if (__DEV__) {
        console.log(
          `[RevenueCat Debug] Simulating successful click path transaction purchase for ID: ${pkgItem.id}`,
        );
        if (pkgItem.id === "rc.monthly") {
          onSubStatusChange(true);
        } else {
          const amount = pkgItem.id === "bundle_50" ? 50 : 10;
          onTokensPurchased(amount);
        }
        return true;
      }

      // Live Native Processing Block
      const { customerInfo } = await Purchases.purchasePackage(
        pkgItem.rawPackage,
      );
      if (pkgItem.id === "rc.monthly") {
        onSubStatusChange(!!customerInfo.entitlements.active["premium_access"]);
      } else {
        const amount = pkgItem.id === "bundle_50" ? 50 : 10;
        onTokensPurchased(amount);
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  static listenToCustomerInfo(
    onSubStatusChange: (isPremium: boolean) => void,
  ): () => void {
    if (__DEV__) return () => {};

    const listener = (customerInfo: any) => {
      const hasPremium = !!customerInfo?.entitlements?.active["premium_access"];
      onSubStatusChange(hasPremium);
    };
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {};
  }

  // 🎯 ADD THIS NEW METHOD RIGHT HERE BEFORE THE CLOSING BRACE
  static async restorePurchases(
    onSubStatusChange: (isPremium: boolean) => void,
  ): Promise<boolean> {
    try {
      if (__DEV__) {
        console.log(
          "[RevenueCat Debug] Simulating successful history restore callback.",
        );
        onSubStatusChange(false);
        return true;
      }

      const customerInfo = await Purchases.restorePurchases();
      const hasPremium = !!customerInfo.entitlements.active["premium_access"];
      onSubStatusChange(hasPremium);
      return true;
    } catch (error) {
      return false;
    }
  }
}
