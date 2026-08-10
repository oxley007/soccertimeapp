// src/components/match/HalftimeConfigCard.tsx
import { Text, TouchableOpacity, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { usePlayerStore } from "../../store/usePlayerStore";

export function HalftimeConfigCard() {
  const matchConfig = usePlayerStore((state) => state.matchConfig);
  const updateMatchConfig = usePlayerStore((state) => state.updateMatchConfig);

  // Guard values safely to insulate Hermes from undefined object parameters
  const currentDuration = matchConfig?.halftimeDuration ?? 300;
  const remindersEnabled = matchConfig?.remindersEnabled ?? true;

  const handleDecrement = () => {
    const nextDuration = Math.max(60, currentDuration - 60); // 1-minute floor limit
    updateMatchConfig({ halftimeDuration: nextDuration });
  };

  const handleIncrement = () => {
    const nextDuration = Math.min(1800, currentDuration + 60); // 30-minute ceiling limit
    updateMatchConfig({ halftimeDuration: nextDuration });
  };

  return (
    <View style={styles.halftimeConfigCard}>
      <View style={styles.halftimeMetaColumn}>
        <Text style={styles.halftimeCardTitleText}>
          ⏰ Reminders: {remindersEnabled ? "Active" : "Muted"}
        </Text>
        <Text style={styles.halftimeDisplaySecondsLabel}>
          Target Break:{" "}
          <Text style={styles.highlightVoltText}>
            {Math.floor(currentDuration / 60)} mins
          </Text>
        </Text>
      </View>

      <View style={styles.halftimeStepperActionRow}>
        <TouchableOpacity
          style={styles.stepperButton}
          onPress={handleDecrement}
          activeOpacity={0.7}
        >
          <Text style={styles.stepperButtonText}>-1m</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.stepperButton}
          onPress={handleIncrement}
          activeOpacity={0.7}
        >
          <Text style={styles.stepperButtonText}>+1m</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  halftimeConfigCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  halftimeMetaColumn: {
    flex: 1,
    gap: 4,
  },
  halftimeCardTitleText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  halftimeDisplaySecondsLabel: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  highlightVoltText: {
    color: theme.colors.primaryActionBlue,
    fontWeight: "800",
  },
  halftimeStepperActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepperButton: {
    backgroundColor: "#060e20",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minWidth: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperButtonText: {
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: "800",
  },
}));
