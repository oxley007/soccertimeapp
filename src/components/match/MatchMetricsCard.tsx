import { Ionicons } from "@expo/vector-icons";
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
  hideEditActions?: boolean; // 🟢 Prop to control the visual mode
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
  hideEditActions = false, // Defaults to false to remain safe for index.tsx
}: MatchMetricsCardProps) {
  const [showPlaytimeInfo, setShowPlaytimeInfo] = useState(false);
  const [showSubBlockInfo, setShowSubBlockInfo] = useState(false);

  return (
    <View
      style={[
        styles.dashboardCard,
        hideEditActions && styles.settingsScreenOverride,
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.dashboardTitle}>
          {teamName} — {matchConfig.totalFieldPositions}v
          {matchConfig.totalFieldPositions} ({matchConfig.matchDuration}m)
        </Text>

        {/* 🟢 Hide header edit action when hideEditActions is active */}
        {!hideEditActions && (
          <TouchableOpacity style={{ padding: 4 }} onPress={onOpenSettings}>
            <Text style={styles.settingsLinkText}>⚙️ Edit Setting</Text>
          </TouchableOpacity>
        )}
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
                Sub Every {rotationInterval.toFixed(0)}min
              </Text>
            </View>
          </View>

          {/* 🟢 Hide full width edit action button when hideEditActions is active */}
          {!hideEditActions && (
            <TouchableOpacity
              style={styles.editBtnFullWidth}
              onPress={onOpenSettings}
            >
              <Text style={styles.editBtnFullWidthText}>
                ⚙️ Edit Match Settings
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* --- REFACTORED GOALIE CHECKBOX ROW --- */}
      <TouchableOpacity
        style={styles.checkboxTouchContainer}
        onPress={onToggleGoalie}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.checkboxBase,
            matchConfig.includeGoalie
              ? styles.checkboxChecked
              : styles.checkboxUnchecked,
          ]}
        >
          {matchConfig.includeGoalie && (
            <Ionicons name="checkmark" size={12} color="#0F172A" />
          )}
        </View>
        <Text style={styles.checkboxLabelText}>
          Include Goalie in playtime calculations
        </Text>
      </TouchableOpacity>

      {/* 🟢 REFACTORED: Box removed, replaced with clean inline icon helper row text */}
      <View style={styles.inlineHelperRow}>
        <Ionicons
          name="information-circle-outline"
          size={14}
          color="#64748B"
          style={{ marginTop: 1 }}
        />
        <Text style={styles.inlineHelperText}>
          {matchConfig.includeGoalie
            ? "Game Min/Player includes the goalie and assumes they rotate to outfield during the match."
            : "Game Min/Player excludes the goalie and assumes they remain in goal 100% of the match."}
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
  settingsScreenOverride: {
    marginHorizontal: 0, // Clears margins to fit within settings.tsx containers nicely
    marginTop: 0,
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
  checkboxTouchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 8,
    paddingBottom: 4,
    marginTop: 4,
  },
  checkboxBase: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: "#38BDF8",
    borderColor: "#38BDF8",
  },
  checkboxUnchecked: {
    backgroundColor: "transparent",
    borderColor: "#475569",
  },
  checkboxLabelText: {
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "600",
  },
  inlineHelperRow: {
    flexDirection: "row",
    gap: 6,
    paddingLeft: 2,
    marginTop: 4,
    paddingRight: 8,
  },
  inlineHelperText: {
    color: "#64748B", // Dims down cleanly below primary text layers
    fontSize: 11,
    lineHeight: 15,
    flex: 1,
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
