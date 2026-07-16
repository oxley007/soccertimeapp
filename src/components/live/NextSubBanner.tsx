import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { analyticsService } from "../../services/analytics";
import { usePlayerStore } from "../../store/usePlayerStore";
import { SubstitutionRecommendation } from "../../types/player";
import { PositionChip } from "../ui/PositionChip";

interface NextSubBannerProps {
  onTriggerHardStop: () => void;
}

export const NextSubBanner: React.FC<NextSubBannerProps> = ({
  onTriggerHardStop,
}) => {
  const store = usePlayerStore();
  const [recommendations, setRecommendations] = useState<
    SubstitutionRecommendation[]
  >([]);
  const [hasUnlocked, setHasUnlocked] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  const currentTeamId = store.currentTeamId;
  const matchConfig = store.matchConfig;

  const currentTeamPlayers = useMemo(() => {
    return store.players.filter((p) => p.teamId === currentTeamId);
  }, [store.players, currentTeamId]);

  const currentSubBlockSize =
    matchConfig.subGroupSizeOverride !== null
      ? matchConfig.subGroupSizeOverride
      : store.suggestedSubGroupSize();

  const [localDuration, setLocalDuration] = useState(
    matchConfig.matchDuration.toString(),
  );
  const [localFieldPositions, setLocalFieldPositions] = useState(
    matchConfig.totalFieldPositions.toString(),
  );

  // ✨ Shared routine to pull recommendations and charge a token
  const loadRecommendationsFromStore = () => {
    const response = store.requestPaidSubstitutionRecommendation();
    if (!response.success) {
      onTriggerHardStop();
      return false;
    }

    if (response.data && Array.isArray(response.data)) {
      setRecommendations(response.data);
    } else if (response.data) {
      setRecommendations([response.data as any]);
    } else {
      setRecommendations([]);
    }
    setHasUnlocked(true);
    return true;
  };

  const handleRevealRecommendations = () => {
    // 📊 Fire analytics utilizing your exact type contract fields:
    analyticsService.trackEvent("ROTATION_SUGGESTION_REQUESTED", {
      availableBenchCount: store.players.filter(
        (p) => p.teamId === currentTeamId && p.currentStatus === "sub",
      ).length,
      activeFieldCount: store.players.filter(
        (p) => p.teamId === currentTeamId && p.currentStatus === "onField",
      ).length,
      tokenBalanceRemaining: store.tokens ?? 0,
    });

    loadRecommendationsFromStore();
  };

  // ✨ NEW: Paid refresh handler that charges an extra credit to recalculate on demand
  const handlePaidRefresh = () => {
    // 📊 Fire analytics utilizing your exact type contract fields:
    analyticsService.trackEvent("ROTATION_SUGGESTION_REQUESTED", {
      availableBenchCount: store.players.filter(
        (p) => p.teamId === currentTeamId && p.currentStatus === "sub",
      ).length,
      activeFieldCount: store.players.filter(
        (p) => p.teamId === currentTeamId && p.currentStatus === "onField",
      ).length,
      tokenBalanceRemaining: store.tokens ?? 0,
    });

    const success = loadRecommendationsFromStore();
    if (success) {
      Alert.alert(
        "Refreshed",
        "Recommendations re-calculated. 1 Token deducted.",
      );
    }
  };

  const handleApplySingleSwap = (
    rec: SubstitutionRecommendation,
    index: number,
  ) => {
    const offName =
      store.players.find((p) => p.id === rec.playerOffId)?.name || "Player";
    const onName =
      store.players.find((p) => p.id === rec.playerOnId)?.name || "Player";

    store.executeSingleSubstitution(rec.playerOffId, rec.playerOnId);
    Alert.alert(
      "Sub Applied",
      `${onName} has replaced ${offName} on the field.`,
    );

    setRecommendations((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleClear = () => {
    setRecommendations([]);
    if (hasUnlocked) setHasUnlocked(false);
  };

  const handleSaveSettings = () => {
    const duration = parseInt(localDuration) || 40;
    const positions = parseInt(localFieldPositions) || 7;
    store.updateMatchConfig({
      matchDuration: duration,
      totalFieldPositions: positions,
    });
    setSettingsVisible(false);
    Alert.alert("Success", "Match parameters updated cleanly.");
  };

  const handleUpdateSubGroupSizeOverride = (size: number | null) => {
    store.updateMatchConfig({ subGroupSizeOverride: size });
  };

  const getPreviewInterval = (forcedSize: number | null) => {
    const currentPlayersCount = currentTeamPlayers.length;
    const { totalFieldPositions, includeGoalie, matchDuration } = matchConfig;

    const activeFieldSpots = includeGoalie
      ? totalFieldPositions
      : Math.max(1, totalFieldPositions - 1);
    const activeSquadPool = includeGoalie
      ? currentPlayersCount
      : Math.max(1, currentPlayersCount - 1);

    if (activeSquadPool <= activeFieldSpots) return matchDuration;

    let finalSize = forcedSize;
    if (finalSize === null) {
      const benchSize = activeSquadPool - activeFieldSpots;
      finalSize = benchSize <= 1 ? 1 : benchSize >= 6 ? 3 : 2;
    }

    return (matchDuration / activeSquadPool) * finalSize;
  };

  // Check if we found fewer candidates than the block size target
  const showShortfallWarning =
    hasUnlocked &&
    recommendations.length > 0 &&
    recommendations.length < currentSubBlockSize;

  return (
    <View style={styles.container}>
      {/* --- SETTINGS DROPDOWN ACCORDION DRAWER --- */}
      {settingsVisible && (
        <View style={styles.settingsDropdown}>
          <Text style={styles.formLabel}>Configure Match Parameters:</Text>
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.formSubLabel}>Total Game Time (mins)</Text>
              <TextInput
                style={styles.input}
                value={localDuration}
                onChangeText={setLocalDuration}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.formSubLabel}>
                Format (e.g., 5, 7, 9, 11)
              </Text>
              <TextInput
                style={styles.input}
                value={localFieldPositions}
                onChangeText={setLocalFieldPositions}
                keyboardType="number-pad"
              />
            </View>
          </View>

          <Text style={[styles.formLabel, { marginTop: 10 }]}>
            Sub Block Rotation Strategy:
          </Text>
          <Text style={styles.formSubLabel}>
            How many players do you want to sub off at the same time?
          </Text>

          <View
            style={[styles.positionSelectorRow, { flexWrap: "wrap", gap: 6 }]}
          >
            <PositionChip
              label="Auto"
              isActive={matchConfig.subGroupSizeOverride === null}
              onPress={() => handleUpdateSubGroupSizeOverride(null)}
              subText={`(every ${getPreviewInterval(null).toFixed(0)}m)`}
            />
            <PositionChip
              label="1 Sub"
              isActive={matchConfig.subGroupSizeOverride === 1}
              onPress={() => handleUpdateSubGroupSizeOverride(1)}
              subText={`(every ${getPreviewInterval(1).toFixed(0)}m)`}
            />
            <PositionChip
              label="Pairs (2)"
              isActive={matchConfig.subGroupSizeOverride === 2}
              onPress={() => handleUpdateSubGroupSizeOverride(2)}
              subText={`(every ${getPreviewInterval(2).toFixed(0)}m)`}
            />
            <PositionChip
              label="Trios (3)"
              isActive={matchConfig.subGroupSizeOverride === 3}
              onPress={() => handleUpdateSubGroupSizeOverride(3)}
              subText={`(every ${getPreviewInterval(3).toFixed(0)}m)`}
            />
            <PositionChip
              label="Quads (4)"
              isActive={matchConfig.subGroupSizeOverride === 4}
              onPress={() => handleUpdateSubGroupSizeOverride(4)}
              subText={`(every ${getPreviewInterval(4).toFixed(0)}m)`}
            />
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity onPress={() => setSettingsVisible(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={handleSaveSettings}
            >
              <Text style={styles.submitBtnText}>Save Parameters</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* --- ROTATION LIST CANVAS RECOMMENDATIONS CONTAINER --- */}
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
                {/* ✨ NEW: Colored wrapper styling your active variable number parameter */}
                <Text style={styles.yellowTextHighlight}>
                  {currentSubBlockSize}{" "}
                  {currentSubBlockSize === 1 ? "sub" : "subs"}
                </Text>{" "}
                at each sub block.{" "}
                <Text
                  style={styles.changeSettingsLinkText}
                  onPress={() => setSettingsVisible(!settingsVisible)}
                >
                  (change settings)
                </Text>
              </Text>
            </View>

            <TouchableOpacity style={styles.clearBtnLink} onPress={handleClear}>
              <Text style={styles.clearLinkText}>Clear View</Text>
            </TouchableOpacity>
          </View>

          {/* ✨ NEW: Intelligent short-pool shortfall indicator warning message */}
          {showShortfallWarning && (
            <View style={styles.shortfallWarningContainer}>
              <Ionicons name="information-circle" size={14} color="#F59E0B" />
              <Text style={styles.shortfallWarningText}>
                Only {recommendations.length} bench players currently have less
                playtime than players on the field.
              </Text>
            </View>
          )}

          {!recommendations || recommendations.length === 0 ? (
            <Text style={styles.emptyText}>
              Roster balances match engine metrics cleanly.
            </Text>
          ) : (
            recommendations.map((rec, index) => {
              const pOff = store.players.find((p) => p.id === rec.playerOffId);
              const pOn = store.players.find((p) => p.id === rec.playerOnId);

              return (
                <View
                  key={`${rec.playerOffId}-${index}`}
                  style={styles.recRowItemCard}
                >
                  <View style={styles.swapDetailsColumns}>
                    <View style={styles.playerColumnInfo}>
                      <Text style={styles.labelOff}>🔴 SUB-OFF</Text>
                      <Text style={styles.pName} numberOfLines={1}>
                        {pOff?.name}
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
                        {pOn?.name}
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
                    <Ionicons
                      name="swap-horizontal"
                      size={18}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>
                </View>
              );
            })
          )}

          {/* Actionable Paid Recalculate Refresh Button at foot of recommendations list */}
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
  revealText: { color: "#F8FAFC", fontWeight: "700", fontSize: 14 },
  subTextInfo: { color: "#64748B", fontSize: 11, marginTop: 2 },
  costBadge: {
    color: "#38BDF8",
    fontSize: 12,
    fontWeight: "600",
    backgroundColor: "#0C4A6E",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  resultBox: { padding: 12 },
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
  clearBtnLink: { padding: 2 },
  clearLinkText: { color: "#EF4444", fontSize: 11, fontWeight: "600" },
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
  playerColumnInfo: { flex: 1 },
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
  pName: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
  pMinutesMetric: { color: "#64748B", fontSize: 10, marginTop: 1 },
  arrowIconDirection: { color: "#475569", fontSize: 14, paddingHorizontal: 4 },
  actionIconButton: {
    backgroundColor: "#2563EB",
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

  // Shortfall warning styling definitions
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

  // Refresh button styling definitions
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

  // --- INLINE MATCH PARAMETERS DROPDOWN STYLE MAPS ---
  settingsDropdown: {
    backgroundColor: "#0F172A",
    padding: 14,
    borderRadius: 8,
    margin: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  formLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
  },
  formSubLabel: {
    color: "#64748B",
    fontSize: 10,
    marginBottom: 6,
    marginTop: 1,
  },
  inputRow: { flexDirection: "row", gap: 8, marginBottom: 10, marginTop: 8 },
  input: {
    backgroundColor: "#1E293B",
    color: "#F8FAFC",
    padding: 10,
    borderRadius: 6,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#334155",
  },
  positionSelectorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
    marginBottom: 6,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
  },
  cancelText: { color: "#EF4444", fontSize: 12, fontWeight: "600" },
  applyBtn: {
    backgroundColor: "#0284C7",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: "center",
  },
  submitBtnText: { color: "#F8FAFC", fontSize: 13, fontWeight: "700" },
  yellowTextHighlight: {
    color: "#EAB308", // Matches your warning alert icon background token precisely
    fontWeight: "700", // Made bold so it pops out clearly as a primary dashboard parameter
  },
});
