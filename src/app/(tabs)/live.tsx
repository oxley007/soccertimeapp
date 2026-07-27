import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { GlobalAuthSheet } from "../../components/auth/GlobalAuthSheet";
import { LiveMatchHeader } from "../../components/live/LiveMatchHeader";
import { LiveMatchNextSubPanel } from "../../components/live/LiveMatchNextSubPanel";
import { TacticalMatchPitch } from "../../components/live/TacticalMatchPitch";
import { PostGameSummaryModal } from "../../components/match/PostGameSummaryModal";
import { MonetisationStoreModal } from "../../components/ui/MonetisationStoreModal";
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

  // 👉 BATTERY OPTIMIZED SCREEN KEEP-AWAKE CONTROLLER
  // Safely requests an active hardware back-light wake lock ONLY while the match clock is running.
  // Releases the lock instantly the moment the match is paused or finished.
  useEffect(() => {
    if (liveMatch.isActive) {
      activateKeepAwakeAsync();
    } else {
      deactivateKeepAwake();
    }

    // Clean up handle releases lock when user leaves the screen entirely
    return () => {
      deactivateKeepAwake();
    };
  }, [liveMatch.isActive]);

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

  // 🦄 Pure Unistyles v3 Runtime Extraction
  // Zero hooks required. Styles auto-resolve using the high-performance C++ engine rules.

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
        <View style={styles.innerWrapper}>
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
            style={styles.mainScroll}
            contentContainerStyle={styles.scrollContentContainer}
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

// =======================================================
// 🦄 UPDATED PRODUCTION UNISTYLES V3 STYLESHEET REGISTRY
// =======================================================
const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background, // Maps safely to Deep Space Navy: #0b1326
  },
  innerWrapper: {
    flex: 1,
  },
  mainScroll: {
    flex: 1,
  },
  scrollContentContainer: {
    flexGrow: 1,
    paddingBottom: 130, // Clears the custom match controller anchored at the layout bottom
  },
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: theme.margins.xl, // 32
  },
  warningText: {
    color: theme.colors.textPrimary, // #FFFFFF High Contrast
    fontSize: 18,
    fontWeight: "700",
    marginBottom: theme.margins.sm,
  },
  subWarningText: {
    color: theme.colors.textSecondary, // Muted Slate Configuration: #94A3B8
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  finishGamePrimaryCTA: {
    backgroundColor: theme.colors.accentLightBlue, // Bright Neon Green Action Trigger: #39FF14
    paddingVertical: 14,
    marginHorizontal: theme.margins.md,
    borderRadius: 4, // Aligned with the 'rounded-custom' design token rule
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#32e612", // Complementary neon green tracking borders
  },
  finishGameCTAText: {
    color: theme.colors.background, // Strict high-contrast black/navy overlap text: #0b1326
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
}));

/*
player dump

//{ 🐛 NEW: TEMPORARY HIGH-VISIBILITY TELEMETRY DUMP ROW}
<TouchableOpacity
style={styles.debugExtractionCTA}
onPress={handleDumpActiveMatchTelemetry}
activeOpacity={0.8}
>
<Text style={styles.debugCTATextAction}>
  🧪 DUMP TELEMETRY LOGS
</Text>
</TouchableOpacity>

debugExtractionCTA: {
  backgroundColor: "#1E1B4B", // Deep Midnight Indigo
  paddingVertical: 10,
  marginHorizontal: 16,
  borderRadius: 6,
  alignItems: "center",
  justifyContent: "center",
  marginTop: 4,
  marginBottom: 6,
  borderWidth: 1,
  borderColor: "#EAB308", // Highlight yellow outline border trace
},
debugCTATextAction: {
  color: "#EAB308",
  fontSize: 12,
  fontWeight: "900",
  letterSpacing: 0.5,
},


 // 🐛 TEMPORARY PRODUCTION DEBUG ENGINE ACTUATOR
 const handleDumpActiveMatchTelemetry = () => {
  const rawPlayers = usePlayerStore.getState().players;
  const activeTeamId = usePlayerStore.getState().currentTeamId;
  const config = usePlayerStore.getState().matchConfig;
  const currentClock = usePlayerStore.getState().liveMatch;

  const targetedTeamPlayers = rawPlayers.filter(
    (p) => p.teamId === activeTeamId,
  );

  console.log(
    "================ 🔥 NEXTSUB TELEMETRY SNAPSHOT DUMP ================",
  );
  console.log(
    "⏱️ MATCH TIMER STATUS:",
    JSON.stringify(currentClock, null, 2),
  );
  console.log("⚙️ ENGINE SYSTEM CONFIG:", JSON.stringify(config, null, 2));

  console.log("\n🏃 SQUAD ROSTER MATRIX BREAKDOWN:");
  targetedTeamPlayers.forEach((p) => {
    console.log(`
👤 PLAYER: ${p.name} (Jersey: #${p.jerseyNumber})
   - ID: ${p.id}
   - Is Attending Flag: ${p.isAttending}
   - Current Status Field: "${p.currentStatus}"
   - Pitch Coordinates Cell: ${JSON.stringify(p.pitchCoordinates)}
   - Long-Term Core Roles: Primary: "${p.primaryPosition}", Secondary: ${JSON.stringify(p.secondaryPositions)}
   - Logged Active Minutes: On-Field: ${p.currentMatchOnFieldMinutes}m | Bench-Sub: ${p.currentMatchAsSubMinutes}m
   - Positional Logs Array: ${JSON.stringify(p.currentMatchPositionRecords)}
      `);
  });

  // Evaluate if the candidate is getting blocked by our strict attendance filters
  const mila = targetedTeamPlayers.find((p) =>
    p.name.toLowerCase().includes("mila"),
  );
  if (mila) {
    console.log("🕵️ SPECIFIC TRACKING ANALYSIS FOR TARGET [Mila Moo]:");
    if (!mila.isAttending) {
      console.log(
        "❌ LOCKOUT REASON: Mila's 'isAttending' flag is FALSE. The engine ignores non-attending assets.",
      );
    }
    if (mila.currentStatus === "onField" && !mila.pitchCoordinates) {
      console.log(
        "❌ LOCKOUT REASON: Mila is marked 'onField' but has null grid coordinates.",
      );
    }
    if (
      !config.includeGoalie &&
      mila.primaryPosition === "Goalie" &&
      mila.secondaryPositions.length === 0
    ) {
      console.log(
        "❌ LOCKOUT REASON: Goalie exclusion is active and Mila only has Goalie roles mapped.",
      );
    }
  }
  console.log(
    "====================================================================",
  );
  Alert.alert(
    "Telemetry Dumped",
    "All active match parameters have been piped to your terminal console logs successfully.",
  );
};
*/
