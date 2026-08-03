import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hook performance hits
import { StyleSheet } from "react-native-unistyles";
import { analyticsService } from "../../services/analytics";
import {
  RevenueCatPackageItem,
  RevenueCatService,
} from "../../services/revenueCatService";
import { usePlayerStore } from "../../store/usePlayerStore";

interface MonetisationStoreModalProps {
  visible: boolean;
  onClose: () => void;
  isHardStop?: boolean;
}

export const MonetisationStoreModal: React.FC<MonetisationStoreModalProps> = ({
  visible,
  onClose,
  isHardStop = false,
}) => {
  const store = usePlayerStore();
  const [loading, setLoading] = useState<boolean>(false);
  const [subOffers, setSubOffers] = useState<RevenueCatPackageItem[]>([]);
  const [tokenOffers, setTokenOffers] = useState<RevenueCatPackageItem[]>([]);

  useEffect(() => {
    if (visible) {
      analyticsService.trackEvent("MONETISATION_INTERCEPT_SHOWN", {
        interceptTriggerReason: isHardStop ? "zero_balance" : "user_browse",
      });

      const fetchProducts = async () => {
        setLoading(true);
        const { subscriptions, tokens } =
          await RevenueCatService.loadStoreOfferings();

        console.log(
          `[RevenueCat] Loaded ${subscriptions.length} subscriptions and ${tokens.length} token bundles`,
        );

        setSubOffers(subscriptions);
        setTokenOffers(tokens);
        setLoading(false);
      };

      fetchProducts();
    }
  }, [visible, isHardStop]);

  const handleProcessPurchase = async (pkgItem: RevenueCatPackageItem) => {
    setLoading(true);
    const success = await RevenueCatService.purchaseItem(
      pkgItem,
      (premiumStatus) => store.toggleSubscription(premiumStatus),
      (tokenCount) => store.purchaseTokens(tokenCount),
    );
    setLoading(false);

    if (success) {
      Alert.alert(
        "Success",
        "Your account balance has been updated dynamically.",
      );
      onClose();
    } else {
      Alert.alert(
        "Transaction Failed",
        "Could not verify your native store purchase.",
      );
    }
  };

  const handleRestore = async () => {
    setLoading(true);
    const success = await RevenueCatService.restorePurchases((premiumStatus) =>
      store.toggleSubscription(premiumStatus),
    );
    setLoading(false);

    if (success) {
      Alert.alert(
        "Sync Complete",
        "Your purchase history has been restored successfully.",
      );
    } else {
      Alert.alert(
        "Restore Failed",
        "Could not retrieve your purchase history from the App Store.",
      );
    }
  };

  const handleOpenEULA = () => {
    Linking.openURL("https://apple.com");
  };

  const handleOpenPrivacy = () => {
    Linking.openURL("https://4dot6digital.com");
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          {isHardStop && (
            <View style={styles.alertHeader}>
              <Text style={styles.alertTitle}>🛑 Zero Balance Guard</Text>
              <Text style={styles.alertSubtitle}>
                You have run out of generation credits. Top up or unlock
                unlimited use.
              </Text>
            </View>
          )}

          {loading && (
            <ActivityIndicator
              size="large"
              color="#39FF14"
              style={styles.loader}
            />
          )}

          {!loading && tokenOffers.length === 0 && subOffers.length === 0 && (
            <Text style={styles.emptyProductsText}>
              No products are currently available. Please try again later.
            </Text>
          )}

          <Text style={styles.sectionTitle}>Token Bundles</Text>
          {tokenOffers.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.card(false)}
              onPress={() => handleProcessPurchase(item)}
              activeOpacity={0.7}
            >
              {/* ✅ FIXED: Wrapped inside an explicit flex frame text block container */}
              <View style={styles.cardTextContainer}>
                <Text
                  style={styles.cardText}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  🪙 {item.title}
                </Text>
              </View>
              <Text style={styles.priceTag}>{item.priceLabel}</Text>
            </TouchableOpacity>
          ))}

          <Text style={styles.sectionTitle}>Unlimited Tokens</Text>
          {subOffers.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.card(store.isSubscribed)}
              onPress={() => handleProcessPurchase(item)}
              activeOpacity={0.7}
            >
              {/* ✅ FIXED: Prevents string lengths from overflowing the right horizontal edge */}
              <View style={styles.cardTextContainer}>
                <Text
                  style={styles.cardText}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  🌟 {item.title}
                </Text>
              </View>
              <Text style={styles.priceTag}>
                {store.isSubscribed ? "Active" : item.priceLabel}
              </Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={styles.restoreBtn}
            onPress={handleRestore}
            activeOpacity={0.7}
          >
            <Text style={styles.restoreText}>Restore Purchases</Text>
          </TouchableOpacity>

          <View style={styles.legalRow}>
            <TouchableOpacity onPress={handleOpenEULA} activeOpacity={0.7}>
              <Text style={styles.legalLink}>Terms of Use (EULA)</Text>
            </TouchableOpacity>
            <Text style={styles.legalDivider}>|</Text>
            <TouchableOpacity onPress={handleOpenPrivacy} activeOpacity={0.7}>
              <Text style={styles.legalLink}>Privacy Policy</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={styles.closeText}>Close Store</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create((theme) => ({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(11, 19, 38, 0.75)", // Maps safely to deep overlay mask background
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: theme.colors.background, // Deep Space Navy Canvas: #0b1326
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
    borderWidth: 1,
    borderColor: theme.colors.border, // Bright Structural Border: #31394d
  },
  alertHeader: {
    backgroundColor: theme.colors.alertYellow, // Alert High-Contrast Yellow: #EAB308
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  alertTitle: {
    color: "#0b1326", // Strict high-contrast layout text inversion override
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 4,
  },
  alertSubtitle: {
    color: "#131b2e", // Deep space surface layer matching contrasting alerts
    fontSize: 13,
  },
  emptyProductsText: {
    textAlign: "center",
    color: theme.colors.textSecondary,
    marginVertical: 20,
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: theme.colors.accentLightBlue, // Vivid Neon Green Action Title: #39FF14
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 8,
  },
  card: (isActiveSub: boolean) => ({
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: theme.colors.surface, // Deep Space Surface Layer: #131b2e
    borderWidth: 1,
    // Safely switches to a glowing high-visibility volt accent border when a current membership is active
    borderColor: isActiveSub
      ? theme.colors.primaryActionBlue
      : theme.colors.border, // #d7ff00 vs #31394d
    padding: 16,
    borderRadius: 4, // Matches the unified 'rounded-custom' design token contract
    marginBottom: 10,
  }),
  // ✅ ADDED: Structural wrapper containing text node constraints safely
  cardTextContainer: {
    flex: 1,
    paddingRight: 16, // Protective buffer spacing keeps text away from the price element
  },
  cardText: {
    fontWeight: "600",
    color: theme.colors.textPrimary, // #FFFFFF High Contrast
  },
  priceTag: {
    fontWeight: "bold",
    color: theme.colors.primaryActionBlue, // Synchronized Volt Accent: #d7ff00
    // ✅ ADDED: Keep price string completely solid without wrapping down
    flexShrink: 0,
  },
  restoreBtn: {
    marginTop: 16,
    alignItems: "center",
  },
  restoreText: {
    color: theme.colors.textSecondary, // Muted Slate Text: #94A3B8
    fontSize: 13,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  closeButton: {
    marginTop: 20,
    alignItems: "center",
    padding: 14,
    backgroundColor: theme.colors.surface, // Deep Space Surface Layer: #131b2e
    borderRadius: 4, // Matches the unified 'rounded-custom' token rule
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  closeText: {
    fontWeight: "600",
    color: theme.colors.textPrimary,
  },
  loader: {
    marginVertical: 10,
  },
  legalRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    gap: 10,
  },
  legalLink: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    textDecorationLine: "underline",
  },
  legalDivider: {
    color: theme.colors.border,
    fontSize: 12,
  },
}));
