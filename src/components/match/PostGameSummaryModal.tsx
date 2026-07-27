import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hook weight
import { StyleSheet } from "react-native-unistyles";
import { usePlayerStore } from "../../store/usePlayerStore";
import { Player } from "../../types/player";

interface PostGameSummaryModalProps {
  visible: boolean;
  activeTeamPlayers: Player[];
  onFinalizeHandover: () => void;
}

export function PostGameSummaryModal({
  visible,
  activeTeamPlayers,
  onFinalizeHandover,
}: PostGameSummaryModalProps) {
  const homeScore = usePlayerStore((state) => state.liveMatch.homeScore ?? 0);
  const awayScore = usePlayerStore((state) => state.liveMatch.awayScore ?? 0);
  const teams = usePlayerStore((state) => state.teams);
  const currentTeamId = usePlayerStore((state) => state.currentTeamId);

  const activeTeamName =
    teams.find((t) => t.id === currentTeamId)?.name || "Home";
  const homeInitials = activeTeamName.substring(0, 3).toUpperCase();
  const awayInitials = "OPP";

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalBlurOverlayContainer}>
        <View style={styles.summaryDashboardCard}>
          <Text style={styles.summaryModalTitle}>
            Post-Game Performance Summary
          </Text>
          <Text style={styles.summaryModalSubTitle}>
            Individual Minutes Played & Positions Breakdown
          </Text>

          <View style={styles.finalScoreContainer}>
            <Text style={styles.finalScoreHeading}>FINAL SCORE</Text>
            <View style={styles.finalScoreRow}>
              <View style={styles.finalScoreBadge}>
                <Text style={styles.finalScoreText}>
                  {homeInitials} {homeScore} - {awayScore} {awayInitials}
                </Text>
              </View>
            </View>
          </View>

          <ScrollView style={styles.summaryStatsListScroll}>
            {activeTeamPlayers.map((player) => (
              <View key={player.id} style={styles.playerStatSummaryRow}>
                <View style={styles.leftLabelColumn}>
                  <Text style={styles.playerNameLabel}>
                    #{player.jerseyNumber} {player.name}
                  </Text>
                  <Text style={styles.positionBreakdownText}>
                    {player.currentMatchPositionRecords.length > 0
                      ? player.currentMatchPositionRecords
                          .map((r) => `${r.position} (${r.minutesPlayed}m)`)
                          .join(", ")
                      : "No active field positions logged"}
                  </Text>
                </View>
                <View style={styles.rightMetricsColumn}>
                  <Text style={styles.minutesTotalLabel}>
                    {player.currentMatchOnFieldMinutes}{" "}
                    <Text style={styles.minUnit}>mins on pitch</Text>
                  </Text>
                  <Text style={styles.subMinutesTotalLabel}>
                    {player.currentMatchAsSubMinutes}m bench
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={styles.doneResetPlaygroundBtn}
            onPress={onFinalizeHandover}
            activeOpacity={0.8}
          >
            <Text style={styles.doneBtnText}>
              Done & Reset Player Positions
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// 🦄 Ensure this is the ONLY "const styles" block remaining at the bottom of the file:
const styles = StyleSheet.create((theme) => ({
  modalBlurOverlayContainer: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  summaryDashboardCard: {
    backgroundColor: theme.colors.surface, // Deep Space Surface: #131b2e
    width: "100%",
    maxHeight: "80%",
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.colors.border, // Structural Bright Border: #31394d
  },
  summaryModalTitle: {
    color: theme.colors.textPrimary, // #FFFFFF High Contrast
    fontSize: 18,
    fontWeight: "800",
  },
  summaryModalSubTitle: {
    color: theme.colors.textSecondary, // Muted Slate Configuration: #94A3B8
    fontSize: 11,
    marginTop: 2,
    marginBottom: 12,
  },
  finalScoreContainer: {
    backgroundColor: "#060e20", // brand-input dark canvas background
    borderWidth: 1,
    borderColor: theme.colors.border, // #31394d
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  finalScoreHeading: {
    color: "#64748B",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 4,
  },
  finalScoreRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  finalScoreBadge: {
    backgroundColor: theme.colors.surface, // #131b2e Card
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#475569",
  },
  finalScoreText: {
    color: theme.colors.primaryActionBlue, // High-Contrast Glowing Volt Accent: #d7ff00
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  summaryStatsListScroll: {
    flexGrow: 0,
    marginBottom: 16,
  },
  playerStatSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: theme.colors.border, // #31394d
  },
  leftLabelColumn: {
    flex: 1,
    paddingRight: 12,
  },
  playerNameLabel: {
    color: theme.colors.textPrimary, // #FFFFFF High Contrast
    fontSize: 14,
    fontWeight: "700",
  },
  positionBreakdownText: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 2,
  },
  rightMetricsColumn: {
    alignItems: "flex-end",
  },
  minutesTotalLabel: {
    color: theme.colors.accentLightBlue, // Vivid Neon Action Green Match Tracker: #39FF14
    fontSize: 14,
    fontWeight: "800",
  },
  minUnit: {
    fontSize: 11,
    color: theme.colors.textSecondary, // #94A3B8
    fontWeight: "400",
  },
  subMinutesTotalLabel: {
    color: "#64748B",
    fontSize: 11,
  },
  doneResetPlaygroundBtn: {
    backgroundColor: theme.colors.accentLightBlue, // Neon Green Action Trigger
    paddingVertical: 12,
    borderRadius: 4, // Unified custom token layout
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  doneBtnText: {
    color: theme.colors.background, // High-contrast deep navy text override: #0b1326
    fontSize: 14,
    fontWeight: "700",
  },
}));
