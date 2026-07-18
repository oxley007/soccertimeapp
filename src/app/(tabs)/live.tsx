import { useEffect, useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LiveMatchHeader } from "../../components/live/LiveMatchHeader";
import { NextSubBanner } from "../../components/live/NextSubBanner";
import { TacticalMatchPitch } from "../../components/live/TacticalMatchPitch";
import { MonetisationStoreModal } from "../../components/ui/MonetisationStoreModal";
import { TokenWalletWidget } from "../../components/ui/TokenWalletWidget";
import { analyticsService } from "../../services/analytics";
import { auth } from "../../services/firebase"; //
import { usePlayerStore } from "../../store/usePlayerStore";

export default function LiveMatchCenterScreen() {
  const teams = usePlayerStore((state) => state.teams);
  const currentTeamId = usePlayerStore((state) => state.currentTeamId);
  const allPlayers = usePlayerStore((state) => state.players);
  const matchConfig = usePlayerStore((state) => state.matchConfig);
  const liveMatch = usePlayerStore((state) => state.liveMatch);

  // Monetisation UI Local Visibility States
  const [storeVisible, setStoreVisible] = useState(false);
  const [isHardStop, setIsHardStop] = useState(false);

  // --- ➕ New Post-Game Handover Visibility Local States ---
  const [summaryVisible, setSummaryVisible] = useState(false);

  useEffect(() => {
    analyticsService.trackEvent("SCREEN_VIEW", {
      screenName: "live_match_center",
    });
  }, []);

  const tickLiveMatchClock = usePlayerStore(
    (state) => state.tickLiveMatchClock,
  );
  const startLiveMatchClock = usePlayerStore(
    (state) => state.startLiveMatchClock,
  );
  const pauseLiveMatchClock = usePlayerStore(
    (state) => state.pauseLiveMatchClock,
  );
  const assignPlayerToCoordinate = usePlayerStore(
    (state) => state.assignPlayerToCoordinate,
  );
  const updatePlayer = usePlayerStore((state) => state.updatePlayer);

  // --- ➕ Bind our new match completion action store actuators ---
  const completeMatchAndHandover = usePlayerStore(
    (state) => state.completeMatchAndHandover,
  );

  const activeTeamPlayers = useMemo(
    () => allPlayers.filter((p) => p.teamId === currentTeamId),
    [allPlayers, currentTeamId],
  );
  const onFieldPlayers = useMemo(
    () => activeTeamPlayers.filter((p) => p.currentStatus === "onField"),
    [activeTeamPlayers],
  );
  const subPlayers = useMemo(
    () => activeTeamPlayers.filter((p) => p.currentStatus === "sub"),
    [activeTeamPlayers],
  );
  const activeTeamName = useMemo(
    () => teams.find((t) => t.id === currentTeamId)?.name || "Active Squad",
    [teams, currentTeamId],
  );

  const targetPlaytime = usePlayerStore((state) =>
    state.calculateTargetPlaytime(),
  );
  const rotationInterval = usePlayerStore((state) =>
    state.calculateRotationInterval(),
  );

  // --- ➕ Compute if match timer is technically fully completed ---
  const isMatchTimerFinished = useMemo(() => {
    const totalTargetSeconds = matchConfig.matchDuration * 60;
    return liveMatch.elapsedSeconds >= totalTargetSeconds;
  }, [liveMatch.elapsedSeconds, matchConfig.matchDuration]);

  // Background Clock Effect Listener Loop
  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    // 1️⃣ Strict Intercept: If the match timer is completely finished, do not spawn ticks and pause state
    if (isMatchTimerFinished) {
      if (liveMatch.isActive) {
        pauseLiveMatchClock(); // Freezes state indicators instantly
      }
      return; // Exit loop execution early
    }

    // 2️⃣ Standard Active Tick Running Conditions
    if (liveMatch.isActive || liveMatch.intermissionActive) {
      intervalId = setInterval(() => {
        const { requestVibration } = tickLiveMatchClock(1);
        if (requestVibration) {
          Vibration.vibrate([0, 500, 200, 500]);
        }
      }, 1000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [liveMatch.isActive, liveMatch.intermissionActive, isMatchTimerFinished]); // 👈 Added dependency listener

  const handleTogglePlayPause = () => {
    if (liveMatch.isActive) {
      pauseLiveMatchClock();
    } else {
      startLiveMatchClock();
    }
  };

  const handleOpenStandardStore = () => {
    setIsHardStop(false);
    setStoreVisible(true);
  };

  // --- ➕ Handles primary finish tap, triggers telemetry, opens sheet ---
  const handleTriggerMatchCompletionFlow = () => {
    // Fallback ID structure generated just in case they click complete before ever tapping start game
    const stableMatchId =
      liveMatch.activeMatchId || `match-fallback-${Date.now()}`;

    analyticsService.trackEvent("MATCH_COMPLETED", {
      matchId: stableMatchId,
      totalDurationMinutes: matchConfig.matchDuration,
      playerCount: activeTeamPlayers.length,
      timestamp: Date.now(),
    });
    setSummaryVisible(true);
  };

  // --- Finalizes store state modifications and archives to cloud backend ---
  const handleFinalizeAndResetPlayground = async () => {
    const stableMatchId =
      liveMatch.activeMatchId || `match-fallback-${Date.now()}`;

    // 1️⃣ Automatically hide the performance breakdown modal sheet
    setSummaryVisible(false);

    // 2️⃣ Pull the real user ID from the active Firebase session configuration
    // (Resolves to a real alphanumeric string if logged in, or "" if offline/guest)
    const currentAuthUserId = auth.currentUser?.uid || "";

    // 3️⃣ Dispatch store action: runs local reset + cloud sync batch transactional call
    await completeMatchAndHandover(currentAuthUserId, stableMatchId);
  };

  return (
    <SafeAreaView style={styles.container}>
      {currentTeamId === null ? (
        <View style={styles.centeredContainer}>
          <Text style={styles.warningText}>No Active Team Selected</Text>
          <Text style={styles.subWarningText}>
            Please visit the Setup Roster tab first to select or configure a
            squad.
          </Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.walletHeaderStickyRow}>
            <TokenWalletWidget onOpenStore={handleOpenStandardStore} />
          </View>

          {/* ➕ SR-1: Contextual floating primary action control footer bar */}
          {isMatchTimerFinished && (
            <TouchableOpacity
              style={styles.finishGamePrimaryCTA}
              onPress={handleTriggerMatchCompletionFlow}
              activeOpacity={0.85}
            >
              <Text style={styles.finishGameCTAText}>
                🏁 FINISH GAME & VIEW STATS
              </Text>
            </TouchableOpacity>
          )}

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
            showsVerticalScrollIndicator={true}
          >
            <LiveMatchHeader
              teamName={activeTeamName}
              matchConfig={matchConfig}
              liveMatch={liveMatch}
              targetPlaytime={targetPlaytime}
              rotationInterval={rotationInterval}
              onTogglePlayPause={handleTogglePlayPause}
            />
            <TacticalMatchPitch
              onFieldPlayers={onFieldPlayers}
              subPlayers={subPlayers}
              onAssignPlayer={assignPlayerToCoordinate}
              onUpdatePlayerProfile={updatePlayer}
            />
            <NextSubBanner
              onTriggerHardStop={() => {
                setIsHardStop(true);
                setStoreVisible(true);
              }}
            />
          </ScrollView>

          <MonetisationStoreModal
            visible={storeVisible}
            onClose={() => setStoreVisible(false)}
            isHardStop={isHardStop}
          />

          {/* ➕ SR-3: Post-Game Performance Summary Modal Container Dashboard */}
          <Modal
            visible={summaryVisible}
            animationType="slide"
            transparent={true}
          >
            <View style={styles.modalBlurOverlayContainer}>
              <View style={styles.summaryDashboardCard}>
                <Text style={styles.summaryModalTitle}>
                  Post-Game Performance Summary
                </Text>
                <Text style={styles.summaryModalSubTitle}>
                  Individual Minutes Played & Positions Breakdown
                </Text>

                <ScrollView style={styles.summaryStatsListScroll}>
                  {activeTeamPlayers.map((player) => (
                    <View key={player.id} style={styles.playerStatSummaryRow}>
                      <View>
                        <Text style={styles.playerNameLabel}>
                          #{player.jerseyNumber} {player.name}
                        </Text>
                        <Text style={styles.positionBreakdownText}>
                          {player.currentMatchPositionRecords.length > 0
                            ? player.currentMatchPositionRecords
                                .map(
                                  (r) => `${r.position} (${r.minutesPlayed}m)`,
                                )
                                .join(", ")
                            : "No active field positions logged"}
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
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
                  onPress={handleFinalizeAndResetPlayground}
                >
                  <Text style={styles.doneBtnText}>
                    Done & Reset Playground
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  walletHeaderStickyRow: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    backgroundColor: "#0F172A",
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  warningText: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  subWarningText: {
    color: "#94A3B8",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  // --- SR-1: Contextual Floating Primary Action Control ---
  finishGamePrimaryCTA: {
    backgroundColor: "#10B981",
    paddingVertical: 14,
    marginHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#34D399",
  },
  finishGameCTAText: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  // --- SR-3: Post-Game Performance Summary Modal Container Dashboard ---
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
    marginBottom: 16,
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
