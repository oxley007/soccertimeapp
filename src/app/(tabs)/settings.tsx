import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { MatchMetricsCard } from "../../components/match/MatchMetricsCard";
import { MatchSettingsModal } from "../../components/match/MatchSettingsModal";
import { usePlayerStore } from "../../store/usePlayerStore";

export default function MatchSettingsScreen() {
  const store = usePlayerStore();

  // 🔍 Resolve dependencies from your central Zustand store
  const { matchConfig, updateMatchConfig, players, currentTeamId, teams } =
    store;

  // Resolve team tracking contexts
  const activeTeam = teams.find((t) => t.id === currentTeamId);
  const activeTeamName = activeTeam ? activeTeam.name : "Active Squad";
  const currentTeamPlayers = players.filter((p) => p.teamId === currentTeamId);

  // Invoke store calculation selector selectors directly
  const targetPlaytime = store.calculateTargetPlaytime();
  const optimalSubGroup = store.suggestedSubGroupSize();
  const rotationInterval = store.calculateRotationInterval();

  // 🟢 FIXED: Receives the discrete numerical parameters to match the modal signature
  const handleApplySettings = (duration: number, fieldPositions: number) => {
    updateMatchConfig({
      matchDuration: duration,
      totalFieldPositions: fieldPositions,
    });
  };

  const handleUpdateSubGroupSizeOverride = (size: number | null) => {
    updateMatchConfig({ subGroupSizeOverride: size });
  };

  return (
    <View style={styles.container}>
      {/* --- PREMIUM STATIC TOP TITLE BRAND BAR --- */}
      <View style={styles.topHeaderTitleBar}>
        <Text style={styles.headerTitleText}>⚙️ Match Configuration</Text>
      </View>

      <ScrollView
        style={styles.scrollViewCanvas}
        contentContainerStyle={styles.contentContainer}
      >
        {/* --- 1. INLINE TACTICAL CONFIGURATOR FORM --- */}
        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabelText}>Match time & Format</Text>
          <View style={styles.inlineFormCardBox}>
            <MatchSettingsModal
              matchConfig={matchConfig}
              currentTeamPlayers={currentTeamPlayers}
              onApplySettings={handleApplySettings} // 🟢 Receives variables flawlessly now
              onUpdateSubGroupSizeOverride={handleUpdateSubGroupSizeOverride}
              onClose={() => {}}
            />
          </View>
        </View>

        {/* --- 2. METRICS VISUALISATION CARD --- */}
        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabelText}>Game Format Overview</Text>
          <MatchMetricsCard
            teamName={activeTeamName}
            matchConfig={matchConfig}
            currentTeamPlayers={currentTeamPlayers}
            targetPlaytime={targetPlaytime}
            optimalSubGroup={optimalSubGroup}
            rotationInterval={rotationInterval}
            onToggleGoalie={() =>
              updateMatchConfig({
                includeGoalie: !matchConfig.includeGoalie,
              })
            }
            onOpenSettings={() => {}}
            renderSettingsDropdown={null}
            hideEditActions={true} // 🟢 Automatically strips out the edit buttons cleanly!
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  topHeaderTitleBar: {
    backgroundColor: "#1E293B",
    paddingTop: Platform.OS === "ios" ? 54 : 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: "#334155",
  },
  headerTitleText: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  scrollViewCanvas: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: 20,
    paddingBottom: 120,
  },
  sectionWrapper: {
    gap: 8,
  },
  sectionLabelText: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingLeft: 4,
  },
  inlineFormCardBox: {
    backgroundColor: "#1E293B",
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: "#293548",
    overflow: "hidden",
  },
});
