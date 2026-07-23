import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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
  // 👉 Select global match scorecard state values
  const homeScore = usePlayerStore((state) => state.liveMatch.homeScore ?? 0);
  const awayScore = usePlayerStore((state) => state.liveMatch.awayScore ?? 0);
  const teams = usePlayerStore((state) => state.teams);
  const currentTeamId = usePlayerStore((state) => state.currentTeamId);

  // 👉 Derive team name initials for crisp scoreboard presentation
  const activeTeamName =
    teams.find((t) => t.id === currentTeamId)?.name || "Home";
  const homeInitials = activeTeamName.substring(0, 3).toUpperCase();
  const awayInitials = "AVN";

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

          {/* 👉 NEW: Final Match Score Header Component View */}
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
            <Text style={styles.doneBtnText}>Done & Reset Playground</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBlurOverlayContainer: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  summaryDashboardCard: {
    backgroundColor: "#1E293B",
    width: "100%",
    maxHeight: "80%",
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: "#334155",
  },
  summaryModalTitle: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "800",
  },
  summaryModalSubTitle: {
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 2,
    marginBottom: 12,
  },
  finalScoreContainer: {
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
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
    backgroundColor: "#1E293B",
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#475569",
  },
  finalScoreText: {
    color: "#EAB308", // High-Contrast Yellow token style layout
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
    borderColor: "#334155",
  },
  leftLabelColumn: {
    flex: 1,
    paddingRight: 12,
  },
  playerNameLabel: {
    color: "#F8FAFC",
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
    color: "#38BDF8",
    fontSize: 14,
    fontWeight: "800",
  },
  minUnit: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "400",
  },
  subMinutesTotalLabel: {
    color: "#64748B",
    fontSize: 11,
  },
  doneResetPlaygroundBtn: {
    backgroundColor: "#0284C7",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  doneBtnText: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "700",
  },
});
