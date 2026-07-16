import { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  Vibration,
  View,
} from "react-native";
import { LiveMatchHeader } from "../../components/live/LiveMatchHeader";
import { NextSubBanner } from "../../components/live/NextSubBanner";
import { TacticalMatchPitch } from "../../components/live/TacticalMatchPitch";
import { MonetisationStoreModal } from "../../components/ui/MonetisationStoreModal";
import { TokenWalletWidget } from "../../components/ui/TokenWalletWidget";
import { analyticsService } from "../../services/analytics";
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

  // Background Clock Effect Listener Loop
  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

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
  }, [liveMatch.isActive, liveMatch.intermissionActive]);

  const handleTogglePlayPause = () => {
    if (liveMatch.isActive) {
      pauseLiveMatchClock();
    } else {
      startLiveMatchClock();
    }
  };

  // Helper trigger to open wallet view on demand
  const handleOpenStandardStore = () => {
    setIsHardStop(false);
    setStoreVisible(true);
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
          {/* Persistent Floating Wallet Status Bar Panel */}
          <View style={styles.walletHeaderStickyRow}>
            <TokenWalletWidget onOpenStore={handleOpenStandardStore} />
          </View>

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

          {/* Core Monetisation Overlay Portal Controller */}
          <MonetisationStoreModal
            visible={storeVisible}
            onClose={() => setStoreVisible(false)}
            isHardStop={isHardStop}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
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
});
