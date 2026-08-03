import { useEffect, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
// 🦄 Unistyles v3: Direct stylesheet injection to drop runtime hook weight
import { StyleSheet } from "react-native-unistyles";
import { MatchConfig, Player } from "../../types/player";
import { PositionChip } from "../ui/PositionChip";

interface MatchSettingsModalProps {
  matchConfig: MatchConfig;
  currentTeamPlayers: Player[];
  onApplySettings: (duration: number, fieldPositions: number) => void;
  onUpdateSubGroupSizeOverride: (size: number | null) => void;
  onClose: () => void;
}

export function MatchSettingsModal({
  matchConfig,
  currentTeamPlayers,
  onApplySettings,
  onUpdateSubGroupSizeOverride,
  onClose,
}: MatchSettingsModalProps) {
  // ✅ FIX: Use local text strings so the user's cursor can backspace and type freely
  const [durationInput, setDurationInput] = useState("");
  const [positionsInput, setPositionsInput] = useState("");

  // Keep the local buffers in sync when the global config initialises or updates externally
  useEffect(() => {
    setDurationInput(matchConfig.matchDuration.toString());
    setPositionsInput(matchConfig.totalFieldPositions.toString());
  }, [matchConfig.matchDuration, matchConfig.totalFieldPositions]);

  // ✅ AUTO-SAVE ON TEXT CHANGE: Saves instantly as they type without locking the field
  const handleDurationChange = (text: string) => {
    const sanitizedText = text.replace(/[^0-9]/g, "");
    setDurationInput(sanitizedText); // Update local buffer so it registers the backspace/deletion visually

    const durationValue = parseInt(sanitizedText, 10);
    // Only fire state action if we have a valid non-zero number to calculate with
    if (!isNaN(durationValue) && durationValue > 0) {
      onApplySettings(durationValue, matchConfig.totalFieldPositions);
    }
  };

  const handlePositionsChange = (text: string) => {
    const sanitizedText = text.replace(/[^0-9]/g, "");
    setPositionsInput(sanitizedText);

    const positionsValue = parseInt(sanitizedText, 10);
    if (!isNaN(positionsValue) && positionsValue > 0) {
      onApplySettings(matchConfig.matchDuration, positionsValue);
    }
  };

  // ✅ SAFELY FLUSH STALE BLANKS WHEN THEY TAP AWAY OR HIT DONE
  const handleBlurOrDismiss = () => {
    const finalDuration = parseInt(durationInput, 10) || 40;
    const finalPositions = parseInt(positionsInput, 10) || 7;

    setDurationInput(finalDuration.toString());
    setPositionsInput(finalPositions.toString());
    onApplySettings(finalDuration, finalPositions);
    onClose();
  };

  const getPreviewInterval = (forcedSize: number | null) => {
    const currentPlayersCount = currentTeamPlayers.length;
    const { totalFieldPositions, includeGoalie, matchDuration } = matchConfig;

    const activeFieldSpots = includeGoalie
      ? totalFieldPositions
      : Math.max(1, totalFieldPositions - 1);
    const activeSquadPool = includeGoalie
      ? currentPlayersCount
      : Math.max(1, currentPlayersCount - 1);

    if (activeSquadPool <= activeFieldSpots) return matchDuration;

    let finalSize = forcedSize;
    if (finalSize === null) {
      const benchSize = activeSquadPool - activeFieldSpots;
      finalSize = benchSize <= 1 ? 1 : benchSize >= 6 ? 3 : 2;
    }

    return (matchDuration / activeSquadPool) * finalSize;
  };

  return (
    <View style={styles.settingsDropdown}>
      <Text style={styles.formLabel}>Configure Match Details:</Text>
      <View style={styles.inputRow}>
        <View style={styles.inputFlexColumn}>
          <Text style={styles.formSubLabel}>Total Game Time (mins)</Text>
          <TextInput
            style={styles.input}
            value={durationInput}
            onChangeText={handleDurationChange}
            onBlur={handleBlurOrDismiss} // Defensively restores defaults if left completely empty
            keyboardType="number-pad"
            placeholderTextColor="#64748B"
            selectTextOnFocus={true}
          />
        </View>
        <View style={styles.inputFlexColumn}>
          <Text style={styles.formSubLabel}>Format (e.g., 5, 7, 9, 11)</Text>
          <TextInput
            style={styles.input}
            value={positionsInput}
            onChangeText={handlePositionsChange}
            onBlur={handleBlurOrDismiss}
            keyboardType="number-pad"
            placeholderTextColor="#64748B"
            selectTextOnFocus={true}
          />
        </View>
      </View>

      <Text style={styles.formLabelHeadingSpacing}>
        Sub Block Rotation Strategy:
      </Text>
      <Text style={styles.formSubLabel}>
        How many players do you want to sub off at the same time?
      </Text>

      <View style={styles.strategySelectorGrid}>
        <PositionChip
          label="Auto"
          isActive={matchConfig.subGroupSizeOverride === null}
          onPress={() => onUpdateSubGroupSizeOverride(null)}
          subText={`sub every ${getPreviewInterval(null).toFixed(0)}m`}
        />
        <PositionChip
          label="1 Sub"
          isActive={matchConfig.subGroupSizeOverride === 1}
          onPress={() => onUpdateSubGroupSizeOverride(1)}
          subText={`sub every ${getPreviewInterval(1).toFixed(0)}m`}
        />
        <PositionChip
          label="Pairs (2)"
          isActive={matchConfig.subGroupSizeOverride === 2}
          onPress={() => onUpdateSubGroupSizeOverride(2)}
          subText={`sub every ${getPreviewInterval(2).toFixed(0)}m`}
        />
        <PositionChip
          label="Trios (3)"
          isActive={matchConfig.subGroupSizeOverride === 3}
          onPress={() => onUpdateSubGroupSizeOverride(3)}
          subText={`sub every ${getPreviewInterval(3).toFixed(0)}m`}
        />
        <PositionChip
          label="Quads (4)"
          isActive={matchConfig.subGroupSizeOverride === 4}
          onPress={() => onUpdateSubGroupSizeOverride(4)}
          subText={`sub every ${getPreviewInterval(4).toFixed(0)}m`}
        />
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.closeFooterBtn}
          onPress={handleBlurOrDismiss}
          activeOpacity={0.7}
        >
          <Text style={styles.closeBtnText}>Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ... rest of your stylesheet code below remains perfectly identical and untouched

const styles = StyleSheet.create((theme) => ({
  settingsDropdown: {
    backgroundColor: theme.colors.surface, // Deep Space Surface: #131b2e
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border, // Structural Border: #31394d
  },
  formLabel: {
    color: theme.colors.textSecondary, // Muted Slate Text: #94A3B8
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  formLabelHeadingSpacing: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  formSubLabel: {
    color: "#64748B",
    fontSize: 10,
    marginBottom: 6,
    marginTop: 1,
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
    marginTop: 8,
  },
  inputFlexColumn: {
    flex: 1,
  },
  input: {
    backgroundColor: theme.colors.inputBg, // Dark Input Canvas Surface: #060e20
    color: theme.colors.textPrimary, // High Contrast White text output
    padding: 12,
    borderRadius: 6,
    fontSize: 15,
    borderWidth: 1,
    borderColor: theme.colors.border, // #31394d
  },
  strategySelectorGrid: {
    flexDirection: "row",
    justifyContent: "flex-start",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 6,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 14,
  },
  closeFooterBtn: {
    backgroundColor: theme.colors.border, // Subtle structural context button boundary
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
}));
