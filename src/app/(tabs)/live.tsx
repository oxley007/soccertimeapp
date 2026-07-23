import { useEffect, useMemo, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GlobalAuthSheet } from "../../components/auth/GlobalAuthSheet";
import { LiveMatchHeader } from "../../components/live/LiveMatchHeader";
import { LiveMatchNextSubPanel } from "../../components/live/LiveMatchNextSubPanel";
import { TacticalMatchPitch } from "../../components/live/TacticalMatchPitch";
import { PostGameSummaryModal } from "../../components/match/PostGameSummaryModal";
import { MonetisationStoreModal } from "../../components/ui/MonetisationStoreModal";
import { TokenWalletWidget } from "../../components/ui/TokenWalletWidget";
import { useLiveMatchTimer } from "../../hooks/useLiveMatchTimer";
import { analyticsService } from "../../services/analytics";
import { auth } from "../../services/firebase";
import { usePlayerStore } from "../../store/usePlayerStore";
import { bannerInteractionEmitter } from "../../utils/bannerInteractionEmitter";

export default function LiveMatchCenterScreen() {
  const teams = usePlayerStore((state) => state.teams);
  const currentTeamId = usePlayerStore((state) => state.currentTeamId);
  const allPlayers = usePlayerStore((state) => state.players);
  const matchConfig = usePlayerStore((state) => state.matchConfig);
  const liveMatch = usePlayerStore((state) => state.liveMatch);

  const [storeVisible, setStoreVisible] = useState(false);
  const [isHardStop, setIsHardStop] = useState(false);
  const [summaryVisible, setSummaryVisible] = useState(false);
  const [authSheetVisible, setAuthSheetVisible] = useState(false);

  // Extract isolated master clock interval management hook
  const { isMatchTimerFinished } = useLiveMatchTimer();

  const mainScrollViewRef = useRef<ScrollView>(null);
  const subBannerRef = useRef<{ triggerReveal: () => void }>(null);

  useEffect(() => {
    analyticsService.trackEvent("SCREEN_VIEW", {
      screenName: "live_match_center",
    });
  }, []);

  useEffect(() => {
    const unsubscribe = bannerInteractionEmitter.subscribe(() => {
      if (subBannerRef.current) {
        subBannerRef.current.triggerReveal();

        // 🚀 PERFORMANT NATIVE AUTO-SCROLL
        // Wrapped in a zero-ms timeout to allow the panel layout calculations to render
        // a boundary box before calculating the scroll depth.
        setTimeout(() => {
          mainScrollViewRef.current?.scrollToEnd({ animated: true });
        }, 60);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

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
  const completeMatchAndHandover = usePlayerStore(
    (state) => state.completeMatchAndHandover,
  );

  const activeTeamPlayers = useMemo(
    // Fix Defect 3: Force attendance filter flag to isolate active match rosters
    () =>
      allPlayers.filter(
        (p) => p.teamId === currentTeamId && p.isAttending === true,
      ),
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

  const handleTriggerMatchCompletionFlow = () => {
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

  const handleFinalizeAndResetPlayground = async () => {
    setSummaryVisible(false);
    const currentUserId = auth.currentUser?.uid || "";

    if (currentUserId) {
      const stableMatchId =
        liveMatch.activeMatchId || `match-fallback-${Date.now()}`;
      await completeMatchAndHandover(currentUserId, stableMatchId);
    } else {
      setAuthSheetVisible(true);
    }
  };

  const handleAuthGateSuccess = async (newUserId: string) => {
    setAuthSheetVisible(false);
    const stableMatchId =
      liveMatch.activeMatchId || `match-fallback-${Date.now()}`;
    await completeMatchAndHandover(newUserId, stableMatchId);
  };

  const handleAuthGateGuestBypass = async () => {
    setAuthSheetVisible(false);
    const stableMatchId =
      liveMatch.activeMatchId || `match-fallback-${Date.now()}`;
    await completeMatchAndHandover("", stableMatchId);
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

          {/* 3️⃣ Bind the layout reference pointer handle here */}
          <ScrollView
            ref={mainScrollViewRef}
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 130 }}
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

            <LiveMatchNextSubPanel
              ref={subBannerRef}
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

          <PostGameSummaryModal
            visible={summaryVisible}
            activeTeamPlayers={activeTeamPlayers}
            onFinalizeHandover={handleFinalizeAndResetPlayground}
          />

          <GlobalAuthSheet
            visible={authSheetVisible}
            promptMessage="Do you want to save player data to the cloud? Please login."
            onClose={() => setAuthSheetVisible(false)}
            onAuthSuccess={handleAuthGateSuccess}
            onGuestBypass={handleAuthGateGuestBypass}
          />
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
});
