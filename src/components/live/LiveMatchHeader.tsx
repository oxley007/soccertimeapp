import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import {
  Alert,
  AppState,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
// 🌟 High-Performance UI-Thread Animation Layer
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
// 🦄 Unistyles v3: Drop hooks. Switch directly to Unistyles-backed StyleSheet
import { StyleSheet } from "react-native-unistyles";
import { usePlayerStore } from "../../store/usePlayerStore";
import { LiveMatchState, MatchConfig } from "../../types/player";
import { formatSecondsToMinutes } from "../../utils/timeFormatter";

interface SubWindowChipProps {
  windowStr: string;
  currentGameMins: number;
  intermissionActive: boolean;
}

const SubWindowChip = memo(
  ({ windowStr, currentGameMins, intermissionActive }: SubWindowChipProps) => {
    const isBreakBadge = windowStr === "Sub at HT Break";
    let isCurrentWindow = false;

    if (isBreakBadge) {
      isCurrentWindow = intermissionActive;
    } else {
      const windowTokens = windowStr.replace(/m/g, "").split(" - ");
      const startLimit = parseInt(windowTokens[0], 10);
      const endLimit = parseInt(windowTokens[1], 10);
      isCurrentWindow =
        currentGameMins >= startLimit && currentGameMins <= endLimit;
    }

    // 🏎️ Shared value to manage the scaling pulse cleanly on the UI thread
    const pulseScale = useSharedValue(1);
    const pulseOpacity = useSharedValue(1);

    // 🛑 State-Locked Debounce Control via refs to insulate pure state loop execution
    const lastVibratedWindow = useRef<string | null>(null);

    useEffect(() => {
      if (isCurrentWindow) {
        // 🚀 Loop execution: Soft scale (1.0x to 1.15x) and fade opacity concurrently via JSI
        pulseScale.value = withRepeat(
          withSequence(
            withTiming(1.12, { duration: 600 }),
            withTiming(1.0, { duration: 600 }),
          ),
          -1,
          true,
        );
        pulseOpacity.value = withRepeat(
          withSequence(
            withTiming(0.6, { duration: 600 }),
            withTiming(1.0, { duration: 600 }),
          ),
          -1,
          true,
        );

        // 📳 Tactical Multi-Pulse Native Haptic Trigger Block
        // Only trigger if this specific active window hasn't already fired haptics
        if (lastVibratedWindow.current !== windowStr) {
          lastVibratedWindow.current = windowStr;

          // Target Condition: Device is backgrounded/locked OR application is not actively watched
          if (AppState.currentState !== "active") {
            if (Platform.OS === "ios") {
              // iOS Workaround: Fire 3 distinct calls separated by timeouts
              Vibration.vibrate(); // First buzz
              setTimeout(() => Vibration.vibrate(), 250); // Second buzz (100ms buzz + 150ms rest)
              setTimeout(() => Vibration.vibrate(), 500); // Third buzz (cumulative delay)
            } else {
              // Android: Native pattern array engine
              const THREE_BUZZES_PATTERN = [100, 150, 100, 150, 100];
              Vibration.vibrate(THREE_BUZZES_PATTERN);
            }
          }
        }
      } else {
        // Explicitly clear animations when out of window bounds to save compute threads
        cancelAnimation(pulseScale);
        cancelAnimation(pulseOpacity);
        pulseScale.value = 1;
        pulseOpacity.value = 1;

        // Reset reference block if window passes so it can re-trigger if needed
        if (lastVibratedWindow.current === windowStr) {
          lastVibratedWindow.current = null;
        }
      }

      return () => {
        cancelAnimation(pulseScale);
        cancelAnimation(pulseOpacity);
      };
    }, [isCurrentWindow, windowStr]);

    // Fast JSI path mapping for styles without forcing React re-render passes
    const animatedPulseStyle = useAnimatedStyle(() => {
      return {
        transform: [{ scale: pulseScale.value }],
        opacity: pulseOpacity.value,
      };
    });

    return (
      <Animated.View
        style={[styles.windowChip(isCurrentWindow), animatedPulseStyle]}
      >
        <Text style={styles.windowChipText(isCurrentWindow)}>{windowStr}</Text>
      </Animated.View>
    );
  },
);

interface LiveMatchHeaderProps {
  teamName: string;
  matchConfig: MatchConfig;
  liveMatch: LiveMatchState;
  targetPlaytime: number;
  rotationInterval: number;
  onTogglePlayPause: () => void;
}

export function LiveMatchHeader({
  teamName,
  matchConfig,
  liveMatch,
  targetPlaytime,
  rotationInterval,
  onTogglePlayPause,
}: LiveMatchHeaderProps) {
  const updateMatchScore = usePlayerStore((state) => state.updateMatchScore);
  const setRemindersEnabled = usePlayerStore(
    (state) => state.setRemindersEnabled,
  );
  const hasDeclinedPermissionsOnce = usePlayerStore(
    (state) => state.hasDeclinedPermissionsOnce,
  );
  const setHasDeclinedPermissionsOnce = usePlayerStore(
    (state) => state.setHasDeclinedPermissionsOnce,
  );

  const homeScore = liveMatch.homeScore ?? 0;
  const awayScore = liveMatch.awayScore ?? 0;

  const handleDecrementHome = useCallback(
    () => updateMatchScore(-1, 0),
    [updateMatchScore],
  );
  const handleIncrementHome = useCallback(
    () => updateMatchScore(1, 0),
    [updateMatchScore],
  );
  const handleDecrementAway = useCallback(
    () => updateMatchScore(0, -1),
    [updateMatchScore],
  );
  const handleIncrementAway = useCallback(
    () => updateMatchScore(0, 1),
    [updateMatchScore],
  );

  const homeInitials = useMemo(() => {
    return teamName ? teamName.substring(0, 3).toUpperCase() : "HOM";
  }, [teamName]);

  const awayInitials = "OPP";

  const generateSubWindows = useMemo<string[]>(() => {
    if (!rotationInterval || rotationInterval <= 0) {
      return [`0m - ${matchConfig.matchDuration}m`];
    }
    const windows: string[] = [];
    const totalMinutes = matchConfig.matchDuration;
    const halfTimeMinutes = totalMinutes / 2;
    const windowSize = Math.max(1, Math.round(totalMinutes * 0.05));
    const thresholdMinutes = totalMinutes * 0.05;

    let currentMarker = rotationInterval;
    while (currentMarker < totalMinutes) {
      const windowStart = Math.max(0, Math.round(currentMarker));
      const windowEnd = Math.min(
        totalMinutes,
        Math.round(currentMarker + windowSize),
      );

      const touchesHalftimeBreak =
        windowStart >= halfTimeMinutes - thresholdMinutes &&
        windowStart <= halfTimeMinutes + thresholdMinutes;
      const touchesFulltimeBreak =
        windowStart >= totalMinutes - thresholdMinutes &&
        windowStart <= totalMinutes;

      if (touchesHalftimeBreak) {
        windows.push(`Sub at HT Break`);
      } else if (!touchesFulltimeBreak) {
        windows.push(`${windowStart}m - ${windowEnd}m`);
      }
      currentMarker += rotationInterval;
    }

    const uniqueWindows = windows.filter(
      (item, index) => windows.indexOf(item) === index,
    );
    return uniqueWindows.length === 0
      ? [`0m - ${totalMinutes}m`]
      : uniqueWindows;
  }, [matchConfig.matchDuration, rotationInterval]);

  const periodLabel = liveMatch.intermissionActive
    ? "HALF-TIME BREAK"
    : liveMatch.currentPeriod === 1
      ? "1ST HALF"
      : "2ND HALF";

  const handleClockPressWithVerification = async () => {
    if (liveMatch.isActive) {
      onTogglePlayPause();
      return;
    }
    if (matchConfig.remindersEnabled === false) {
      onTogglePlayPause();
      return;
    }

    try {
      const permission = await Notifications.getPermissionsAsync();
      if (permission.status === "granted") {
        onTogglePlayPause();
        return;
      }

      if (
        hasDeclinedPermissionsOnce ||
        permission.status === "denied" ||
        !permission.canAskAgain
      ) {
        Alert.alert(
          "Substitution Alerts Disabled",
          "To receive notification reminders when substitutions are due and your phone is locked, please enable permissions for NextSub in your phone's System Settings at Settings > Notifications > NextSub.",
          [
            {
              text: "Continue Game Without Alerts",
              onPress: () => onTogglePlayPause(),
            },
          ],
        );
        return;
      }

      Alert.alert(
        "Enable Substitution Reminders",
        "Enable notifications so we can remind you when it's time to make substitutions, even if your phone is locked.",
        [
          {
            text: "Not Now",
            style: "cancel",
            onPress: () => {
              setHasDeclinedPermissionsOnce(true);
              setRemindersEnabled(false);
              onTogglePlayPause();
            },
          },
          {
            text: "Allow",
            onPress: async () => {
              const request = await Notifications.requestPermissionsAsync();
              if (request.status === "granted") {
                setRemindersEnabled(true);
              } else {
                setHasDeclinedPermissionsOnce(true);
                setRemindersEnabled(false);
              }
              onTogglePlayPause();
            },
          },
        ],
      );
    } catch (e) {
      onTogglePlayPause();
    }
  };

  return (
    <View style={styles.headerSection}>
      <View style={styles.scoreboardRow}>
        <View style={styles.scoreContainer}>
          <View style={styles.teamScoreColumn}>
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleDecrementHome}
              >
                <Text style={styles.stepperIcon}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleIncrementHome}
              >
                <Text style={styles.stepperIcon}>+</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.labelRow}>
              <Text style={styles.scoreValue}>{homeScore}</Text>
              <Text style={styles.teamCode}>{homeInitials}</Text>
            </View>
          </View>
          <Text style={styles.vsLabel}>v</Text>
          <View style={styles.teamScoreColumn}>
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleDecrementAway}
              >
                <Text style={styles.stepperIcon}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleIncrementAway}
              >
                <Text style={styles.stepperIcon}>+</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.labelRow}>
              <Text style={styles.teamCode}>{awayInitials}</Text>
              <Text style={styles.scoreValue}>{awayScore}</Text>
            </View>
          </View>
        </View>

        {/* Central Master Clock Widget */}
        <TouchableOpacity
          style={styles.clockContainer}
          onPress={handleClockPressWithVerification}
          activeOpacity={0.75}
        >
          <View style={styles.clockTimeWrapper}>
            <Text style={styles.clockTimer}>
              {formatSecondsToMinutes(liveMatch.elapsedSeconds)}
            </Text>
            <View style={styles.periodBadge(liveMatch.isActive)}>
              <Text style={styles.periodText}>{periodLabel}</Text>
            </View>
          </View>
          <View style={styles.prominentPlayButton(liveMatch.isActive)}>
            <View style={styles.playButtonContentRow}>
              <Ionicons
                name={liveMatch.isActive ? "pause" : "play"}
                size={12}
                color={liveMatch.isActive ? "#FFFFFF" : "#0b1326"}
              />
              <Text style={styles.prominentPlayButtonText(liveMatch.isActive)}>
                {liveMatch.isActive
                  ? "PAUSE MATCH"
                  : liveMatch.intermissionActive
                    ? "START 2ND HALF"
                    : "START GAME"}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.analyticsColumn}>
          <Text style={styles.analyticsLabel}>SUGGESTED TARGET</Text>
          <Text style={styles.analyticsLabel}>PLAYTIME PER/PLAYER</Text>
          <Text style={styles.analyticsValue}>
            {targetPlaytime.toFixed(0)}{" "}
            <Text style={styles.analyticsUnit}>min</Text>
          </Text>
        </View>
      </View>

      <View style={styles.timelineContainer}>
        <Text style={styles.timelineSectionTitle}>
          SUGGESTED{"\n"}SUB WINDOWS:
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.timelineSlider}
          contentContainerStyle={styles.timelineSliderContent}
        >
          {generateSubWindows.map((windowStr) => (
            <SubWindowChip
              key={windowStr}
              windowStr={windowStr}
              currentGameMins={liveMatch.elapsedSeconds / 60}
              intermissionActive={liveMatch.intermissionActive}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  headerSection: {
    backgroundColor: theme.colors.surface, // #131b2e
    padding: 12,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
  },
  scoreboardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  scoreContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#060e20", // Brand dark canvas
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 4,
  },
  teamScoreColumn: {
    alignItems: "center",
    gap: 2,
  },
  stepperRow: {
    flexDirection: "row",
    gap: 8,
  },
  stepperBtn: {
    paddingHorizontal: 4,
  },
  stepperIcon: {
    color: theme.colors.accentLightBlue, // #39FF14
    fontSize: 16,
    fontWeight: "700",
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  scoreValue: {
    color: theme.colors.textPrimary, // #FFFFFF
    fontSize: 18,
    fontWeight: "800",
  },
  teamCode: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
  },
  vsLabel: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 2,
  },
  analyticsColumn: {
    alignItems: "flex-end",
  },
  analyticsLabel: {
    color: theme.colors.textSecondary,
    fontSize: 8,
    fontWeight: "700",
    textAlign: "right",
  },
  analyticsValue: {
    color: theme.colors.primaryActionBlue, // #d7ff00
    fontSize: 18,
    fontWeight: "800",
    marginTop: 2,
  },
  analyticsUnit: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    fontWeight: "500",
  },
  timelineContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    gap: 8,
  },
  timelineSectionTitle: {
    color: "#64748B",
    fontSize: 8,
    fontWeight: "800",
    lineHeight: 10,
  },
  timelineSlider: {
    flex: 1,
  },
  timelineSliderContent: {
    gap: 6,
  },
  windowChip: (isActive: boolean) => ({
    backgroundColor: isActive ? theme.colors.primaryActionBlue : "#060e20", // Volt vs dark input background
    borderWidth: 1,
    borderColor: isActive
      ? theme.colors.primaryActionBlue
      : theme.colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  }),
  windowChipText: (isActive: boolean) => ({
    color: isActive ? "#0b1326" : theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  }),
  clockContainer: {
    flex: 1.2,
    backgroundColor: "#060e20",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden",
    minHeight: 88,
  },
  clockTimeWrapper: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  clockTimer: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
  },
  periodBadge: (isActive: boolean) => ({
    backgroundColor: isActive ? "rgba(57, 255, 20, 0.15)" : theme.colors.border,
    paddingVertical: 1,
    paddingHorizontal: 6,
    borderRadius: 4,
    marginTop: 2,
  }),
  periodText: {
    color: theme.colors.textSecondary,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  playButtonContentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  prominentPlayButton: (isActive: boolean) => ({
    width: "100%",
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
    backgroundColor: isActive
      ? theme.colors.danger
      : theme.colors.accentLightBlue,
  }),
  prominentPlayButtonText: (isActive: boolean) => ({
    color: isActive ? "#FFFFFF" : "#0b1326",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  }),
}));
