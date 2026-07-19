import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { FootballPosition, Player } from "../../types/player";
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

  const positionsList: FootballPosition[] = [
    "Goalie",
    "Defender",
    "Midfielder",
    "Forward",
  ];

  useEffect(() => {
    const combined: FootballPosition[] = [];
    if (player.primaryPosition) combined.push(player.primaryPosition);
    player.secondaryPositions.forEach((pos) => combined.push(pos));
    setSelectedPositions(combined);
  }, [player]);

  const handleTogglePosition = (pos: FootballPosition) => {
    if (selectedPositions.includes(pos)) {
      setSelectedPositions(selectedPositions.filter((p) => p !== pos));
    } else {
      setSelectedPositions([...selectedPositions, pos]);
    }
  };

  const chartSegments = React.useMemo(() => {
    const totalOnField = player.currentMatchOnFieldMinutes || 0;
    const totalAsSub = player.currentMatchAsSubMinutes || 0;
    const totalMatchTime = totalOnField + totalAsSub;

    if (totalMatchTime === 0) {
      return [{ label: "Bench/Sub", percentage: 100, color: "#475569" }];
    }

    const distributions: {
      label: string;
      percentage: number;
      color: string;
    }[] = [];
    const colorsMap: Record<string, string> = {
      Forward: "#EF4444",
      Midfielder: "#3B82F6",
      Defender: "#10B981",
      Goalie: "#F59E0B",
    };

    let accountedFieldMinutes = 0;
    player.currentMatchPositionRecords.forEach((record) => {
      const pct = Math.round((record.minutesPlayed / totalMatchTime) * 100);
      accountedFieldMinutes += record.minutesPlayed;
      if (pct > 0) {
        distributions.push({
          label: record.position.substring(0, 3),
          percentage: pct,
          color: colorsMap[record.position] || "#10B981",
        });
      }
    });

    const untrackedFieldMinutes = totalOnField - accountedFieldMinutes;
    if (untrackedFieldMinutes > 0) {
      const activeRole = player.primaryPosition || "Midfielder";
      const pct = Math.round((untrackedFieldMinutes / totalMatchTime) * 100);
      distributions.push({
        label: activeRole.substring(0, 3),
        percentage: pct,
        color: colorsMap[activeRole],
      });
    }

    if (totalAsSub > 0) {
      const subPct = Math.round((totalAsSub / totalMatchTime) * 100);
      distributions.push({
        label: "SUB",
        percentage: subPct,
        color: "#64748B",
      });
    }

    return distributions;
  }, [player]);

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
            🪪 Player Tactical Profile
          </Text>

          <Text style={modalStyles.metricLabel}>
            Match Playtime Breakdown Ratio:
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
              placeholderTextColor="#888"
            />
            <TextInput
              style={[modalStyles.input, { flex: 1, textAlign: "center" }]}
              placeholder="No."
              value={jersey}
              onChangeText={setJersey}
              placeholderTextColor="#888"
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
              style={[modalStyles.dialogBtn, { backgroundColor: "#EAB308" }]}
              onPress={handleFormSubmit}
            >
              <Text style={[modalStyles.btnText, { color: "#0F172A" }]}>
                Save Profile
              </Text>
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
  },
  modalContentCard: {
    width: Dimensions.get("window").width - 32,
    backgroundColor: "#1E293B",
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: "#334155",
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
});
