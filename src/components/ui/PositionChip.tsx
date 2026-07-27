import { Text, TouchableOpacity } from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hook weight
import { StyleSheet } from "react-native-unistyles";
import { FootballPosition } from "../../types/player";

interface PositionChipProps {
  label:
    | FootballPosition
    | "Auto"
    | "1 Sub"
    | "Pairs (2)"
    | "Trios (3)"
    | "Quads (4)";
  isActive: boolean;
  isPreferred?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
  subText?: string;
}

export function PositionChip({
  label,
  isActive,
  isPreferred = false,
  isDisabled = false,
  onPress,
  subText,
}: PositionChipProps) {
  return (
    <TouchableOpacity
      disabled={isDisabled}
      style={styles.posChip(isActive, isPreferred, isDisabled, !!subText)}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={styles.posChipText(isActive)}>{label}</Text>
      {subText ? <Text style={styles.subText(isActive)}>{subText}</Text> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create((theme) => ({
  posChip: (
    isActive: boolean,
    isPreferred: boolean,
    isDisabled: boolean,
    hasSubText: boolean,
  ) => ({
    flex: 1,
    paddingVertical: 8,
    borderRadius: 4, // Matches the unified structural 'rounded-custom' custom rule
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    opacity: isDisabled ? 0.15 : 1,
    height: hasSubText ? "auto" : undefined,

    // 🎯 CONSOLIDATED BORDER MAPPINGS (Single declaration)
    borderColor: isPreferred
      ? theme.colors.danger // Neon Infra-Red preferred role tracking border: #FF2A54
      : isActive
        ? theme.colors.primaryActionBlue // Highlighter Volt active boundary frame: #d7ff00
        : theme.colors.border, // Default Structural border: #31394d

    // 🎯 CONSOLIDATED BACKGROUND MAPPINGS (Single declaration - duplicate completely removed!)
    backgroundColor: isPreferred
      ? "rgba(255, 42, 84, 0.15)" // Translucent Neon Infra-Red background glow
      : isActive
        ? theme.colors.primaryActionBlue // Solid Highlighter Volt fill when actively toggled
        : "#060e20", // Default brand-input dark canvas background fallback
  }),
  posChipText: (isActive: boolean) => ({
    fontSize: 11,
    fontWeight: isActive ? "700" : "600",
    // Inverts text to a dark overlay color if the capsule carries a bright volt background fill
    color: isActive ? "#0b1326" : theme.colors.textSecondary, // #0b1326 vs #94A3B8
  }),
  subText: (isActive: boolean) => ({
    fontSize: 8,
    marginTop: 2,
    fontWeight: "500",
    color: isActive ? "#0b1326" : "#64748B", // Text dark matching contrast overlays
  }),
}));
