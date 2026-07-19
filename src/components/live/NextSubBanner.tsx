import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { analyticsService } from "../../services/analytics";
import { usePlayerStore } from "../../store/usePlayerStore";
import { SubstitutionRecommendation } from "../../types/player";
import { MatchSettingsAccordion } from "./MatchSettingsAccordion";

interface NextSubBannerProps {
  onTriggerHardStop: () => void;
}

export const NextSubBanner: React.FC<NextSubBannerProps> = ({
  onTriggerHardStop,
}) => {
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

  const getPreviewIntervalText = (forcedSize: number | null) => {
    const originalOverride = matchConfig.subGroupSizeOverride;
    updateMatchConfig({ subGroupSizeOverride: forcedSize });
    const computedInterval = calculateRotationInterval();
    updateMatchConfig({ subGroupSizeOverride: originalOverride });
    return `(every ${computedInterval.toFixed(0)}m)`;
  };

  return (
    <View style={styles.container}>
      {settingsVisible && (
        <MatchSettingsAccordion
          matchConfig={matchConfig}
          localDuration={localDuration}
          localFieldPositions={localFieldPositions}
          setLocalDuration={setLocalDuration}
          setLocalFieldPositions={setLocalFieldPositions}
          // ✨ Explicitly typed (size: number | null)
          handleUpdateSubGroupSizeOverride={(size: number | null) =>
            updateMatchConfig({ subGroupSizeOverride: size })
          }
          getPreviewIntervalText={getPreviewIntervalText}
          setSettingsVisible={setSettingsVisible}
          handleSaveSettings={handleSaveSettings}
        />
      )}

      {!hasUnlocked ? (
        <TouchableOpacity
          style={styles.revealButton}
          onPress={handleRevealRecommendations}
        >
          <View>
            <Text style={styles.revealText}>
              💡 Suggest Next Rotation Block
            </Text>
            <Text style={styles.subTextInfo}>
              Current Swap Size Goal: {currentSubBlockSize} players
            </Text>
          </View>
          <Text style={styles.costBadge}>Cost: 1 Token</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.resultBox}>
          <View style={styles.headerInfoMetricsLine}>
            <View style={styles.textWithIconWrapper}>
              <View style={styles.iconBgContainer}>
                <Ionicons name="alert" size={12} color="#0F172A" />
              </View>
              <Text style={styles.blockGoalTitle}>
                Currently set to swap{" "}
                <Text style={styles.yellowTextHighlight}>
                  {currentSubBlockSize}{" "}
                  {currentSubBlockSize === 1 ? "sub" : "subs"}
                </Text>{" "}
                at each block.{" "}
                <Text
                  style={styles.changeSettingsLinkText}
                  onPress={() => setSettingsVisible(!settingsVisible)}
                >
                  (change settings)
                </Text>
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setRecommendations([]);
                setHasUnlocked(false);
              }}
            >
              <Text style={styles.clearLinkText}>Clear View</Text>
            </TouchableOpacity>
          </View>

          {hasUnlocked &&
            recommendations.length > 0 &&
            recommendations.length < currentSubBlockSize && (
              <View style={styles.shortfallWarningContainer}>
                <Ionicons name="information-circle" size={14} color="#F59E0B" />
                <Text style={styles.shortfallWarningText}>
                  Only {recommendations.length} bench players currently have
                  less playtime than field players.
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
                >
                  <Ionicons name="swap-horizontal" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))
          )}
          <TouchableOpacity
            style={styles.refreshPaidButton}
            onPress={handlePaidRefresh}
          >
            <Ionicons
              name="refresh"
              size={14}
              color="#38BDF8"
              style={{ marginRight: 4 }}
            />
            <Text style={styles.refreshPaidButtonText}>
              Recalculate & Refresh Suggestions
            </Text>
            <Text style={styles.refreshCostBadge}>🪙 1</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 12,
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: "#334155",
  },
  revealButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
  },
  revealText: {
    color: "#F8FAFC",
    fontWeight: "700",
    fontSize: 14,
  },
  subTextInfo: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 2,
  },
  costBadge: {
    color: "#38BDF8",
    fontSize: 12,
    fontWeight: "600",
    backgroundColor: "#0C4A6E",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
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
    borderColor: "#334155",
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
    backgroundColor: "#EAB308",
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  blockGoalTitle: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
    lineHeight: 16,
  },
  changeSettingsLinkText: {
    color: "#38BDF8",
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  clearLinkText: {
    color: "#EF4444",
    fontSize: 11,
    fontWeight: "600",
  },
  recRowItemCard: {
    backgroundColor: "#0F172A",
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#1E293B",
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
    color: "#EF4444",
    marginBottom: 1,
  },
  labelOn: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#10B981",
    marginBottom: 1,
  },
  pName: {
    color: "#FFFFFF",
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
    backgroundColor: "#0284C7",
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    color: "#94A3B8",
    textAlign: "center",
    fontSize: 13,
    paddingVertical: 12,
  },
  shortfallWarningContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#78350F20",
    borderWidth: 1,
    borderColor: "#F59E0B40",
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
    gap: 6,
  },
  shortfallWarningText: {
    color: "#FBBF24",
    fontSize: 11,
    fontWeight: "500",
    flexShrink: 1,
  },
  refreshPaidButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0C4A6E",
    borderWidth: 1,
    borderColor: "#0284C7",
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: 6,
  },
  refreshPaidButtonText: {
    color: "#38BDF8",
    fontSize: 12,
    fontWeight: "600",
  },
  refreshCostBadge: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "700",
    backgroundColor: "#0284C7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  yellowTextHighlight: {
    color: "#EAB308",
    fontWeight: "700",
  },
});
