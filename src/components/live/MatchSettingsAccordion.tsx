import React from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MatchConfig } from "../../types/player";
import { PositionChip } from "../ui/PositionChip";

interface MatchSettingsAccordionProps {
  matchConfig: MatchConfig;
  localDuration: string;
  localFieldPositions: string;
  setLocalDuration: (val: string) => void;
  setLocalFieldPositions: (val: string) => void;
  handleUpdateSubGroupSizeOverride: (size: number | null) => void;
  getPreviewIntervalText: (size: number | null) => string;
  setSettingsVisible: (visible: boolean) => void;
  handleSaveSettings: () => void;
}

export const MatchSettingsAccordion: React.FC<MatchSettingsAccordionProps> = ({
  matchConfig,
  localDuration,
  localFieldPositions,
  setLocalDuration,
  setLocalFieldPositions,
  handleUpdateSubGroupSizeOverride,
  getPreviewIntervalText,
  setSettingsVisible,
  handleSaveSettings,
}) => {
  return (
    <View style={styles.settingsDropdown}>
      <Text style={styles.formLabel}>Configure Match Parameters:</Text>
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

      <View style={styles.positionSelectorRow}>
        <PositionChip
          label="Auto"
          isActive={matchConfig.subGroupSizeOverride === null}
          onPress={() => handleUpdateSubGroupSizeOverride(null)}
          subText={getPreviewIntervalText(null)}
        />
        <PositionChip
          label="1 Sub"
          isActive={matchConfig.subGroupSizeOverride === 1}
          onPress={() => handleUpdateSubGroupSizeOverride(1)}
          subText={getPreviewIntervalText(1)}
        />
        <PositionChip
          label="Pairs (2)"
          isActive={matchConfig.subGroupSizeOverride === 2}
          onPress={() => handleUpdateSubGroupSizeOverride(2)}
          subText={getPreviewIntervalText(2)}
        />
        <PositionChip
          label="Trios (3)"
          isActive={matchConfig.subGroupSizeOverride === 3}
          onPress={() => handleUpdateSubGroupSizeOverride(3)}
          subText={getPreviewIntervalText(3)}
        />
        <PositionChip
          label="Quads (4)"
          isActive={matchConfig.subGroupSizeOverride === 4}
          onPress={() => handleUpdateSubGroupSizeOverride(4)}
          subText={getPreviewIntervalText(4)}
        />
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity onPress={() => setSettingsVisible(false)}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyBtn} onPress={handleSaveSettings}>
          <Text style={styles.submitBtnText}>Save Parameters</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  settingsDropdown: {
    backgroundColor: "#0F172A",
    padding: 14,
    borderRadius: 8,
    margin: 8,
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
  inputRow: { flexDirection: "row", gap: 8, marginBottom: 10, marginTop: 8 },
  input: {
    backgroundColor: "#1E293B",
    color: "#F8FAFC",
    padding: 10,
    borderRadius: 6,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#334155",
  },
  positionSelectorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 6,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
  },
  cancelText: { color: "#EF4444", fontSize: 12, fontWeight: "600" },
  applyBtn: {
    backgroundColor: "#0284C7",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: "center",
  },
  submitBtnText: { color: "#F8FAFC", fontSize: 13, fontWeight: "700" },
});
