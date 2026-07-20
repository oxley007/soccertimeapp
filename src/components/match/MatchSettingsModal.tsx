import { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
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
  const [localDuration, setLocalDuration] = useState("");
  const [localFieldPositions, setLocalFieldPositions] = useState("");

  useEffect(() => {
    setLocalDuration(matchConfig.matchDuration.toString());
    setLocalFieldPositions(matchConfig.totalFieldPositions.toString());
  }, [matchConfig]);

  const handleSave = () => {
    const duration = parseInt(localDuration) || 40;
    const positions = parseInt(localFieldPositions) || 7;
    onApplySettings(duration, positions);
  };

  const getPreviewInterval = (forcedSize: number | null) => {
    const currentPlayersCount = currentTeamPlayers.length;
    const { totalFieldPositions, includeGoalie } = matchConfig;

    const activeFieldSpots = includeGoalie
      ? totalFieldPositions
      : Math.max(1, totalFieldPositions - 1);
    const activeSquadPool = includeGoalie
      ? currentPlayersCount
      : Math.max(1, currentPlayersCount - 1);

    if (activeSquadPool <= activeFieldSpots) return matchConfig.matchDuration;

    let finalSize = forcedSize;
    if (finalSize === null) {
      const benchSize = activeSquadPool - activeFieldSpots;
      finalSize = benchSize <= 1 ? 1 : benchSize >= 6 ? 3 : 2;
    }

    return (matchConfig.matchDuration / activeSquadPool) * finalSize;
  };

  return (
    <View style={styles.settingsDropdown}>
      <Text style={styles.formLabel}>Configure Match Details:</Text>
      <View style={styles.inputRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.formSubLabel}>Total Game Time (mins)</Text>
          <TextInput
            style={styles.input}
            value={localDuration}
            onChangeText={setLocalDuration}
            keyboardType="number-pad"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.formSubLabel}>Format (e.g., 5, 7, 9, 11)</Text>
          <TextInput
            style={styles.input}
            value={localFieldPositions}
            onChangeText={setLocalFieldPositions}
            keyboardType="number-pad"
          />
        </View>
      </View>

      <Text style={[styles.formLabel, { marginTop: 10 }]}>
        Sub Block Rotation Strategy:
      </Text>
      <Text style={styles.formSubLabel}>
        How many players do you want to sub off at the same time?
      </Text>

      <View style={[styles.positionSelectorRow, { flexWrap: "wrap", gap: 6 }]}>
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
        <TouchableOpacity onPress={onClose}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyBtn} onPress={handleSave}>
          <Text style={styles.submitBtnText}>Save Match Details</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  settingsDropdown: {
    backgroundColor: "#0F172A",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  formLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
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
  input: {
    backgroundColor: "#0F172A",
    color: "#F8FAFC",
    padding: 12,
    borderRadius: 6,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  positionSelectorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
    marginBottom: 6,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
  },
  cancelText: {
    color: "#EF4444",
    fontSize: 12,
    fontWeight: "600",
  },
  applyBtn: {
    backgroundColor: "#0284C7",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
  },
  submitBtnText: {
    color: "#F8FAFC",
    fontSize: 15,
    fontWeight: "700",
  },
});
