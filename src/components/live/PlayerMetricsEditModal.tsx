import * as SQLite from "expo-sqlite";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hooks
import { StyleSheet } from "react-native-unistyles";
import {
  FootballPosition,
  HistoricalPlayerMatchStats,
  Player,
} from "../../types/player";
import { calculateChartSegments } from "../../utils/statsHelpers";
import { PositionChip } from "../ui/PositionChip";

interface ModalPanelProps {
  player: Player;
  visible: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
}

export function PlayerMetricsEditModal({
  player,
  visible,
  onClose,
  onSave,
}: ModalPanelProps) {
  const [name, setName] = useState(player.name);
  const [jersey, setJersey] = useState(player.jerseyNumber);
  const [selectedPositions, setSelectedPositions] = useState<
    FootballPosition[]
  >([]);
  const [preferredRole, setPreferredRole] = useState<FootballPosition | null>(
    player.primaryPosition,
  );

  const [sqliteHistory, setSqliteHistory] = useState<
    HistoricalPlayerMatchStats[]
  >([]);

  const positionsList: FootballPosition[] = [
    "Goalie",
    "Defender",
    "Midfielder",
    "Forward",
  ];

  useEffect(() => {
    let isMounted = true;

    setName(player.name);
    setJersey(player.jerseyNumber);
    setPreferredRole(player.primaryPosition);

    const combined: FootballPosition[] = [];
    if (player.primaryPosition) combined.push(player.primaryPosition);
    (player.secondaryPositions || []).forEach((pos) => {
      if (!combined.includes(pos)) combined.push(pos);
    });
    setSelectedPositions(combined);

    const targetPlayerId = player.id;

    async function fetchHistoricalRecordsAsync() {
      if (!visible || !targetPlayerId) return;

      try {
        const asyncDb = await SQLite.openDatabaseAsync("team_stats.db");
        const rows = await asyncDb.getAllAsync<any>(
          "SELECT id, matchId, totalTimeOnField, totalTimeAsSub, positionBreakdown FROM player_match_history WHERE playerId = ? ORDER BY id DESC",
          [targetPlayerId],
        );

        if (!isMounted) return;

        const parsedHistory: HistoricalPlayerMatchStats[] = rows.map(
          (row: any) => ({
            matchId: row.matchId,
            totalTimeOnField: row.totalTimeOnField,
            totalTimeAsSub: row.totalTimeAsSub,
            positionBreakdown: row.positionBreakdown
              ? JSON.parse(row.positionBreakdown)
              : [],
          }),
        );

        setSqliteHistory(parsedHistory);
      } catch (error) {
        console.error(
          "Failed fetching modal stats from SQLite database:",
          error,
        );
      }
    }

    fetchHistoricalRecordsAsync();

    return () => {
      isMounted = false;
    };
  }, [player, visible]);

  const chartSegments = React.useMemo(() => {
    return calculateChartSegments(sqliteHistory);
  }, [sqliteHistory]);

  const handleTogglePosition = (pos: FootballPosition) => {
    if (selectedPositions.includes(pos)) {
      setSelectedPositions(selectedPositions.filter((p) => p !== pos));
      if (preferredRole === pos) setPreferredRole(null);
    } else {
      setSelectedPositions([...selectedPositions, pos]);
    }
  };

  const handleFormSubmit = () => {
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a valid player name.");
      return;
    }
    if (selectedPositions.length === 0) {
      Alert.alert("Position Required", "Please select at least one zone.");
      return;
    }
    const secondary = selectedPositions.filter((p) => p !== preferredRole);
    onSave({
      name: name.trim(),
      jerseyNumber: jersey,
      primaryPosition: preferredRole,
      secondaryPositions: secondary,
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={modalStyles.modalBlurOverlayContainer}>
        <View style={modalStyles.modalContentCard}>
          <Text style={modalStyles.modalHeaderTitle}>
            🪪 Lifetime Season Profile
          </Text>

          <Text style={modalStyles.metricLabel}>
            Season Playtime Breakdown Ratio:
          </Text>
          <View style={modalStyles.chartTrackBar}>
            {chartSegments.map((seg, idx) => (
              <View
                key={idx}
                style={modalStyles.chartSegmentFill(seg.percentage, seg.color)}
              >
                {seg.percentage > 12 && (
                  <Text style={modalStyles.chartBarText}>
                    {seg.percentage}%
                  </Text>
                )}
              </View>
            ))}
          </View>

          <View style={modalStyles.chartLegendRow}>
            {chartSegments.map((seg, idx) => (
              <View key={idx} style={modalStyles.legendItem}>
                <View style={modalStyles.legendDot(seg.color)} />
                <Text style={modalStyles.legendText}>
                  {seg.label} ({seg.percentage}%)
                </Text>
              </View>
            ))}
          </View>

          <View style={modalStyles.inputRow}>
            <TextInput
              style={modalStyles.nameInput}
              placeholder="Name"
              value={name}
              onChangeText={setName}
              placeholderTextColor="#64748B"
            />
            <TextInput
              style={modalStyles.jerseyInput}
              placeholder="No."
              value={jersey}
              onChangeText={setJersey}
              placeholderTextColor="#64748B"
              keyboardType="numeric"
            />
          </View>

          <Text style={modalStyles.metricLabel}>Assigned Position Zones:</Text>
          <View style={modalStyles.positionSelectorRow}>
            {positionsList.map((pos) => (
              <PositionChip
                key={pos}
                label={pos}
                isActive={selectedPositions.includes(pos)}
                onPress={() => handleTogglePosition(pos)}
              />
            ))}
          </View>

          <Text style={modalStyles.metricLabel}>Preferred Core Role:</Text>
          <View style={modalStyles.positionSelectorRow}>
            {positionsList.map((pos) => {
              const isAvailable = selectedPositions.includes(pos);
              const isPreferred = preferredRole === pos;
              return (
                <PositionChip
                  key={pos}
                  label={pos}
                  isActive={isPreferred}
                  isPreferred={isPreferred}
                  isDisabled={!isAvailable}
                  onPress={() =>
                    setPreferredRole(preferredRole === pos ? null : pos)
                  }
                />
              );
            })}
          </View>
          {/* --- INTERACTION CONTROL SELECTION --- */}
          <View style={modalStyles.btnActionContainer}>
            <TouchableOpacity
              style={modalStyles.cancelBtn}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={modalStyles.btnText}>Dismiss</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={modalStyles.saveBtn}
              onPress={handleFormSubmit}
              activeOpacity={0.7}
            >
              <Text style={modalStyles.btnText}>Save Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// =======================================================
// 🦄 UPDATED PRODUCTION UNISTYLES V3 STYLESHEET REGISTRY
// =======================================================
const modalStyles = StyleSheet.create((theme) => ({
  modalBlurOverlayContainer: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContentCard: {
    width: "100%",
    backgroundColor: theme.colors.surface, // Deep Space Surface: #131b2e
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border, // Bright Structural Border: #31394d
  },
  modalHeaderTitle: {
    color: theme.colors.textPrimary, // #FFFFFF High Contrast
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 14,
    textAlign: "center",
  },
  metricLabel: {
    color: theme.colors.textSecondary, // Muted Slate Text: #94A3B8
    fontSize: 12,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    marginVertical: 10,
  },
  nameInput: {
    flex: 3,
    backgroundColor: "#060e20", // brand-input dark canvas background
    color: theme.colors.textPrimary,
    padding: 12,
    borderRadius: 4, // Aligned with 'rounded-custom' token rule
    fontSize: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  jerseyInput: {
    flex: 1,
    textAlign: "center",
    backgroundColor: "#060e20",
    color: theme.colors.textPrimary,
    padding: 12,
    borderRadius: 4,
    fontSize: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  positionSelectorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
    marginVertical: 4,
  },
  chartTrackBar: {
    height: 26,
    width: "100%",
    backgroundColor: "#060e20",
    borderRadius: 6,
    flexDirection: "row",
    overflow: "hidden",
    marginVertical: 4,
  },
  // ⚡ Pure C++ Dynamic Selector arguments for direct compilation tracking lookup
  chartSegmentFill: (percentage: number, color: string) => ({
    width: `${percentage}%`,
    backgroundColor: color,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  }),
  chartBarText: {
    color: "#0b1326", // Deep space navy contrast text label override
    fontSize: 10,
    fontWeight: "bold",
  },
  chartLegendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
    justifyContent: "center",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: (color: string) => ({
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: color,
  }),
  legendText: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "500",
  },
  btnActionContainer: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  cancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 4, // 'rounded-custom' layout rule
    alignItems: "center",
    backgroundColor: "#475569",
  },
  saveBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 4,
    alignItems: "center",
    backgroundColor: theme.colors.accentLightBlue, // Vibrant Neon Green Action Trigger: #39FF14
  },
  btnText: {
    color: "#333",
    fontSize: 14,
    fontWeight: "700",
  },
}));
