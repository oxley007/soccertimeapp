import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as SQLite from "expo-sqlite";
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
import {
  FootballPosition,
  HistoricalPlayerMatchStats,
} from "../../types/player";
import { calculateChartSegments } from "../../utils/statsHelpers";

// ❌ REMOVED CRASHING SYNCHRONOUS GLOBAL CONNECTION OUT OF THE ROOT:
// const db = SQLite.openDatabaseSync("team_stats.db");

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

  // 🎒 Local SQLite history array hook state
  const [sqliteHistory, setSqliteHistory] = useState<
    HistoricalPlayerMatchStats[]
  >([]);

  useEffect(() => {
    let isMounted = true;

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

      // 💡 1. Capture the ID in a stable, guaranteed local variable
      const targetPlayerId = player.id;

      // 🔄 Instantly pull player history records out from SQLite asynchronously
      async function fetchPlayerHistory() {
        try {
          // ⚡ Open connection safely via the non-blocking async method
          const db = await SQLite.openDatabaseAsync("team_stats.db");

          // 📝 Safe from undefined check errors using the local scope variable
          const rows = await db.getAllAsync<any>(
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
            "Failed fetching records from SQLite filesystem:",
            error,
          );
        }
      }

      fetchPlayerHistory();
    }

    return () => {
      isMounted = false;
    };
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
  const totalMatchesCount = sqliteHistory.length;

  // 📈 LIFETIME SEASON CHART DISTRIBUTION RATIO USING THE SHARED UTIL
  const chartSegments = calculateChartSegments(sqliteHistory);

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
