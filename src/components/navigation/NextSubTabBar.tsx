import { Ionicons } from "@expo/vector-icons";
import { useRouter, useSegments } from "expo-router";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface NextSubTabBarProps {
  forceDisableRoster?: boolean;
}

export default function NextSubTabBar({
  forceDisableRoster = false,
}: NextSubTabBarProps) {
  const router = useRouter();
  const segments = useSegments();

  // 🔍 Cast segments array explicitly to a generic string array
  const currentSegments = segments as string[];

  const isInsidePlayerRoute = currentSegments.includes("player");
  const isInsideLiveRoute = currentSegments.includes("live");

  // 🟢 LIVE GAME HIGHLIGHT: Bright green on both index and live routes
  const isLiveGameActive =
    isInsideLiveRoute || (!isInsidePlayerRoute && !isInsideLiveRoute);

  // 🟢 DYNAMIC ROSTER LIGHT-UP STATE:
  // Enable the button interaction ONLY when we are explicitly inside the live center dashboard canvas
  const isRosterClickable =
    isInsideLiveRoute && !forceDisableRoster && !isInsidePlayerRoute;
  const isRosterDisabled = !isRosterClickable;

  return (
    <View style={styles.navBar}>
      <View style={styles.tabsRow}>
        {/* 1️⃣ LEFT ACTION TAB: ROSTER (Dynamic Active Highlight) */}
        <Pressable
          onPress={() => router.push("/(tabs)")}
          disabled={isRosterDisabled}
          style={({ pressed }) => [
            styles.tabSide,
            pressed && !isRosterDisabled && styles.tabSidePressedLeft,
          ]}
        >
          <View
            style={[
              styles.circleIconWrapper,
              {
                // Active Action Blue background when clickable, otherwise Slate Dark Surface Box
                backgroundColor: isRosterClickable ? "#0C4A6E" : "#1E293B",
              },
              isRosterDisabled && styles.disabledBorder,
            ]}
          >
            <Ionicons
              name="people-outline"
              size={20}
              color={isRosterClickable ? "#38BDF8" : "#475569"} // Accent Light Blue when on live screen, Slate Gray when on index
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

        {/* 2️⃣ FLOATING CENTER TAB: LIVE GAME */}
        <Pressable
          onPress={() => router.push("/(tabs)/live")}
          style={styles.tabCenter}
        >
          {({ pressed }) => (
            <>
              <View
                style={[
                  styles.floatingBall,
                  isLiveGameActive && styles.floatingBallActive,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <View style={styles.pulseCore} />
                <Ionicons name="football" size={28} color="#0F172A" />
              </View>
              <Text
                style={[
                  styles.labelCaps,
                  styles.labelCenterSpacing,
                  { color: isLiveGameActive ? "#22C55E" : "#64748B" },
                ]}
              >
                LIVE GAME
              </Text>
            </>
          )}
        </Pressable>

        {/* 3️⃣ RIGHT ACTION TAB: SETTINGS */}
        <Pressable
          onPress={() => {
            Alert.alert(
              "Settings Panel",
              "The tactical settings control engine is currently being compiled for the next sprint iteration.",
              [{ text: "Understood", style: "default" }],
            );
          }}
          style={({ pressed }) => [
            styles.tabSide,
            pressed && styles.tabSidePressedRight,
          ]}
        >
          <View
            style={[styles.circleIconWrapper, { backgroundColor: "#334155" }]}
          >
            <Ionicons name="settings-outline" size={20} color="#94A3B8" />
          </View>
          <Text style={[styles.labelCaps, { color: "#94A3B8" }]}>SETTINGS</Text>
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
  tabSidePressedLeft: {
    backgroundColor: "rgba(56, 189, 248, 0.05)",
  },
  tabSidePressedRight: {
    backgroundColor: "rgba(148, 163, 184, 0.05)",
  },
  tabCenter: {
    flex: 1.2,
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
    backgroundColor: "#1E293B", // Dims down cleanly when on other dashboard paths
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
    backgroundColor: "#22C55E", // Lights up bright green when on live match route
    shadowColor: "#22C55E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 12,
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
  },
});
