import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hook performance hits
import { StyleSheet } from "react-native-unistyles";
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
  hideEditActions?: boolean;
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
  hideEditActions = false,
}: MatchMetricsCardProps) {
  const [showPlaytimeInfo, setShowPlaytimeInfo] = useState(false);
  const [showSubBlockInfo, setShowSubBlockInfo] = useState(false);

  return (
    <View style={styles.dashboardCard(hideEditActions)}>
      <View style={styles.headerRow}>
        <Text style={styles.dashboardTitle}>
          {teamName} — {matchConfig.totalFieldPositions}v
          {matchConfig.totalFieldPositions} ({matchConfig.matchDuration}m)
        </Text>

        {!hideEditActions && (
          <TouchableOpacity
            style={styles.headerActionPadding}
            onPress={onOpenSettings}
            activeOpacity={0.7}
          >
            <Text style={styles.settingsLinkText}>⚙️ Edit Setting</Text>
          </TouchableOpacity>
        )}
      </View>

      {renderSettingsDropdown ? (
        renderSettingsDropdown
      ) : (
        <View style={styles.fullWidthLayoutContainer}>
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

          {!hideEditActions && (
            <TouchableOpacity
              style={styles.editBtnFullWidth}
              onPress={onOpenSettings}
              activeOpacity={0.7}
            >
              <Text style={styles.editBtnFullWidthText}>
                ⚙️ Edit Match Settings
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <TouchableOpacity
        style={styles.checkboxTouchContainer}
        onPress={onToggleGoalie}
        activeOpacity={0.7}
      >
        <View style={styles.checkboxBase(matchConfig.includeGoalie)}>
          {matchConfig.includeGoalie && (
            <Ionicons name="checkmark" size={12} color="#0b1326" />
          )}
        </View>
        <Text style={styles.checkboxLabelText}>
          Include Goalie in playtime calculations
        </Text>
      </TouchableOpacity>

      <View style={styles.inlineHelperRow}>
        <Ionicons
          name="information-circle-outline"
          size={14}
          color="#64748B"
          style={styles.helperIconSpacing}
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

const styles = StyleSheet.create((theme) => ({
  dashboardCard: (hideEditActions: boolean) => ({
    backgroundColor: theme.colors.surface, // Deep Space Surface Color: #131b2e
    padding: 14,
    marginHorizontal: hideEditActions ? 0 : theme.margins.md, // Dynamic layout containment clearing
    marginTop: hideEditActions ? 0 : theme.margins.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border, // #31394d Bright Structural Border
  }),
  headerActionPadding: {
    padding: 4,
  },
  fullWidthLayoutContainer: {
    width: "100%",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dashboardTitle: {
    color: theme.colors.textPrimary, // #FFFFFF High-contrast text
    fontSize: 14,
    fontWeight: "700",
    flex: 1,
  },
  settingsLinkText: {
    color: theme.colors.primaryActionBlue, // Synchronized Volt Accent: #d7ff00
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
    color: theme.colors.primaryActionBlue, // Synchronized Volt Accent: #d7ff00
    fontSize: 20,
    fontWeight: "800",
  },
  metricLabel: {
    color: theme.colors.textSecondary, // #94A3B8 Muted slate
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
    backgroundColor: "rgba(49, 57, 77, 0.4)",
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  infoIconText: {
    color: theme.colors.primaryActionBlue, // Synchronized Volt Accent
    fontSize: 9,
    fontWeight: "800",
    fontStyle: "italic",
    lineHeight: 11,
  },
  badge: {
    color: "#39FF14", // Vivid Neon Green Action status mapping
    fontSize: 10,
    fontWeight: "700",
    marginTop: 6,
    backgroundColor: "rgba(57, 255, 20, 0.1)", // Subdued neon green opacity bounds
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(57, 255, 20, 0.25)",
    textAlign: "center",
  },
  editBtnFullWidth: {
    backgroundColor: theme.colors.inputBg, // Dark Input Canvas Surface Background: #060e20
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    marginTop: 4,
    width: "100%",
  },
  editBtnFullWidthText: {
    color: theme.colors.primaryActionBlue, // Synchronized Volt Accent: #d7ff00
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
  checkboxBase: (includeGoalie: boolean) => ({
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    // Checked indicator syncs with primary volt color palette
    backgroundColor: includeGoalie
      ? theme.colors.primaryActionBlue
      : "transparent",
    borderColor: includeGoalie
      ? theme.colors.primaryActionBlue
      : theme.colors.border,
  }),
  checkboxLabelText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  helperIconSpacing: {
    marginTop: 1,
  },
  inlineHelperRow: {
    flexDirection: "row",
    gap: 6,
    paddingLeft: 2,
    marginTop: 4,
    paddingRight: 8,
  },
  inlineHelperText: {
    color: "#64748B",
    fontSize: 11,
    lineHeight: 15,
    flex: 1,
  },
}));
