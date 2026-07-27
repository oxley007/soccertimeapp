import { Ionicons } from "@expo/vector-icons";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
// 🦄 Unistyles v3: Drop runtime hooks, map directly to Unistyles-backed StyleSheet
import { StyleSheet } from "react-native-unistyles";
import { analyticsService } from "../../services/analytics";
import { usePlayerStore } from "../../store/usePlayerStore";
import { SubstitutionRecommendation } from "../../types/player";
import { MatchSettingsAccordion } from "./MatchSettingsAccordion";

interface LiveMatchNextSubPanelProps {
  onTriggerHardStop: () => void;
}

export const LiveMatchNextSubPanel = forwardRef<
  { triggerReveal: () => void },
  LiveMatchNextSubPanelProps
>(({ onTriggerHardStop }, ref) => {
  const currentTeamId = usePlayerStore((state) => state.currentTeamId);
  const matchConfig = usePlayerStore((state) => state.matchConfig);
  const players = usePlayerStore((state) => state.players);
  const tokens = usePlayerStore((state) => state.tokens);

  const suggestedSubGroupSize = usePlayerStore(
    (state) => state.suggestedSubGroupSize,
  );
  const calculateRotationInterval = usePlayerStore(
    (state) => state.calculateRotationInterval,
  );
  const updateMatchConfig = usePlayerStore((state) => state.updateMatchConfig);
  const executeSingleSubstitution = usePlayerStore(
    (state) => state.executeSingleSubstitution,
  );
  const requestPaidSubstitutionRecommendation = usePlayerStore(
    (state) => state.requestPaidSubstitutionRecommendation,
  );

  const calculateRotationIntervalForPreview = usePlayerStore(
    (state) => state.calculateRotationIntervalForPreview,
  );

  const [recommendations, setRecommendations] = useState<
    SubstitutionRecommendation[]
  >([]);
  const [hasUnlocked, setHasUnlocked] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  const currentSubBlockSize = useMemo(() => {
    return matchConfig.subGroupSizeOverride !== null
      ? matchConfig.subGroupSizeOverride
      : suggestedSubGroupSize();
  }, [matchConfig.subGroupSizeOverride, suggestedSubGroupSize]);

  const [localDuration, setLocalDuration] = useState(
    matchConfig.matchDuration.toString(),
  );
  const [localFieldPositions, setLocalFieldPositions] = useState(
    matchConfig.totalFieldPositions.toString(),
  );

  useEffect(() => {
    setLocalDuration(matchConfig.matchDuration.toString());
    setLocalFieldPositions(matchConfig.totalFieldPositions.toString());
  }, [matchConfig.matchDuration, matchConfig.totalFieldPositions]);

  useImperativeHandle(ref, () => ({
    triggerReveal() {
      handleRevealRecommendations();
    },
  }));

  const loadRecommendationsFromStore = () => {
    const response = requestPaidSubstitutionRecommendation();
    if (!response.success) {
      onTriggerHardStop();
      return false;
    }
    setRecommendations(
      Array.isArray(response.data)
        ? response.data
        : response.data
          ? [response.data as any]
          : [],
    );
    setHasUnlocked(true);
    return true;
  };

  const handleRevealRecommendations = () => {
    analyticsService.trackEvent("ROTATION_SUGGESTION_REQUESTED", {
      availableBenchCount: players.filter(
        (p) => p.teamId === currentTeamId && p.currentStatus === "sub",
      ).length,
      activeFieldCount: players.filter(
        (p) => p.teamId === currentTeamId && p.currentStatus === "onField",
      ).length,
      tokenBalanceRemaining: tokens ?? 0,
    });
    loadRecommendationsFromStore();
  };

  const handlePaidRefresh = () => {
    const success = loadRecommendationsFromStore();
    if (success)
      Alert.alert(
        "Refreshed",
        "Recommendations re-calculated. 1 Token deducted.",
      );
  };

  const handleApplySingleSwap = (
    rec: SubstitutionRecommendation,
    index: number,
  ) => {
    const offName =
      players.find((p) => p.id === rec.playerOffId)?.name || "Player";
    const onName =
      players.find((p) => p.id === rec.playerOnId)?.name || "Player";
    executeSingleSubstitution(rec.playerOffId, rec.playerOnId);
    Alert.alert(
      "Sub Applied",
      `${onName} has replaced ${offName} on the field.`,
    );
    setRecommendations((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveSettings = () => {
    updateMatchConfig({
      matchDuration: parseInt(localDuration, 10) || 40,
      totalFieldPositions: parseInt(localFieldPositions, 10) || 7,
    });
    setSettingsVisible(false);
    Alert.alert("Success", "Match parameters updated cleanly.");
  };

  // 2. Clear out the old mutating layout code block and use the pure store computation
  const getPreviewIntervalText = (forcedSize: number | null) => {
    const computedInterval = calculateRotationIntervalForPreview(forcedSize);
    return `(every ${computedInterval.toFixed(0)}m)`;
  };

  if (!hasUnlocked) return null;

  return (
    <View style={styles.container}>
      {settingsVisible && (
        <MatchSettingsAccordion
          matchConfig={matchConfig}
          localDuration={localDuration}
          localFieldPositions={localFieldPositions}
          setLocalDuration={setLocalDuration}
          setLocalFieldPositions={setLocalFieldPositions}
          handleUpdateSubGroupSizeOverride={(size: number | null) =>
            updateMatchConfig({ subGroupSizeOverride: size })
          }
          getPreviewIntervalText={getPreviewIntervalText}
          setSettingsVisible={setSettingsVisible}
          handleSaveSettings={handleSaveSettings}
        />
      )}

      <View style={styles.resultBox}>
        <View style={styles.headerInfoMetricsLine}>
          <View style={styles.textWithIconWrapper}>
            <View style={styles.iconBgContainer}>
              <Ionicons name="alert" size={12} color="#0b1326" />
            </View>
            <Text style={styles.blockGoalTitle}>
              Currently set to swap{" "}
              <Text style={styles.yellowTextHighlight}>
                {currentSubBlockSize}{" "}
                {currentSubBlockSize === 1 ? "sub" : "subs"}
              </Text>{" "}
              at each block.{" "}
              <TouchableOpacity
                onPress={() => setSettingsVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.changeSettingsLinkText}>
                  (tap settings to change)
                </Text>
              </TouchableOpacity>
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setRecommendations([]);
              setHasUnlocked(false);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.clearLinkText}>Clear View</Text>
          </TouchableOpacity>
        </View>

        {recommendations.length > 0 &&
          recommendations.length < currentSubBlockSize && (
            <View style={styles.shortfallWarningContainer}>
              <Ionicons name="information-circle" size={14} color="#EAB308" />
              <Text style={styles.shortfallWarningText}>
                Only {recommendations.length} bench players currently have less
                playtime than field players.
              </Text>
            </View>
          )}

        {recommendations.length === 0 ? (
          <Text style={styles.emptyText}>
            Roster balances match engine metrics cleanly.
          </Text>
        ) : (
          recommendations.map((rec, index) => (
            <View
              key={`${rec.playerOffId}-${index}`}
              style={styles.recRowItemCard}
            >
              <View style={styles.swapDetailsColumns}>
                <View style={styles.playerColumnInfo}>
                  <Text style={styles.labelOff}>🔴 SUB-OFF</Text>
                  <Text style={styles.pName} numberOfLines={1}>
                    {players.find((p) => p.id === rec.playerOffId)?.name}
                  </Text>
                  <Text style={styles.pMinutesMetric}>
                    {rec.playerOffMinutes} mins played
                  </Text>
                </View>

                <Text style={styles.arrowIconDirection}>➔</Text>
                <View style={styles.playerColumnInfo}>
                  <Text style={styles.labelOn}>
                    🟢 SUB-ON ({rec.targetZone})
                  </Text>
                  <Text style={styles.pName} numberOfLines={1}>
                    {players.find((p) => p.id === rec.playerOnId)?.name}
                  </Text>
                  <Text style={styles.pMinutesMetric}>
                    {rec.playerOnMinutes} total match mins
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.actionIconButton}
                onPress={() => handleApplySingleSwap(rec, index)}
                activeOpacity={0.7}
              >
                <Ionicons name="swap-horizontal" size={18} color="#0b1326" />
              </TouchableOpacity>
            </View>
          ))
        )}
        <TouchableOpacity
          style={styles.refreshPaidButton}
          onPress={handlePaidRefresh}
          activeOpacity={0.7}
        >
          <Ionicons
            name="refresh"
            size={14}
            color="#38BDF8"
            style={styles.refreshIconSpacing}
          />
          <Text style={styles.refreshPaidButtonText}>
            Recalculate & Refresh Suggestions
          </Text>
          <Text style={styles.refreshCostBadge}>🪙 1</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const styles = StyleSheet.create((theme) => ({
  container: {
    marginHorizontal: theme.margins.md,
    marginVertical: 12,
    backgroundColor: theme.colors.surface, // Brand Space Surface Layer: #131b2e
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.border, // Structural Border Layer: #31394d
  },
  resultBox: {
    padding: 12,
  },
  headerInfoMetricsLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    paddingBottom: 8,
    gap: 12,
  },
  textWithIconWrapper: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    gap: 8,
  },
  iconBgContainer: {
    backgroundColor: theme.colors.alertYellow, // Alert High-Contrast Yellow: #EAB308
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  blockGoalTitle: {
    color: theme.colors.textSecondary, // Muted Slate Text Profile: #94A3B8
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
    lineHeight: 16,
  },
  changeSettingsLinkText: {
    color: theme.colors.accentLightBlue, // Accent Light Blue: #38BDF8
    fontWeight: "600",
  },
  clearLinkText: {
    color: theme.colors.danger, // Destructive Alert Red: #ef4444
    fontSize: 11,
    fontWeight: "600",
  },
  recRowItemCard: {
    backgroundColor: "#060e20", // brand-input canvas blend layer background
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  swapDetailsColumns: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 4,
  },
  playerColumnInfo: {
    flex: 1,
  },
  labelOff: {
    fontSize: 10,
    fontWeight: "bold",
    color: theme.colors.danger,
    marginBottom: 1,
  },
  labelOn: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#10B981", // Standard success metrics green status label
    marginBottom: 1,
  },
  pName: {
    color: theme.colors.textPrimary, // High Contrast White Text Output: #FFFFFF
    fontSize: 13,
    fontWeight: "600",
  },
  pMinutesMetric: {
    color: "#64748B",
    fontSize: 10,
    marginTop: 1,
  },
  arrowIconDirection: {
    color: "#475569",
    fontSize: 14,
    paddingHorizontal: 4,
  },
  actionIconButton: {
    backgroundColor: theme.colors.primaryActionBlue, // 🎯 Synchronised perfectly to our glowing Highlighter Volt color spec (#d7ff00)
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    color: theme.colors.textSecondary,
    textAlign: "center",
    fontSize: 13,
    paddingVertical: 12,
  },
  shortfallWarningContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(234, 179, 8, 0.12)", // Warning overlay container
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.25)",
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
    gap: 6,
  },
  shortfallWarningText: {
    color: theme.colors.alertYellow,
    fontSize: 11,
    fontWeight: "500",
    flexShrink: 1,
  },
  refreshPaidButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(2, 132, 199, 0.15)", // Translucent paid tier container
    borderWidth: 1,
    borderColor: theme.colors.accentLightBlue,
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: 6,
  },
  refreshIconSpacing: {
    marginRight: 4,
  },
  refreshPaidButtonText: {
    color: theme.colors.accentLightBlue,
    fontSize: 12,
    fontWeight: "600",
  },
  refreshCostBadge: {
    color: "#0b1326", // Strict high-contrast overlap text
    fontSize: 10,
    fontWeight: "700",
    backgroundColor: theme.colors.accentLightBlue,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  yellowTextHighlight: {
    color: theme.colors.alertYellow,
    fontWeight: "700",
  },
}));
