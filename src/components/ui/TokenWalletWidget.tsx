import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { usePlayerStore } from "../../store/usePlayerStore";

interface TokenWalletWidgetProps {
  onOpenStore: () => void;
}

export const TokenWalletWidget: React.FC<TokenWalletWidgetProps> = ({
  onOpenStore,
}) => {
  const tokens = usePlayerStore((state) => state.tokens);
  const isSubscribed = usePlayerStore((state) => state.isSubscribed);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onOpenStore}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.badge,
          isSubscribed ? styles.subBadge : styles.tokenBadge,
        ]}
      >
        {isSubscribed ? (
          <Text style={styles.text}>🌟 PRO ACTIVE</Text>
        ) : (
          <Text style={styles.text}>🪙 {tokens} Tokens</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
  tokenBadge: {
    backgroundColor: "#1E293B",
  },
  subBadge: {
    backgroundColor: "#059669",
  },
  text: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13,
  },
});
