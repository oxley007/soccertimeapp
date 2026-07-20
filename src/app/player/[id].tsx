import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { PositionChip } from "../../components/ui/PositionChip";
import { usePlayerStore } from "../../store/usePlayerStore";
import { FootballPosition } from "../../types/player";

export default function PlayerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const store = usePlayerStore();

  const player = store.players.find((p) => p.id === id);

  // 1️⃣ CORE FORM CONTROLLER HOOK STATES
  const [name, setName] = useState("");
  const [jersey, setJersey] = useState("");
  const [selectedPositions, setSelectedPositions] = useState<
    FootballPosition[]
  >([]);
  const [preferredRole, setPreferredRole] = useState<FootballPosition | null>(
    null,
  );

  useEffect(() => {
    if (player) {
      setName(player.name);
      setJersey(player.jerseyNumber);
      setPreferredRole(player.primaryPosition);

      const combined: FootballPosition[] = [];
      if (player.primaryPosition) combined.push(player.primaryPosition);
      (player.secondaryPositions || []).forEach((pos) => {
        if (!combined.includes(pos)) combined.push(pos);
      });
      setSelectedPositions(combined);
    }
  }, [player]);

  if (!player) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Player profile data not found.</Text>
      </View>
    );
  }

  const positionsList: FootballPosition[] = [
    "Goalie",
    "Defender",
    "Midfielder",
    "Forward",
  ];

  // 📊 HISTORICAL METRICS SUMMATION ENGINE
  const totalMatchesCount = player.historicalStats?.length || 0;

  const totalMinutesPlayed = (player.historicalStats || []).reduce(
    (accum, match) => accum + (match.totalTimeOnField || 0),
    0,
  );

  const totalMinutesAsSub = (player.historicalStats || []).reduce(
    (accum, match) => accum + (match.totalTimeAsSub || 0),
    0,
  );

  // 📈 LIFETIME SEASON CHART DISTRIBUTION
  const chartSegments = (() => {
    const historicalData = player.historicalStats || [];

    const historicalPositionMinutesMap: Record<FootballPosition, number> = {
      Goalie: 0,
      Defender: 0,
      Midfielder: 0,
      Forward: 0,
    };

    historicalData.forEach((match) => {
      if (match.positionBreakdown) {
        match.positionBreakdown.forEach((record) => {
          if (historicalPositionMinutesMap[record.position] !== undefined) {
            historicalPositionMinutesMap[record.position] +=
              record.minutesPlayed || 0;
          }
        });
      }
    });

    const totalSeasonTime = totalMinutesPlayed + totalMinutesAsSub;
    if (totalSeasonTime === 0) {
      return [{ label: "No Stats", percentage: 100, color: "#475569" }];
    }

    const distributions: {
      label: string;
      percentage: number;
      color: string;
    }[] = [];
    const colorsMap: Record<FootballPosition, string> = {
      Forward: "#EF4444",
      Midfielder: "#3B82F6",
      Defender: "#10B981",
      Goalie: "#F59E0B",
    };

    positionsList.forEach((pos) => {
      const mins = historicalPositionMinutesMap[pos];
      if (mins > 0) {
        const pct = Math.round((mins / totalSeasonTime) * 100);
        if (pct > 0) {
          distributions.push({
            label: pos.substring(0, 3).toUpperCase(),
            percentage: pct,
            color: colorsMap[pos],
          });
        }
      }
    });

    if (totalMinutesAsSub > 0) {
      const subPct = Math.round((totalMinutesAsSub / totalSeasonTime) * 100);
      if (subPct > 0) {
        distributions.push({
          label: "SUB",
          percentage: subPct,
          color: "#64748B",
        });
      }
    }

    return distributions;
  })();

  // ⚡ HANDLERS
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

    store.updatePlayer(player.id, {
      name: name.trim(),
      jerseyNumber: jersey,
      primaryPosition: preferredRole,
      secondaryPositions: secondary,
    });

    router.back();
  };

  return (
    <View style={styles.container}>
      {/* --- TOP HEADER BAR --- */}
      <View style={styles.topNavigationHeaderBar}>
        <TouchableOpacity
          style={styles.backTouchTarget}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#38BDF8" />
          <Text style={styles.backButtonText}>Back to Roster</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.contentContainer}>
        {/* --- 📊 SEASON BREAKDOWN & PERFORMANCE COUNTERS --- */}
        <View style={styles.contentCardBox}>
          <Text style={styles.metricLabel}>Season Metrics Overview:</Text>

          {/* Simplified Stat Row — Only Matches Count */}
          <View style={styles.statsSummaryGridRow}>
            <View style={styles.statMiniBox}>
              <Text style={styles.statNumericValueText}>
                {totalMatchesCount}
              </Text>
              <Text style={styles.statLabelText}>Matches</Text>
            </View>
          </View>

          <Text style={styles.metricLabel}>Playtime Distribution Ratio:</Text>
          <View style={styles.chartTrackBar}>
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
                  <Text style={styles.chartBarText}>{seg.percentage}%</Text>
                )}
              </View>
            ))}
          </View>

          <View style={styles.chartLegendRow}>
            {chartSegments.map((seg, idx) => (
              <View key={idx} style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: seg.color }]}
                />
                <Text style={styles.legendText}>
                  {seg.label} ({seg.percentage}%)
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* --- ✏️ TACTICAL INDIVIDUAL EDITOR PANEL --- */}
        <View style={styles.contentCardBox}>
          <Text style={styles.metricLabel}>Identity Configurations:</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, { flex: 3 }]}
              placeholder="Player Name"
              value={name}
              onChangeText={setName}
              placeholderTextColor="#64748B"
            />
            <TextInput
              style={[styles.input, { flex: 1, textAlign: "center" }]}
              placeholder="No."
              value={jersey}
              onChangeText={setJersey}
              placeholderTextColor="#64748B"
              keyboardType="numeric"
            />
          </View>

          <Text style={styles.metricLabel}>Assigned Position Zones:</Text>
          <View style={styles.positionSelectorRow}>
            {positionsList.map((pos) => (
              <PositionChip
                key={pos}
                label={pos}
                isActive={selectedPositions.includes(pos)}
                onPress={() => handleTogglePosition(pos)}
              />
            ))}
          </View>

          <Text style={styles.metricLabel}>Preferred Core Role:</Text>
          <View style={styles.positionSelectorRow}>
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
          <View style={styles.btnActionContainer}>
            <TouchableOpacity
              style={[styles.dialogBtn, { backgroundColor: "#475569" }]}
              onPress={() => router.back()}
            >
              <Text style={styles.btnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.dialogBtn, { backgroundColor: "#0284C7" }]}
              onPress={handleFormSubmit}
            >
              <Text style={styles.btnText}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A", // Slate Dark Canvas
  },
  topNavigationHeaderBar: {
    backgroundColor: "#1E293B", // Card Surface Box
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: "#334155",
    flexDirection: "row",
    alignItems: "center",
  },
  backTouchTarget: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backButtonText: {
    color: "#38BDF8", // Accent Light Blue
    fontSize: 15,
    fontWeight: "500",
  },
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  errorText: {
    color: "#64748B",
    fontSize: 16,
    textAlign: "center",
    marginTop: 40,
  },
  contentCardBox: {
    backgroundColor: "#1E293B", // Card Surface Box
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "#293548",
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statsSummaryGridRow: {
    flexDirection: "row",
    marginBottom: 20,
  },
  statMiniBox: {
    flex: 1,
    backgroundColor: "#0F172A", // Slate Dark Canvas
    borderRadius: 6,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#1E293B",
  },
  statNumericValueText: {
    color: "#38BDF8", // Accent Light Blue
    fontSize: 18,
    fontWeight: "700",
  },
  statLabelText: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "500",
    marginTop: 2,
  },
  chartTrackBar: {
    height: 24,
    borderRadius: 6,
    overflow: "hidden",
    flexDirection: "row",
    backgroundColor: "#0F172A",
    marginBottom: 8,
  },
  chartBarText: {
    color: "#0F172A", // Slate Dark Canvas contrast
    fontSize: 10,
    fontWeight: "700",
  },
  chartLegendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: "#94A3B8",
    fontSize: 11,
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  input: {
    backgroundColor: "#0F172A",
    borderRadius: 6,
    padding: 12,
    color: "#F8FAFC",
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#334155",
  },
  positionSelectorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  btnActionContainer: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  dialogBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "600",
  },
});
