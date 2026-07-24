import { Ionicons } from "@expo/vector-icons";
import { memo, useCallback, useMemo } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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

    return (
      <View
        style={[styles.windowChip, isCurrentWindow && styles.windowChipActive]}
      >
        <Text
          style={[
            styles.windowChipText,
            isCurrentWindow && styles.windowChipTextActive,
          ]}
        >
          {windowStr}
        </Text>
      </View>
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
          onPress={onTogglePlayPause}
          activeOpacity={0.75}
        >
          <View style={styles.clockTimeWrapper}>
            <Text style={styles.clockTimer}>
              {formatSecondsToMinutes(liveMatch.elapsedSeconds)}
            </Text>

            <View
              style={[
                styles.periodBadge,
                liveMatch.isActive && styles.periodBadgeActive,
              ]}
            >
              <Text style={styles.periodText}>{periodLabel}</Text>
            </View>
          </View>

          {/* 🔘 FIXED: Horizontal layout combining Ionicons vectors alongside your literal text labels */}
          <View
            style={[
              styles.prominentPlayButton,
              liveMatch.isActive
                ? styles.btnActiveStyle
                : styles.btnPausedStyle,
            ]}
          >
            <View style={styles.playButtonContentRow}>
              <Ionicons
                name={liveMatch.isActive ? "pause" : "play"}
                size={12}
                color={liveMatch.isActive ? "#FFFFFF" : "#0F172A"}
              />
              <Text
                style={[
                  styles.prominentPlayButtonText,
                  liveMatch.isActive && styles.btnActiveText,
                ]}
              >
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

const styles = StyleSheet.create({
  headerSection: {
    backgroundColor: "#1E293B",
    padding: 12,
    borderBottomWidth: 1,
    borderColor: "#334155",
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
    backgroundColor: "#0F172A",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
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
    color: "#38BDF8",
    fontSize: 16,
    fontWeight: "700",
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  scoreValue: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "800",
  },
  teamCode: {
    color: "#94A3B8",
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
    color: "#94A3B8",
    fontSize: 8,
    fontWeight: "700",
    textAlign: "right",
  },
  analyticsValue: {
    color: "#38BDF8",
    fontSize: 18,
    fontWeight: "800",
    marginTop: 2,
  },
  analyticsUnit: {
    fontSize: 11,
    color: "#94A3B8",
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
  windowChip: {
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  windowChipActive: {
    backgroundColor: "#0284C7",
    borderColor: "#38BDF8",
  },
  windowChipText: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "600",
  },
  windowChipTextActive: {
    color: "#F8FAFC",
    fontWeight: "700",
  },
  clockContainer: {
    flex: 1.2,
    backgroundColor: "#1E293B",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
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
    color: "#F8FAFC",
    fontSize: 22,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
  },
  periodBadge: {
    backgroundColor: "#334155",
    paddingVertical: 1,
    paddingHorizontal: 6,
    borderRadius: 4,
    marginTop: 2,
  },
  periodBadgeActive: {
    backgroundColor: "rgba(16, 185, 129, 0.2)",
  },
  periodText: {
    color: "#94A3B8",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  playButtonContentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6, // Crisp spatial gap separating the vector icon from your uppercase text label
  },
  prominentPlayButton: {
    width: "100%",
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  prominentPlayButtonText: {
    color: "#0F172A",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  btnPausedStyle: {
    backgroundColor: "#10B981", // Success Green palette token
  },
  btnActiveStyle: {
    backgroundColor: "#EF4444", // Alert Red palette token
  },
  btnActiveText: {
    color: "#FFFFFF",
  },
});
