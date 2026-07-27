import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hook weight
import { StyleSheet } from "react-native-unistyles";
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
      <View style={styles.badge(isSubscribed)}>
        {isSubscribed ? (
          <Text style={styles.text}>🌟 PRO ACTIVE</Text>
        ) : (
          <Text style={styles.text}>🪙 x{tokens}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    alignSelf: "flex-start",
  },
  badge: (isSubscribed: boolean) => ({
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    // Context-Aware Wallet Backgrounds:
    backgroundColor: isSubscribed
      ? theme.colors.primaryActionBlue // Glowing Volt Highlight badge: #d7ff00
      : theme.colors.surface, // Deep Space Surface: #131b2e
    borderWidth: 1,
    borderColor: isSubscribed
      ? theme.colors.primaryActionBlue
      : theme.colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  }),
  text: {
    // Dynamically contrast text to dark navy if sitting on top of the bright volt fill layer
    color: theme.colors.textPrimary,
    fontWeight: "bold",
    fontSize: 13,
  },
}));
