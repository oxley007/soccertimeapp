import { Text, View } from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hooks
import { StyleSheet } from "react-native-unistyles";

interface InfoTooltipProps {
  text: string;
  positionStyle?: "left" | "right";
}

export function InfoTooltip({
  text,
  positionStyle = "left",
}: InfoTooltipProps) {
  return (
    <View style={styles.infoTooltipBubble(positionStyle)}>
      <Text style={styles.metricSubLabel}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  infoTooltipBubble: (positionStyle: "left" | "right") => ({
    backgroundColor: "#060e20", // Matches your dark brand-input field background spec
    padding: 6,
    borderRadius: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: theme.colors.border, // Structural border: #31394d
    position: "absolute",
    top: 45,
    width: 110,
    zIndex: 99,
    // 🎯 Dynamically projects alignment anchors on the native thread without UI frame-drops
    left: positionStyle === "left" ? 0 : undefined,
    right: positionStyle === "right" ? 0 : undefined,
  }),
  metricSubLabel: {
    color: theme.colors.textSecondary, // Muted Slate Text: #94A3B8
    fontSize: 9,
    lineHeight: 12,
    textAlign: "center",
  },
}));
