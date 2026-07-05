import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MatchConfig, Player } from "../../types/player";
import { InfoTooltip } from "../ui/InfoTooltip";

interface MatchMetricsCardProps {
  teamName: string;
  matchConfig: MatchConfig;
  currentTeamPlayers: Player[];
  targetPlaytime: number;
  optimalSubGroup: number;
  rotationInterval: number;
  onToggleGoalie: () => void;
  onOpenSettings: () => void;
  renderSettingsDropdown: React.ReactNode;
}

export function MatchMetricsCard({
  teamName,
  matchConfig,
  currentTeamPlayers,
  targetPlaytime,
  optimalSubGroup,
  rotationInterval,
  onToggleGoalie,
  onOpenSettings,
  renderSettingsDropdown,
}: MatchMetricsCardProps) {
  const [showPlaytimeInfo, setShowPlaytimeInfo] = useState(false);
  const [showSubBlockInfo, setShowSubBlockInfo] = useState(false);

  return (
    <View style={styles.dashboardCard}>
      <View style={styles.headerRow}>
        <Text style={styles.dashboardTitle}>
          {teamName} — {matchConfig.totalFieldPositions}v
          {matchConfig.totalFieldPositions} ({matchConfig.matchDuration}m)
        </Text>
        <TouchableOpacity style={{ padding: 4 }} onPress={onOpenSettings}>
          <Text style={styles.settingsLinkText}>⚙️ Edit Setting</Text>
        </TouchableOpacity>
      </View>

      {renderSettingsDropdown ? (
        renderSettingsDropdown
      ) : (
        <View style={{ width: "100%" }}>
          <View style={styles.gridRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricValue}>
                {currentTeamPlayers.length}
              </Text>
              <Text style={styles.metricLabel}>Roster Count</Text>
            </View>

            <View style={styles.metricBox}>
              <Text style={styles.metricValue}>
                {targetPlaytime.toFixed(1)}m
              </Text>
              <TouchableOpacity
                style={styles.infoTrigger}
                onPress={() => setShowPlaytimeInfo(!showPlaytimeInfo)}
                activeOpacity={0.7}
              >
                <Text style={styles.metricLabel}>Game Min/Player</Text>
                <View style={styles.infoIconCircle}>
                  <Text style={styles.infoIconText}>i</Text>
                </View>
              </TouchableOpacity>
              {showPlaytimeInfo && (
                <InfoTooltip text="How many minutes each player gets if everyone plays the same amount of time." />
              )}
            </View>

            <View style={styles.metricBox}>
              <Text style={styles.metricValue}>
                {optimalSubGroup}{" "}
                {matchConfig.subGroupSizeOverride !== null ? "🔒" : "(Auto)"}
              </Text>
              <TouchableOpacity
                style={styles.infoTrigger}
                onPress={() => setShowSubBlockInfo(!showSubBlockInfo)}
                activeOpacity={0.7}
              >
                <Text style={styles.metricLabel}>Sub Block Size</Text>
                <View style={styles.infoIconCircle}>
                  <Text style={styles.infoIconText}>i</Text>
                </View>
              </TouchableOpacity>
              {showSubBlockInfo && (
                <InfoTooltip
                  positionStyle="right"
                  text="The number of players you change at once, and how many minutes between each substitution break."
                />
              )}
              <Text style={styles.badge}>
                ⏱️ Every {rotationInterval.toFixed(1)}m
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.editBtnFullWidth}
            onPress={onOpenSettings}
          >
            <Text style={styles.editBtnFullWidthText}>
              ⚙️ Edit Match Settings
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.toggleBtn,
          matchConfig.includeGoalie && styles.toggleBtnActive,
        ]}
        onPress={onToggleGoalie}
      >
        <Text style={styles.toggleBtnText}>
          {matchConfig.includeGoalie
            ? "Including Goalie in playtime per player"
            : "Goalie Excluded (Plays 100%)"}
        </Text>
      </TouchableOpacity>

      <View style={styles.infoBanner}>
        <Text style={styles.infoBannerText}>
          {matchConfig.includeGoalie
            ? "ℹ️ Currently, the playtime per player includes the goalie and assumes the goalie will be rotated to play outfield at some stage during the game."
            : "ℹ️ Currently, the playtime per player total excludes the goalie and assumes the goalie will play 100% in goal."}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dashboardCard: {
    backgroundColor: "#1E293B",
    padding: 14,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dashboardTitle: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "700",
    flex: 1,
  },
  settingsLinkText: {
    color: "#38BDF8",
    fontSize: 12,
    fontWeight: "600",
  },
  gridRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  metricBox: {
    alignItems: "center",
    flex: 1,
  },
  metricValue: {
    color: "#38BDF8",
    fontSize: 20,
    fontWeight: "800",
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 2,
  },
  infoTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 2,
  },
  infoIconCircle: {
    backgroundColor: "#334155",
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#475569",
  },
  infoIconText: {
    color: "#38BDF8",
    fontSize: 9,
    fontWeight: "800",
    fontStyle: "italic",
    lineHeight: 11,
  },
  badge: {
    color: "#10B981",
    fontSize: 10,
    fontWeight: "700",
    marginTop: 6,
    backgroundColor: "#064E3B",
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#047857",
    textAlign: "center",
  },
  editBtnFullWidth: {
    backgroundColor: "#0F172A",
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    marginTop: 4,
    width: "100%",
  },
  editBtnFullWidthText: {
    color: "#38BDF8",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  toggleBtn: {
    backgroundColor: "#334155",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  toggleBtnActive: {
    backgroundColor: "#0284C7",
  },
  toggleBtnText: {
    color: "#F8FAFC",
    fontSize: 12,
    fontWeight: "600",
  },
  infoBanner: {
    backgroundColor: "#0F172A",
    padding: 10,
    borderRadius: 6,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  infoBannerText: {
    color: "#94A3B8",
    fontSize: 11,
    lineHeight: 16,
    fontStyle: "italic",
  },
});
