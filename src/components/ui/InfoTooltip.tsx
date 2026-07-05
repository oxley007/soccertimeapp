import { StyleSheet, Text, View } from "react-native";

interface InfoTooltipProps {
  text: string;
  positionStyle?: "left" | "right";
}

export function InfoTooltip({
  text,
  positionStyle = "left",
}: InfoTooltipProps) {
  return (
    <View
      style={[
        styles.infoTooltipBubble,
        positionStyle === "right" && { right: 0 },
      ]}
    >
      <Text style={styles.metricSubLabel}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  infoTooltipBubble: {
    backgroundColor: "#0F172A",
    padding: 6,
    borderRadius: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#334155",
    position: "absolute",
    top: 45,
    width: 110,
    zIndex: 99,
  },
  metricSubLabel: {
    color: "#94A3B8",
    fontSize: 9,
    lineHeight: 12,
    textAlign: "center",
  },
});
