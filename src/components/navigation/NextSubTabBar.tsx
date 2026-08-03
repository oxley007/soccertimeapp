import { Ionicons } from "@expo/vector-icons";
import { useRouter, useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hook performance hits
import { StyleSheet } from "react-native-unistyles";
import { analyticsService } from "../../services/analytics";
import { usePlayerStore } from "../../store/usePlayerStore";

interface NextSubTabBarProps {
  forceDisableRoster?: boolean;
}

export default function NextSubTabBar({
  forceDisableRoster = false,
}: NextSubTabBarProps) {
  // 🌟 FIX: Instantiate the type-safe Unistyles stylesheet here inside the component mount loop
  const styles = getStyles();
  const insets = useSafeAreaInsets();

  const androidSystemMenuOffset =
    Platform.OS === "android" && insets.bottom > 0 ? insets.bottom : 0;

  const router = useRouter();
  const segments = useSegments();
  const store = usePlayerStore();

  const matchElapsedSeconds = store.liveMatch?.elapsedSeconds || 0;
  const isGamePreKickoff = matchElapsedSeconds === 0;

  const tokens = store.tokens;
  const players = store.players;
  const currentTeamId = store.currentTeamId;

  const currentSegments = segments as string[];
  const isInsidePlayerRoute = currentSegments.includes("player");
  const isInsideLiveRoute = currentSegments.includes("live");
  const isInsideSettingsRoute = currentSegments.includes("settings");

  const isInsideRosterRoute =
    !isInsidePlayerRoute && !isInsideLiveRoute && !isInsideSettingsRoute;

  const cameFromRosterActionButtonRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isInsideRosterRoute && !isInsideSettingsRoute) {
      cameFromRosterActionButtonRef.current = false;
    }
  }, [isInsideRosterRoute, isInsideSettingsRoute]);

  const isLiveGameActive =
    isInsideLiveRoute || isInsideSettingsRoute || isInsideRosterRoute;

  const isRosterClickable =
    (isInsideLiveRoute || isInsideSettingsRoute) &&
    !forceDisableRoster &&
    !isInsidePlayerRoute;

  const isRosterDisabled = !isRosterClickable;

  const handleCentralTabPress = () => {
    if (isInsideSettingsRoute) {
      if (cameFromRosterActionButtonRef.current) {
        cameFromRosterActionButtonRef.current = false;
        router.push("/(tabs)/live");
      } else {
        router.push("/(tabs)/live");
      }
      return;
    }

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

      import("../../utils/bannerInteractionEmitter").then(
        ({ bannerInteractionEmitter }) => {
          bannerInteractionEmitter.triggerReveal();
        },
      );
      return;
    }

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
      style={[
        styles.navBar(isInsideLiveRoute),
        {
          // ✅ Android elevates cleanly on top of the menu; iOS falls back safely to its standard stylesheet rule
          bottom: androidSystemMenuOffset,

          // Maintain a comfortable inner breathing room buffer layout based on device types
          paddingBottom:
            Platform.OS === "android" && insets.bottom > 0 ? 4 : 12,
        },
      ]}
    >
      <View style={styles.tabsRow}>
        {/* 1️⃣ LEFT ACTION TAB: ROSTER */}
        <Pressable
          onPress={() => router.push("/(tabs)")}
          disabled={isRosterDisabled}
          style={({ pressed }) =>
            styles.leftTabButton(isInsideLiveRoute, isRosterDisabled, pressed)
          }
        >
          <View
            style={styles.leftCircleIconWrapper(
              isRosterClickable,
              isRosterDisabled,
            )}
          >
            <Ionicons
              name="people-outline"
              size={20}
              color={isRosterClickable ? "#38BDF8" : "#475569"}
            />
          </View>
          <Text style={styles.leftLabelCaps(isRosterClickable)}>ROSTER</Text>
        </Pressable>

        {/* 2️⃣ FLOATING CENTER TAB: DYNAMIC CONTEXTUAL LABEL */}
        <Pressable onPress={handleCentralTabPress} style={styles.tabCenter}>
          {({ pressed }) => (
            <>
              <View
                style={styles.floatingBall(
                  isLiveGameActive,
                  isInsideLiveRoute,
                  pressed,
                )}
              >
                <View style={styles.pulseCore(isInsideLiveRoute)} />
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
                  color={isInsideLiveRoute ? "#FFFFFF" : "#0b1326"}
                />

                {/* 🪙 TOP-RIGHT FLOATING CORNER WALLET BADGE */}
                {isInsideLiveRoute && (
                  <View style={styles.floatingCornerBadge(store.isSubscribed)}>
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
                style={styles.labelCenterText(
                  isInsideLiveRoute,
                  isLiveGameActive,
                )}
              >
                {getCenterTabText()}
              </Text>
            </>
          )}
        </Pressable>

        {/* 3️⃣ RIGHT ACTION TAB: SETTINGS */}
        <Pressable
          onPress={handleRightSettingsTabPress}
          style={({ pressed }) =>
            styles.rightTabButton(isInsideLiveRoute, pressed)
          }
        >
          <View style={styles.rightCircleIconWrapper(isInsideSettingsRoute)}>
            <Ionicons
              name="settings-outline"
              size={20}
              color={isInsideSettingsRoute ? "#FFFFFF" : "#94A3B8"}
            />
          </View>
          <Text style={styles.rightLabelCaps(isInsideSettingsRoute)}>
            SETTINGS
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

// ====================================================================
// 🛠️ TYPE-SAFE UNISTYLES V3 LAZY ENFORCED STYLESHEET REGISTRY CLOSURE
// ====================================================================
let _stylesCache: any = null;

function getStyles() {
  if (_stylesCache) return _stylesCache;

  _stylesCache = StyleSheet.create((theme) => ({
    navBar: (isLive: boolean) => ({
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: "rgba(19, 27, 46, 0.95)", // Brand Surface Card back transparent layer: #131b2e
      borderTopWidth: 1,
      borderColor: theme.colors.border, // #31394d
      shadowColor: "#000",
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 20,
      height: isLive
        ? Platform.OS === "ios"
          ? 104
          : 94
        : Platform.OS === "ios"
          ? 90
          : 80,
    }),
    tabsRow: {
      flexDirection: "row",
      height: "100%",
      width: "100%",
    },
    leftTabButton: (
      isLive: boolean,
      isDisabled: boolean,
      pressed: boolean,
    ) => ({
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingBottom: isLive
        ? Platform.OS === "ios"
          ? 22
          : 8
        : Platform.OS === "ios"
          ? 14
          : 0,
      backgroundColor:
        pressed && !isDisabled ? "rgba(56, 189, 248, 0.05)" : "transparent",
    }),
    rightTabButton: (isLive: boolean, pressed: boolean) => ({
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingBottom: isLive
        ? Platform.OS === "ios"
          ? 22
          : 8
        : Platform.OS === "ios"
          ? 14
          : 0,
      backgroundColor: pressed ? "rgba(148, 163, 184, 0.05)" : "transparent",
    }),
    tabCenter: {
      flex: 1.6,
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
    },
    leftCircleIconWrapper: (isClickable: boolean, isDisabled: boolean) => ({
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: isClickable ? "#0C4A6E" : "#131b2e",
      borderWidth: isDisabled ? 1 : 0,
      borderColor: theme.colors.border,
    }),
    rightCircleIconWrapper: (isSettingsActive: boolean) => ({
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: isSettingsActive ? "#0284C7" : "#060e20",
    }),
    floatingBall: (
      isLiveActive: boolean,
      isLiveRoute: boolean,
      pressed: boolean,
    ) => ({
      position: "absolute",
      alignItems: "center",
      justifyContent: "center",
      borderColor: "#0b1326",
      opacity: pressed ? 0.85 : 1,
      ...(isLiveRoute
        ? {
            backgroundColor: theme.colors.featureOrange, // Suggest NextSub Callout Orange (#F97316)
            width: 78,
            height: 78,
            borderRadius: 39,
            top: Platform.OS === "ios" ? -42 : -46,
            borderWidth: 5,
            elevation: 12,
            shadowColor: "#F97316",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.5,
            shadowRadius: 12,
          }
        : {
            backgroundColor: isLiveActive
              ? theme.colors.accentLightBlue
              : "#131b2e",
            width: 68,
            height: 68,
            borderRadius: 34,
            top: Platform.OS === "ios" ? -32 : -36,
            borderWidth: 5,
            elevation: 6,
            shadowColor: isLiveActive ? theme.colors.accentLightBlue : "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: isLiveActive ? 0.4 : 0.3,
            shadowRadius: isLiveActive ? 10 : 6,
          }),
    }),
    pulseCore: (isLiveRoute: boolean) => ({
      position: "absolute",
      width: "100%",
      height: "100%",
      borderRadius: isLiveRoute ? 39 : 34,
      backgroundColor: isLiveRoute
        ? theme.colors.featureOrange
        : theme.colors.accentLightBlue,
      opacity: 0.1,
      transform: [{ scale: 1.1 }],
    }),
    leftLabelCaps: (isClickable: boolean) => ({
      fontSize: 10,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      fontWeight: "700",
      color: isClickable ? "#38BDF8" : "#475569",
    }),
    rightLabelCaps: (isSettingsActive: boolean) => ({
      fontSize: 10,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      fontWeight: "700",
      color: isSettingsActive ? "#38BDF8" : "#94A3B8",
    }),
    labelCenterText: (isInsideLive: boolean, isLiveGameActive: boolean) => ({
      fontSize: isInsideLive ? 11 : 10,
      letterSpacing: isInsideLive ? 0.5 : 0.8,
      textTransform: "uppercase",
      fontWeight: "800",
      textAlign: "center",
      marginTop: isInsideLive ? 48 : 40,
      paddingBottom:
        Platform.OS === "ios" ? (isInsideLive ? 22 : 14) : isInsideLive ? 8 : 0,
      color: isInsideLive
        ? theme.colors.featureOrange
        : isLiveGameActive
          ? theme.colors.accentLightBlue
          : theme.colors.textSecondary,
    }),
    floatingCornerBadge: (isPro: boolean) => ({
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
      backgroundColor: isPro ? theme.colors.alertYellow : "#060e20",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.35,
      shadowRadius: 3,
      elevation: 5,
      zIndex: 10,
    }),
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
  }));

  return _stylesCache;
}

// UPDATE THE COMPONENT METHOD RENDER RETURN AT THE MIDDLE OF THE FILE:
// Instead of rendering directly via global 'styles.navBar', extract the lazy registry instance like this:
/*
  const styles = getStyles(); // 🌟 Executed safely inside the React mount loop!
  return (
    <View style={styles.navBar(isInsideLiveRoute)}>
       ... rest of your JSX template mapping code remains identical ...
  );
*/
