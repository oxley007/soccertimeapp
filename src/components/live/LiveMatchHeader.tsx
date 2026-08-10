// src/components/live/LiveMatchHeader.tsx
import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  AppState,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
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
        // 🚀 Loop execution: Soft scale (1.0x to 1.12x) and fade opacity concurrently via JSI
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
        if (lastVibratedWindow.current !== windowStr) {
          lastVibratedWindow.current = windowStr;

          if (AppState.currentState !== "active") {
            if (Platform.OS === "ios") {
              Vibration.vibrate();
              setTimeout(() => Vibration.vibrate(), 250);
              setTimeout(() => Vibration.vibrate(), 500);
            } else {
              const THREE_BUZZES_PATTERN = [0, 250, 250, 250, 250, 250];
              Vibration.vibrate(THREE_BUZZES_PATTERN);
            }
          }
        }
      } else {
        cancelAnimation(pulseScale);
        cancelAnimation(pulseOpacity);
        pulseScale.value = 1;
        pulseOpacity.value = 1;
        if (lastVibratedWindow.current === windowStr) {
          lastVibratedWindow.current = null;
        }
      }
      return () => {
        cancelAnimation(pulseScale);
        cancelAnimation(pulseOpacity);
      };
    }, [isCurrentWindow, windowStr]);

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
  const editLiveMatchTime = usePlayerStore((state) => state.editLiveMatchTime);

  // Local state managers for parsing time input modifications
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [inputMinutes, setInputMinutes] = useState("");
  const [inputSeconds, setInputSeconds] = useState("");
  const [validationWarning, setValidationWarning] = useState<string | null>(
    null,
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

  // Pre-populate time input modal using current elapsed seconds values
  const handleOpenEditModal = () => {
    const totalCurrentSeconds = liveMatch.elapsedSeconds;
    const mins = Math.floor(totalCurrentSeconds / 60);
    const secs = totalCurrentSeconds % 60;
    setInputMinutes(mins.toString());
    setInputSeconds(secs.toString().padStart(2, "0"));
    setValidationWarning(null);
    setIsEditModalVisible(true);
  };

  const handleSaveEditedTime = () => {
    const minsParsed = parseInt(inputMinutes, 10) || 0;
    const secsParsed = parseInt(inputSeconds, 10) || 0;
    const targetTotalSeconds = minsParsed * 60 + secsParsed;

    const result = editLiveMatchTime(targetTotalSeconds);

    if (!result.success) {
      const boundaryMinutes = Math.floor((result.maxAllowedSeconds ?? 0) / 60);
      if (result.errorReason === "OVER_HALF_TIME") {
        setValidationWarning(
          `1st Half edits are limited to Half-Time (${boundaryMinutes}:00).`,
        );
      } else if (result.errorReason === "OVER_FULL_TIME") {
        setValidationWarning(
          `2nd Half edits are limited to Full-Time (${boundaryMinutes}:00).`,
        );
      }
      return;
    }

    setIsEditModalVisible(false);
  };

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
            <View style={styles.timeRow}>
              <Text style={styles.clockTimer}>
                {formatSecondsToMinutes(liveMatch.elapsedSeconds)}
              </Text>
              {/* Pencil icon button triggers manual time entry modal pass */}
              <TouchableOpacity
                style={styles.editIconBtn}
                onPress={(e) => {
                  e.stopPropagation(); // Prevents play/pause toggles upon clicking edit
                  handleOpenEditModal();
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="pencil" size={13} color="#94A3B8" />
              </TouchableOpacity>
            </View>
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

      {/* Embedded Manual Match Time Adjustment Modal Block */}
      <Modal visible={isEditModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Adjust Game Clock</Text>

            {validationWarning && (
              <View style={styles.warningContainer}>
                <Text style={styles.warningText}>{validationWarning}</Text>
              </View>
            )}

            <View style={styles.inputContainerRow}>
              <View style={styles.fieldColumn}>
                <Text style={styles.inputFieldLabel}>MINUTES</Text>
                <TextInput
                  style={styles.timeInput}
                  keyboardType="number-pad"
                  value={inputMinutes}
                  onChangeText={(val) =>
                    setInputMinutes(val.replace(/[^0-9]/g, ""))
                  }
                  maxLength={3}
                  placeholder="0"
                  placeholderTextColor="#64748B"
                />
              </View>
              <Text style={styles.inputTimeDivider}>:</Text>
              <View style={styles.fieldColumn}>
                <Text style={styles.inputFieldLabel}>SECONDS</Text>
                <TextInput
                  style={styles.timeInput}
                  keyboardType="number-pad"
                  value={inputSeconds}
                  onChangeText={(val) =>
                    setInputSeconds(val.replace(/[^0-9]/g, ""))
                  }
                  maxLength={2}
                  placeholder="00"
                  placeholderTextColor="#64748B"
                />
              </View>
            </View>

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setIsEditModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveModalBtn}
                onPress={handleSaveEditedTime}
                activeOpacity={0.7}
              >
                <Text style={styles.saveBtnText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    backgroundColor: "#060e20", // Brand dark canvas Color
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
    backgroundColor: isActive ? theme.colors.primaryActionBlue : "#060e20",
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
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingLeft: 16,
  },
  clockTimer: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
  },
  editIconBtn: {
    padding: 4,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(11, 19, 38, 0.8)", // Semi-transparent navy backdrop mask
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: theme.colors.background, // Deep Space Navy Background
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border, // Structural outline
  },
  modalTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 16,
  },
  warningContainer: {
    backgroundColor: "rgba(234, 179, 8, 0.15)", // Alert Yellow translucent fill
    borderWidth: 1,
    borderColor: theme.colors.alertYellow,
    padding: 10,
    borderRadius: 6,
    marginBottom: 14,
  },
  warningText: {
    color: theme.colors.alertYellow,
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 16,
  },
  inputContainerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginBottom: 20,
  },
  fieldColumn: {
    alignItems: "center",
    gap: 4,
  },
  inputFieldLabel: {
    color: theme.colors.textSecondary,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  timeInput: {
    width: 72,
    height: 48,
    backgroundColor: theme.colors.surface, // Deep Space Surface
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    color: theme.colors.textPrimary,
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  inputTimeDivider: {
    color: theme.colors.textSecondary,
    fontSize: 24,
    fontWeight: "bold",
    paddingTop: 14,
  },
  modalActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  cancelModalBtn: {
    flex: 1,
    height: 40,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  saveModalBtn: {
    flex: 1,
    height: 40,
    backgroundColor: theme.colors.accentLightBlue, // Vibrant Neon Action Green
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    color: "#0b1326", // Deep space text inversion contrast
    fontSize: 13,
    fontWeight: "bold",
  },
}));
