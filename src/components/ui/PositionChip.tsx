import { StyleSheet, Text, TouchableOpacity } from "react-native";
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
      style={[
        styles.posChip,
        isActive && styles.positionsPlayedActive,
        isPreferred && styles.primaryPosChipActive,
        isDisabled && styles.disabled,
        subText ? { height: "auto", paddingVertical: 8 } : null,
      ]}
      onPress={onPress}
    >
      <Text style={[styles.posChipText, isActive && styles.posChipTextActive]}>
        {label}
      </Text>
      {subText ? (
        <Text style={[styles.subText, isActive && styles.subTextActive]}>
          {subText}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  posChip: {
    flex: 1,
    backgroundColor: "#0F172A",
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  positionsPlayedActive: {
    backgroundColor: "#0284C7",
    borderColor: "#38BDF8",
  },
  primaryPosChipActive: {
    backgroundColor: "#E11D48",
    borderColor: "#FB7185",
  },
  disabled: {
    opacity: 0.15,
    backgroundColor: "#0F172A",
  },
  posChipText: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "600",
  },
  posChipTextActive: {
    color: "#F8FAFC",
    fontWeight: "700",
  },
  subText: {
    color: "#64748B",
    fontSize: 8,
    marginTop: 2,
    fontWeight: "500",
  },
  subTextActive: {
    color: "#F8FAFC",
  },
});
