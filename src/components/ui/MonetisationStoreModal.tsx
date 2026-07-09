import React from "react";
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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

  const handlePurchaseBundle = (amount: number, priceLabel: string) => {
    store.purchaseTokens(amount);
    Alert.alert("Success", `Purchased ${amount} Tokens via ${priceLabel}!`);
    onClose();
  };

  const handleToggleSub = () => {
    const nextState = !store.isSubscribed;
    store.toggleSubscription(nextState);
    Alert.alert(
      "Subscription Updated",
      nextState ? "Pro Mode Unlocked!" : "Subscription Cancelled.",
    );
    onClose();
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

          <Text style={styles.sectionTitle}>Token Bundles</Text>

          <TouchableOpacity
            style={styles.card}
            onPress={() => handlePurchaseBundle(10, "$2.99")}
          >
            <Text style={styles.cardText}>🪙 Buy 10 Tokens</Text>
            <Text style={styles.priceTag}>$2.99</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => handlePurchaseBundle(50, "$9.99")}
          >
            <Text style={styles.cardText}>🪙 Buy 50 Tokens (Best Value)</Text>
            <Text style={styles.priceTag}>$9.99</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Unlimited Access</Text>

          <TouchableOpacity
            style={[styles.card, store.isSubscribed && styles.activeSubCard]}
            onPress={handleToggleSub}
          >
            <Text style={styles.cardText}>🌟 Monthly Unlimited Pass</Text>
            <Text style={styles.priceTag}>
              {store.isSubscribed ? "Cancel" : "$4.99/mo"}
            </Text>
          </TouchableOpacity>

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
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  alertHeader: {
    backgroundColor: "#FEE2E2",
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  alertTitle: {
    color: "#991B1B",
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 4,
  },
  alertSubtitle: {
    color: "#7F1D1D",
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  card: {
    flexDirection: "row",
    justifyContent: "space-between", // ✨ FIXED: changed from 'between' to 'space-between'
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  activeSubCard: {
    borderColor: "#059669",
    backgroundColor: "#ECFDF5",
  },
  cardText: {
    fontWeight: "600",
    color: "#0F172A",
  },
  priceTag: {
    fontWeight: "bold",
    color: "#2563EB",
  },
  closeButton: {
    marginTop: 20,
    alignItems: "center",
    padding: 14,
    backgroundColor: "#E2E8F0",
    borderRadius: 12,
  },
  closeText: {
    fontWeight: "600",
    color: "#475569",
  },
});
