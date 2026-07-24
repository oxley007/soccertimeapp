// src/components/modals/MonetisationStoreModal.tsx
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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

  // 👈 Added EULA link handler
  const handleOpenEULA = () => {
    Linking.openURL(
      "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/",
    );
  };

  // 👈 Added Privacy Link handler (Update with your live domain)
  const handleOpenPrivacy = () => {
    Linking.openURL("https://www.4dot6digital.com/privacy-policy");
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
              color="#38BDF8"
              style={styles.loader}
            />
          )}

          {!loading && tokenOffers.length === 0 && subOffers.length === 0 && (
            <Text
              style={{
                textAlign: "center",
                color: "#64748B",
                marginVertical: 20,
              }}
            >
              No products are currently available. Please try again later.
            </Text>
          )}

          <Text style={styles.sectionTitle}>Token Bundles</Text>
          {tokenOffers.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.card}
              onPress={() => handleProcessPurchase(item)}
            >
              <Text style={styles.cardText}>🪙 {item.title}</Text>
              <Text style={styles.priceTag}>{item.priceLabel}</Text>
            </TouchableOpacity>
          ))}

          <Text style={styles.sectionTitle}>Unlimited Access</Text>
          {subOffers.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.card, store.isSubscribed && styles.activeSubCard]}
              onPress={() => handleProcessPurchase(item)}
            >
              <Text style={styles.cardText}>🌟 {item.title}</Text>
              <Text style={styles.priceTag}>
                {store.isSubscribed ? "Active" : item.priceLabel}
              </Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={{ marginTop: 16, alignItems: "center" }}
            onPress={handleRestore}
          >
            <Text
              style={{
                color: "#64748B",
                fontSize: 13,
                fontWeight: "600",
                textDecorationLine: "underline",
              }}
            >
              Restore Purchases
            </Text>
          </TouchableOpacity>

          {/* 👈 Added Apple-Mandated Legal Links Row */}
          <View style={styles.legalRow}>
            <TouchableOpacity onPress={handleOpenEULA}>
              <Text style={styles.legalLink}>Terms of Use (EULA)</Text>
            </TouchableOpacity>
            <Text style={styles.legalDivider}>|</Text>
            <TouchableOpacity onPress={handleOpenPrivacy}>
              <Text style={styles.legalLink}>Privacy Policy</Text>
            </TouchableOpacity>
          </View>

          {!isHardStop && (
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeText}>Close Store</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#0F172A",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
    borderWidth: 1,
    borderColor: "#1E293B",
  },
  alertHeader: {
    backgroundColor: "#EAB308",
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  alertTitle: {
    color: "#0F172A",
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 4,
  },
  alertSubtitle: {
    color: "#1E293B",
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#38BDF8",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 8,
  },
  card: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#38BDF8",
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  activeSubCard: {
    borderColor: "#EAB308",
    backgroundColor: "#1E293B",
  },
  cardText: {
    fontWeight: "600",
    color: "#FFFFFF",
  },
  priceTag: {
    fontWeight: "bold",
    color: "#38BDF8",
  },
  closeButton: {
    marginTop: 20,
    alignItems: "center",
    padding: 14,
    backgroundColor: "#1E293B",
    borderRadius: 12,
  },
  closeText: {
    fontWeight: "600",
    color: "#FFFFFF",
  },
  loader: {
    marginVertical: 10,
  },
  // 👈 Added explicit slate-dark theme styling for the links
  legalRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    gap: 10,
  },
  legalLink: {
    color: "#94A3B8",
    fontSize: 12,
    textDecorationLine: "underline",
  },
  legalDivider: {
    color: "#334155",
    fontSize: 12,
  },
});
