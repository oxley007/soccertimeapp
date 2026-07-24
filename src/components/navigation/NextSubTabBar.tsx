// src/components/navigation/NextSubTabBar.tsx
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { analyticsService } from "../../services/analytics";
import { usePlayerStore } from "../../store/usePlayerStore";

interface NextSubTabBarProps {
  forceDisableRoster?: boolean;
}

export default function NextSubTabBar({
  forceDisableRoster = false,
}: NextSubTabBarProps) {
  const router = useRouter();
  const segments = useSegments();
  const store = usePlayerStore();

  // ⏱️ Read match duration clock states from central Zustand store
  const matchElapsedSeconds = store.liveMatch?.elapsedSeconds || 0;
  const isGamePreKickoff = matchElapsedSeconds === 0;

  // Read token and player context variables for analytics parity
  const tokens = store.tokens;
  const players = store.players;
  const currentTeamId = store.currentTeamId;

  // 🔍 Explicitly query screen path positions
  const currentSegments = segments as string[];
  const isInsidePlayerRoute = currentSegments.includes("player");
  const isInsideLiveRoute = currentSegments.includes("live");
  const isInsideSettingsRoute = currentSegments.includes("settings");

  // Roster layout path tracking status
  const isInsideRosterRoute =
    !isInsidePlayerRoute && !isInsideLiveRoute && !isInsideSettingsRoute;

  // 🧠 Keep track of whether they hit the big green action button from the roster page
  const cameFromRosterActionButtonRef = useRef<boolean>(false);

  // Automatically reset the action button tracker flag when they leave the settings or roster routes
  useEffect(() => {
    if (!isInsideRosterRoute && !isInsideSettingsRoute) {
      cameFromRosterActionButtonRef.current = false;
    }
  }, [isInsideRosterRoute, isInsideSettingsRoute]);

  // 🟢 CORE LAYOUT PATH NAVIGATION HIGHLIGHT VISUAL FLAGS
  const isLiveGameActive =
    isInsideLiveRoute || isInsideSettingsRoute || isInsideRosterRoute;

  const isRosterClickable =
    (isInsideLiveRoute || isInsideSettingsRoute) &&
    !forceDisableRoster &&
    !isInsidePlayerRoute;

  const isRosterDisabled = !isRosterClickable;

  // ⚡ CONDITIONAL DISPATCH QUICK ACTION CONTROLLER ACTUATOR
  const handleCentralTabPress = () => {
    // 🎯 SCENARIO 1: The user is actively viewing the Settings Screen parameters config panel
    if (isInsideSettingsRoute) {
      if (cameFromRosterActionButtonRef.current) {
        cameFromRosterActionButtonRef.current = false;
        router.push("/(tabs)/live");
      } else {
        router.push("/(tabs)/live");
      }
      return;
    }

    // 🎯 SCENARIO 2: Coach triggers rotation calculation from the active Live Match screen
    if (isInsideLiveRoute) {
      analyticsService.trackEvent("ROTATION_SUGGESTION_REQUESTED", {
        availableBenchCount: players.filter(
          (p) => p.teamId === currentTeamId && p.currentStatus === "sub",
        ).length,
        activeFieldCount: players.filter(
          (p) => p.teamId === currentTeamId && p.currentStatus === "onField",
        ).length,
        tokenBalanceRemaining: tokens ?? 0,
      });

      // Trigger emitter interaction loop directly
      import("../../utils/bannerInteractionEmitter").then(
        ({ bannerInteractionEmitter }) => {
          bannerInteractionEmitter.triggerReveal();
        },
      );
      return;
    }

    // 🎯 SCENARIO 3: Default quick action flow behaviors from Roster boundaries
    if (isGamePreKickoff) {
      cameFromRosterActionButtonRef.current = true;
      router.push({ pathname: "/(tabs)/settings" as any });
    } else {
      cameFromRosterActionButtonRef.current = false;
      router.push("/(tabs)/live");
    }
  };

  const handleRightSettingsTabPress = () => {
    router.push({ pathname: "/(tabs)/settings" as any });
  };

  // 🏷️ DYNAMICALLY RESOLVE ACTIVE TEXT LABEL STRINGS
  const getCenterTabText = () => {
    if (isInsideLiveRoute) {
      return "Suggest NextSub";
    }
    if (!isGamePreKickoff) {
      return "LIVE GAME";
    }
    if (isInsideSettingsRoute) {
      return cameFromRosterActionButtonRef.current ? "CONTINUE" : "LIVE GAME";
    }
    return "SAVE & CONTINUE";
  };

  return (
    <View
      style={[styles.navBar, isInsideLiveRoute && styles.navBarExpandedLive]}
    >
      <View style={styles.tabsRow}>
        {/* 1️⃣ LEFT ACTION TAB: ROSTER */}
        <Pressable
          onPress={() => router.push("/(tabs)")}
          disabled={isRosterDisabled}
          style={({ pressed }) => [
            styles.tabSide,
            pressed && !isRosterDisabled && styles.tabSidePressedLeft,
            isInsideLiveRoute && styles.tabSideShiftedLive,
          ]}
        >
          <View
            style={[
              styles.circleIconWrapper,
              { backgroundColor: isRosterClickable ? "#0C4A6E" : "#1E293B" },
              isRosterDisabled && styles.disabledBorder,
            ]}
          >
            <Ionicons
              name="people-outline"
              size={20}
              color={isRosterClickable ? "#38BDF8" : "#475569"}
            />
          </View>
          <Text
            style={[
              styles.labelCaps,
              { color: isRosterClickable ? "#38BDF8" : "#475569" },
            ]}
          >
            ROSTER
          </Text>
        </Pressable>

        {/* 2️⃣ FLOATING CENTER TAB: DYNAMIC CONTEXTUAL LABEL */}
        <Pressable onPress={handleCentralTabPress} style={styles.tabCenter}>
          {({ pressed }) => (
            <>
              <View
                style={[
                  styles.floatingBall,
                  isLiveGameActive && styles.floatingBallActive,
                  isInsideLiveRoute && styles.floatingBallOrangeLive,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <View
                  style={[
                    styles.pulseCore,
                    isInsideLiveRoute && styles.pulseCoreOrange,
                  ]}
                />
                <Ionicons
                  name={
                    isInsideLiveRoute
                      ? "refresh-circle-outline"
                      : isInsideSettingsRoute &&
                          cameFromRosterActionButtonRef.current
                        ? "arrow-forward-outline"
                        : "football"
                  }
                  size={isInsideLiveRoute ? 32 : 26}
                  color={isInsideLiveRoute ? "#F8FAFC" : "#0F172A"}
                />

                {/* 🪙 TOP-RIGHT FLOATING CORNER WALLET BADGE — Restricted to show ONLY on live.tsx */}
                {isInsideLiveRoute && (
                  <View
                    style={[
                      styles.floatingCornerBadge,
                      store.isSubscribed
                        ? styles.floatingSubBadge
                        : styles.floatingTokenBadge,
                    ]}
                  >
                    {store.isSubscribed ? (
                      <Text style={styles.floatingCornerBadgeText}>PRO</Text>
                    ) : (
                      <View style={styles.goldCoinRowWrapper}>
                        <Ionicons name="cash" size={10} color="#EAB308" />
                        <Text style={styles.floatingCornerBadgeText}>
                          x{tokens}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
              <Text
                style={[
                  styles.labelCaps,
                  styles.labelCenterSpacing,
                  isInsideLiveRoute && styles.labelCenterSpacingLive,
                  {
                    color: isInsideLiveRoute
                      ? "#F97316"
                      : isLiveGameActive
                        ? "#22C55E"
                        : "#64748B",
                  },
                ]}
              >
                {getCenterTabText()}
              </Text>
            </>
          )}
        </Pressable>

        {/* 3️⃣ RIGHT ACTION TAB: SETTINGS */}
        <Pressable
          onPress={handleRightSettingsTabPress}
          style={({ pressed }) => [
            styles.tabSide,
            pressed && styles.tabSidePressedRight,
            isInsideLiveRoute && styles.tabSideShiftedLive,
          ]}
        >
          <View
            style={[
              styles.circleIconWrapper,
              {
                backgroundColor: isInsideSettingsRoute ? "#0284C7" : "#334155",
              },
            ]}
          >
            <Ionicons
              name="settings-outline"
              size={20}
              color={isInsideSettingsRoute ? "#F8FAFC" : "#94A3B8"}
            />
          </View>
          <Text
            style={[
              styles.labelCaps,
              { color: isInsideSettingsRoute ? "#38BDF8" : "#94A3B8" },
            ]}
          >
            SETTINGS
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === "ios" ? 90 : 80,
    backgroundColor: "rgba(30, 41, 59, 0.95)",
    borderTopWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 20,
  },
  navBarExpandedLive: {
    height: Platform.OS === "ios" ? 104 : 94,
  },
  tabsRow: {
    flexDirection: "row",
    height: "100%",
    width: "100%",
  },
  tabSide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingBottom: Platform.OS === "ios" ? 14 : 0,
  },
  tabSideShiftedLive: {
    paddingBottom: Platform.OS === "ios" ? 22 : 8,
  },
  tabSidePressedLeft: {
    backgroundColor: "rgba(56, 189, 248, 0.05)",
  },
  tabSidePressedRight: {
    backgroundColor: "rgba(148, 163, 184, 0.05)",
  },
  tabCenter: {
    flex: 1.6,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  circleIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledBorder: {
    borderWidth: 1,
    borderColor: "#334155",
  },
  floatingBall: {
    position: "absolute",
    top: Platform.OS === "ios" ? -32 : -36,
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#1E293B",
    borderWidth: 5,
    borderColor: "#0F172A",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  floatingBallActive: {
    backgroundColor: "#22C55E",
    shadowColor: "#22C55E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 12,
  },
  floatingBallOrangeLive: {
    backgroundColor: "#F97316",
    width: 78,
    height: 78,
    borderRadius: 39,
    top: Platform.OS === "ios" ? -42 : -46,
    shadowColor: "#F97316",
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  pulseCore: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 34,
    backgroundColor: "#22C55E",
    opacity: 0.1,
    transform: [{ scale: 1.1 }],
  },
  pulseCoreOrange: {
    backgroundColor: "#F97316",
    borderRadius: 39,
  },
  labelCaps: {
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    fontWeight: "700",
  },
  labelCenterSpacing: {
    marginTop: 40,
    fontWeight: "800",
    paddingBottom: Platform.OS === "ios" ? 14 : 0,
    textAlign: "center",
  },
  labelCenterSpacingLive: {
    marginTop: 48,
    fontSize: 11,
    letterSpacing: 0.5,
    paddingBottom: Platform.OS === "ios" ? 22 : 8,
  },
  floatingCornerBadge: {
    position: "absolute",
    top: -6,
    right: -16,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 5,
    zIndex: 10,
  },
  floatingTokenBadge: {
    backgroundColor: "#0F172A",
  },
  floatingSubBadge: {
    backgroundColor: "#EAB308",
  },
  goldCoinRowWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  floatingCornerBadgeText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 9,
    textAlign: "center",
  },
});
