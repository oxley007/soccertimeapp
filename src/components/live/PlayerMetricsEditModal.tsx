import * as SQLite from "expo-sqlite"; // 👈 1. Import SQLite
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  FootballPosition,
  HistoricalPlayerMatchStats,
  Player,
} from "../../types/player";
import { calculateChartSegments } from "../../utils/statsHelpers"; // 👈 2. Import shared chart engine
import { PositionChip } from "../ui/PositionChip";

// ❌ REMOVED CRASHING SYNCHRONOUS GLOBAL CONNECTION OUT OF THE ROOT LEVEL:
// const db = SQLite.openDatabaseSync("team_stats.db");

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

  // 🎒 4. Local state array for historical storage data
  const [sqliteHistory, setSqliteHistory] = useState<
    HistoricalPlayerMatchStats[]
  >([]);

  const positionsList: FootballPosition[] = [
    "Goalie",
    "Defender",
    "Midfielder",
    "Forward",
  ];

  // Sync basic profile attributes and fetch history from phone storage when modal appears
  useEffect(() => {
    let isMounted = true;

    // 1️⃣ Handle immediate metadata assignment instantly
    setName(player.name);
    setJersey(player.jerseyNumber);
    setPreferredRole(player.primaryPosition);

    const combined: FootballPosition[] = [];
    if (player.primaryPosition) combined.push(player.primaryPosition);
    (player.secondaryPositions || []).forEach((pos) => {
      if (!combined.includes(pos)) combined.push(pos);
    });
    setSelectedPositions(combined);

    // 💡 Capture player.id in a local, guaranteed reference pointer to bypass TypeScript undefined warning limits
    const targetPlayerId = player.id;

    // 2️⃣ 🚀 DEFENSIVE ASYNC ISOLATOR: Execute SQLite records lookup on a non-blocking background promise thread
    async function fetchHistoricalRecordsAsync() {
      if (!visible || !targetPlayerId) return;

      try {
        // Safe asynchronous database reference accessor invocation
        const asyncDb = await SQLite.openDatabaseAsync("team_stats.db");

        // Swapped getAllSync -> getAllAsync to keep Hermes bytecode execution completely stable
        // Explicitly listed keys to optimize parsing performance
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

  // 📈 6. Compute charts using the shared external module pointed at sqlite data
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
                style={{
                  width: `${seg.percentage}%`,
                  backgroundColor: seg.color,
                  height: "100%",
                  justifyContent: "center",
                  alignItems: "center",
                }}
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
                <View
                  style={[
                    modalStyles.legendDot,
                    { backgroundColor: seg.color },
                  ]}
                />
                <Text style={modalStyles.legendText}>
                  {seg.label} ({seg.percentage}%)
                </Text>
              </View>
            ))}
          </View>

          <View style={modalStyles.inputRow}>
            <TextInput
              style={[modalStyles.input, { flex: 3 }]}
              placeholder="Name"
              value={name}
              onChangeText={setName}
              placeholderTextColor="#64748B"
            />
            <TextInput
              style={[modalStyles.input, { flex: 1, textAlign: "center" }]}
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

          <View style={modalStyles.btnActionContainer}>
            <TouchableOpacity
              style={[modalStyles.dialogBtn, { backgroundColor: "#475569" }]}
              onPress={onClose}
            >
              <Text style={modalStyles.btnText}>Dismiss</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[modalStyles.dialogBtn, { backgroundColor: "#0284C7" }]}
              onPress={handleFormSubmit}
            >
              <Text style={modalStyles.btnText}>Save Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  modalBlurOverlayContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalHeaderTitle: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 14,
    textAlign: "center",
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 6,
  },
  inputRow: { flexDirection: "row", gap: 8, marginVertical: 10 },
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
    marginVertical: 4,
  },
  btnActionContainer: { flexDirection: "row", gap: 8, marginTop: 18 },
  dialogBtn: { flex: 1, padding: 14, borderRadius: 6, alignItems: "center" },
  btnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  chartTrackBar: {
    height: 26,
    width: "100%",
    backgroundColor: "#0F172A",
    borderRadius: 6,
    flexDirection: "row",
    overflow: "hidden",
    marginVertical: 4,
  },
  chartBarText: { color: "#fff", fontSize: 10, fontWeight: "bold" },
  chartLegendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
    justifyContent: "center",
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: "#64748B", fontSize: 10, fontWeight: "500" },
  modalContentCard: {
    width: "100%",
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#334155",
  },
});
