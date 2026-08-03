import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
// 🦄 Unistyles v3: Pure 1:1 Replacement of React Native's StyleSheet without hook overhead
import { StyleSheet } from "react-native-unistyles";
import { PositionChip } from "../../components/ui/PositionChip";
import { DatabaseService } from "../../services/databaseService"; // Welded into our central singleton engine
import { usePlayerStore } from "../../store/usePlayerStore";
import {
  FootballPosition,
  HistoricalPlayerMatchStats,
} from "../../types/player";
import { calculateChartSegments } from "../../utils/statsHelpers";

export default function PlayerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const store = usePlayerStore();

  const player = store.players.find((p) => p.id === id);

  const [name, setName] = useState("");
  const [jersey, setJersey] = useState("");
  const [selectedPositions, setSelectedPositions] = useState<
    FootballPosition[]
  >([]);
  const [preferredRole, setPreferredRole] = useState<FootballPosition | null>(
    null,
  );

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

      // ✅ FIX: Explicitly cast to string primitive and enforce sanitation bounds checking
      const targetPlayerId = String(player.id || "").trim();

      async function fetchPlayerHistory() {
        // ✅ DEFENSIVE GUARD: Abort execution safely if ID parameters are empty or unassigned
        if (
          !targetPlayerId ||
          targetPlayerId.length === 0 ||
          targetPlayerId === "undefined"
        ) {
          console.warn(
            "[PlayerProfile] Aborted query execution: Target Player ID is blank or invalid.",
          );
          return;
        }

        try {
          // ✅ FIX: Rerouted from raw direct call to our concurrency-safe retry manager singleton
          const rows = await DatabaseService.safeQueryAll<any>(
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

  const totalMatchesCount = sqliteHistory.length;
  const chartSegments = calculateChartSegments(sqliteHistory);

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
          <Ionicons name="arrow-back" size={22} color="#39FF14" />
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
                style={styles.chartSegmentFill(seg.percentage, seg.color)}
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
                <View style={styles.legendDot(seg.color)} />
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
              style={styles.nameInput}
              placeholder="Player Name"
              value={name}
              onChangeText={setName}
              placeholderTextColor="#64748B"
            />
            <TextInput
              style={styles.jerseyInput}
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
              style={styles.cancelBtn}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleFormSubmit}
              activeOpacity={0.7}
            >
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background, // Deep Space Navy Canvas: #0b1326
  },
  topNavigationHeaderBar: {
    backgroundColor: theme.colors.surface, // Deep Space Surface: #131b2e
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: theme.margins.md,
    borderBottomWidth: 1,
    borderColor: theme.colors.border, // Bright Structural Border: #31394d
    flexDirection: "row",
    alignItems: "center",
  },
  backTouchTarget: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backButtonText: {
    color: theme.colors.accentLightBlue, // Vibrant Neon Green Trigger: #39FF14
    fontSize: 15,
    fontWeight: "500",
  },
  contentContainer: {
    padding: theme.margins.md,
    gap: theme.margins.md,
  },
  errorText: {
    color: "#64748B",
    fontSize: 16,
    textAlign: "center",
    marginTop: 40,
  },
  contentCardBox: {
    backgroundColor: theme.colors.surface, // Deep Space Surface: #131b2e
    borderRadius: 8,
    padding: theme.margins.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  metricLabel: {
    color: theme.colors.textSecondary, // Muted Slate Configuration: #94A3B8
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
    backgroundColor: "#060e20", // Dark brand input field canvas
    borderRadius: 6,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statNumericValueText: {
    color: theme.colors.accentLightBlue, // Vibrant Neon Green: #39FF14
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
    backgroundColor: "#060e20",
    marginBottom: 8,
  },
  // ⚡ Pure C++ Argument Injection handling dynamic runtime width and color structures natively
  chartSegmentFill: (percentage: number, color: string) => ({
    width: `${percentage}%`,
    backgroundColor: color,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  }),
  chartBarText: {
    color: "#0b1326", // Deep space navy contrast overlay text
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
  legendDot: (color: string) => ({
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: color,
  }),
  legendText: {
    color: theme.colors.textSecondary,
    fontSize: 11,
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  nameInput: {
    flex: 3,
    backgroundColor: "#060e20", // Dark brand input field canvas
    borderRadius: 6,
    padding: 12,
    color: theme.colors.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  jerseyInput: {
    flex: 1,
    textAlign: "center",
    backgroundColor: "#060e20",
    borderRadius: 6,
    padding: 12,
    color: theme.colors.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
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
  cancelBtn: {
    flex: 1,
    backgroundColor: "#475569",
    paddingVertical: 12,
    borderRadius: 4, // Unified structural 'rounded-custom' custom rule
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    flex: 1,
    backgroundColor: theme.colors.accentLightBlue, // Vibrant Neon Green Action Trigger: #39FF14
    paddingVertical: 12,
    borderRadius: 4, // Unified structural 'rounded-custom' custom rule
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  saveBtnText: {
    color: theme.colors.background, // Strict deep dark navy overlap text override: #0b1326
    fontSize: 14,
    fontWeight: "600",
  },
}));
