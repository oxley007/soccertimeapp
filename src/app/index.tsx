import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import { usePlayerStore } from "../store/usePlayerStore";
import { FootballPosition } from "../types/player";
// Add these lines right along with your other sub-component injections
import { LiveMatchHeader } from "../components/live/LiveMatchHeader";
import { TacticalMatchPitch } from "../components/live/TacticalMatchPitch";

// Modular Sub-Component Feature Workspace Injections
import { MatchMetricsCard } from "../components/match/MatchMetricsCard";
import { MatchSettingsModal } from "../components/match/MatchSettingsModal";
import { PlayerCardItem } from "../components/roster/PlayerCardItem";
import { PlayerFormPanel } from "../components/roster/PlayerFormPanel";
import { TeamWorkspacePanel } from "../components/team/TeamWorkspacePanel";

export default function RosterScreen() {
  // Local Orchestrator UI Toggle Hooks
  const [showSettings, setShowSettings] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [isLiveMatchMode, setIsLiveMatchMode] = useState(false);
  const [activeTab, setActiveTab] = useState<"setup" | "live">("setup");

  // Bind Core Zustand Store Selectors
  const teams = usePlayerStore((state) => state.teams);
  const currentTeamId = usePlayerStore((state) => state.currentTeamId);
  const allPlayers = usePlayerStore((state) => state.players);
  const matchConfig = usePlayerStore((state) => state.matchConfig);
  const liveMatch = usePlayerStore((state) => state.liveMatch);
  const activeTeamPlayers = allPlayers.filter(
    (p) => p.teamId === currentTeamId,
  );
  const onFieldPlayers = activeTeamPlayers.filter(
    (p) => p.currentStatus === "onField",
  );
  const subPlayers = activeTeamPlayers.filter((p) => p.currentStatus === "sub");

  // Inside your RosterScreen component:
  const players = usePlayerStore((state) => state.players);
  const getRecommendations = usePlayerStore(
    (state) => state.calculateSubstitutionRecommendations,
  );

  // Lock down the reference array to recalculate only when relevant data states drift
  const recommendations = useMemo(() => {
    return getRecommendations();
  }, [players, currentTeamId, liveMatch.elapsedSeconds]);

  // Bind Store Mutation Triggers
  const addTeam = usePlayerStore((state) => state.addTeam);
  const updateTeam = usePlayerStore((state) => state.updateTeam);
  const deleteTeam = usePlayerStore((state) => state.deleteTeam);
  const setCurrentTeam = usePlayerStore((state) => state.setCurrentTeam);
  const addPlayer = usePlayerStore((state) => state.addPlayer);
  const updatePlayer = usePlayerStore((state) => state.updatePlayer);
  const deletePlayer = usePlayerStore((state) => state.deletePlayer);
  const updateMatchConfig = usePlayerStore((state) => state.updateMatchConfig);
  const assignPlayerToCoordinate = usePlayerStore(
    (state) => state.assignPlayerToCoordinate,
  );
  const resetStore = usePlayerStore((state) => state.resetStore);
  const startLiveMatchClock = usePlayerStore(
    (state) => state.startLiveMatchClock,
  );
  const pauseLiveMatchClock = usePlayerStore(
    (state) => state.pauseLiveMatchClock,
  );
  const tickLiveMatchClock = usePlayerStore(
    (state) => state.tickLiveMatchClock,
  );
  const assignManualStatus = usePlayerStore(
    (state) => state.assignManualStatus,
  );

  // Background Clock Effect Listener Loop
  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    if (liveMatch.isActive || liveMatch.intermissionActive) {
      intervalId = setInterval(() => {
        // Tick engine by 1 elapsed second
        const { requestVibration } = tickLiveMatchClock(1);

        // Handle the 5 minute intermittent notification vibration
        if (requestVibration) {
          Vibration.vibrate([0, 500, 200, 500]);
        }
      }, 1000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [liveMatch.isActive, liveMatch.intermissionActive]);

  const handleTogglePlayPause = () => {
    if (liveMatch.isActive) {
      pauseLiveMatchClock();
    } else {
      startLiveMatchClock();
    }
  };
  // Dynamic Algorithmic Metric Calculators
  const targetPlaytime = usePlayerStore((state) =>
    state.calculateTargetPlaytime(),
  );
  const optimalSubGroup = usePlayerStore((state) =>
    state.suggestedSubGroupSize(),
  );
  const rotationInterval = usePlayerStore((state) =>
    state.calculateRotationInterval(),
  );

  // Isolate active team roster mutations
  const currentTeamPlayers = allPlayers.filter(
    (p) => p.teamId === currentTeamId,
  );
  const activeTeamName = teams.find((t) => t.id === currentTeamId)?.name || "";

  // Handlers - Multi-Team Lifecycle Destructions
  const handleDeleteTeamConfirm = () => {
    if (!currentTeamId) return;
    const activeTeam = teams.find((t) => t.id === currentTeamId);

    Alert.alert(
      "Delete Team?",
      `Are you sure you want to completely remove "${activeTeam?.name}"? This will permanently delete all associated players.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Everything",
          style: "destructive",
          onPress: () => {
            setEditingPlayerId(null);
            deleteTeam(currentTeamId);
          },
        },
      ],
    );
  };

  // Handlers - Tactical Match Settings Configuration Transforms
  const handleApplySettings = (duration: number, fieldPositions: number) => {
    updateMatchConfig({
      matchDuration: duration,
      totalFieldPositions: fieldPositions,
    });
    setShowSettings(false);
  };

  const handleUpdateSubGroupSizeOverride = (size: number | null) => {
    updateMatchConfig({ subGroupSizeOverride: size });
  };

  // Handlers - Roster Database Mutators
  const handleSaveOrUpdatePlayer = (playerData: {
    name: string;
    jerseyNumber: string;
    primaryPosition: FootballPosition | null;
    secondaryPositions: FootballPosition[];
  }) => {
    if (!currentTeamId) return;

    if (editingPlayerId) {
      updatePlayer(editingPlayerId, playerData);
    } else {
      addPlayer({
        teamId: currentTeamId,
        ...playerData,
        // ✅ Valid because pitchCoordinates accepts PitchSlotCoordinate | null
        pitchCoordinates: null,
      });
    }
    setEditingPlayerId(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        {/* PANEL 1 & 2: Modular Team Profile Workspace Controller */}
        <TeamWorkspacePanel
          teams={teams}
          currentTeamId={currentTeamId}
          onSelectTeam={(id) => {
            setEditingPlayerId(null);
            setCurrentTeam(id);
          }}
          onAddTeam={addTeam}
          onUpdateTeam={updateTeam}
          onDeleteTeamConfirm={handleDeleteTeamConfirm}
          onResetStore={resetStore}
        />

        {/* Dynamic Mode Navigation Segment Segment Control Track Bar */}
        {currentTeamId !== null && (
          <View style={styles.modeTabBar}>
            <TouchableOpacity
              style={[
                styles.modeTabButton,
                activeTab === "setup" && styles.modeTabButtonActive,
              ]}
              onPress={() => setActiveTab("setup")}
            >
              <Text
                style={[
                  styles.modeTabButtonText,
                  activeTab === "setup" && styles.modeTabButtonTextActive,
                ]}
              >
                📋 Setup Roster
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeTabButton,
                activeTab === "live" && styles.modeTabButtonActive,
              ]}
              onPress={() => setActiveTab("live")}
            >
              <Text
                style={[
                  styles.modeTabButtonText,
                  activeTab === "live" && styles.modeTabButtonTextActive,
                ]}
              >
                ⏱️ Live Match Center
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Global Zero-State Safeguard Verification Onboarding Flow */}
        {currentTeamId === null ? (
          <View style={styles.onboardingContainer}>
            <Text style={styles.onboardingText}>Welcome to NextSub!</Text>
            <Text style={styles.onboardingSubText}>
              Create a team name above to start adding your team roster.
            </Text>
          </View>
        ) : activeTab === "live" ? (
          /* --- LIVE CENTER SPACE VIEW LAYOUT BRANCH --- */
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
            showsVerticalScrollIndicator={true}
          >
            <LiveMatchHeader
              teamName={activeTeamName}
              matchConfig={matchConfig}
              liveMatch={liveMatch}
              targetPlaytime={targetPlaytime}
              rotationInterval={rotationInterval}
              onTogglePlayPause={handleTogglePlayPause}
            />
            <TacticalMatchPitch
              onFieldPlayers={onFieldPlayers}
              subPlayers={subPlayers}
              onAssignPlayer={assignPlayerToCoordinate}
            />
          </ScrollView>
        ) : (
          /* --- EXISTING SETUP ROSTER MANAGEMENT VIEW LAYOUT BRANCH --- */
          <FlatList
            data={currentTeamPlayers}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            ListHeaderComponent={
              <View style={{ marginBottom: 12 }}>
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
                  onOpenSettings={() => setShowSettings(!showSettings)}
                  renderSettingsDropdown={
                    showSettings ? (
                      <MatchSettingsModal
                        matchConfig={matchConfig}
                        currentTeamPlayers={currentTeamPlayers}
                        onApplySettings={handleApplySettings}
                        onUpdateSubGroupSizeOverride={
                          handleUpdateSubGroupSizeOverride
                        }
                        onClose={() => setShowSettings(false)}
                      />
                    ) : null
                  }
                />

                <Text style={styles.sectionHeading}>
                  Registered Squad Members (Tap player name to edit)
                </Text>
              </View>
            }
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                No players on this roster yet. Add squad members below!
              </Text>
            }
            renderItem={({ item }) => (
              <PlayerCardItem
                player={item}
                isEditing={editingPlayerId === item.id}
                onSelect={(id) => setEditingPlayerId(id)}
                onDelete={(id) => {
                  if (editingPlayerId === id) setEditingPlayerId(null);
                  deletePlayer(id);
                }}
              />
            )}
            ListFooterComponent={
              <PlayerFormPanel
                editingPlayerId={editingPlayerId}
                players={allPlayers}
                onSavePlayer={handleSaveOrUpdatePlayer}
                onCancel={() => setEditingPlayerId(null)}
              />
            }
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  onboardingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  onboardingText: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
  },
  onboardingSubText: {
    color: "#94A3B8",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  listContainer: {
    paddingVertical: 12,
  },
  sectionHeading: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginHorizontal: 16,
    marginTop: 16,
  },
  emptyText: {
    color: "#64748B",
    textAlign: "center",
    marginTop: 30,
    fontSize: 13,
    fontStyle: "italic",
  },
  modeTabBar: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#334155",
    gap: 12,
  },
  modeTabButton: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  modeTabButtonActive: {
    backgroundColor: "#0284C7",
    borderColor: "#38BDF8",
  },
  modeTabButtonText: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
  },
  modeTabButtonTextActive: {
    color: "#F8FAFC",
    fontWeight: "700",
  },
});
