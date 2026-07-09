import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MatchMetricsCard } from "../../components/match/MatchMetricsCard";
import { MatchSettingsModal } from "../../components/match/MatchSettingsModal";
import { PlayerCardItem } from "../../components/roster/PlayerCardItem";
import { PlayerFormPanel } from "../../components/roster/PlayerFormPanel";
import { TeamWorkspacePanel } from "../../components/team/TeamWorkspacePanel";
import { usePlayerStore } from "../../store/usePlayerStore";
import { FootballPosition } from "../../types/player";

export default function RosterSetupScreen() {
  const [showSettings, setShowSettings] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);

  // Zustand Store Selectors
  const teams = usePlayerStore((state) => state.teams);
  const currentTeamId = usePlayerStore((state) => state.currentTeamId);
  const allPlayers = usePlayerStore((state) => state.players);
  const matchConfig = usePlayerStore((state) => state.matchConfig);

  const addTeam = usePlayerStore((state) => state.addTeam);
  const updateTeam = usePlayerStore((state) => state.updateTeam);
  const deleteTeam = usePlayerStore((state) => state.deleteTeam);
  const setCurrentTeam = usePlayerStore((state) => state.setCurrentTeam);
  const addPlayer = usePlayerStore((state) => state.addPlayer);
  const updatePlayer = usePlayerStore((state) => state.updatePlayer);
  const deletePlayer = usePlayerStore((state) => state.deletePlayer);
  const updateMatchConfig = usePlayerStore((state) => state.updateMatchConfig);
  const resetStore = usePlayerStore((state) => state.resetStore);

  const currentTeamPlayers = useMemo(
    () => allPlayers.filter((p) => p.teamId === currentTeamId),
    [allPlayers, currentTeamId],
  );
  const activeTeamName = useMemo(
    () => teams.find((t) => t.id === currentTeamId)?.name || "",
    [teams, currentTeamId],
  );

  const targetPlaytime = usePlayerStore((state) =>
    state.calculateTargetPlaytime(),
  );
  const optimalSubGroup = usePlayerStore((state) =>
    state.suggestedSubGroupSize(),
  );
  const rotationInterval = usePlayerStore((state) =>
    state.calculateRotationInterval(),
  );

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

        {currentTeamId === null ? (
          <View style={styles.onboardingContainer}>
            <Text style={styles.onboardingText}>Welcome to NextSub!</Text>
            <Text style={styles.onboardingSubText}>
              Create a team name above to start adding your team roster.
            </Text>
          </View>
        ) : (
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
                  Registered Squad Members (Tap name to edit)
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
  container: { flex: 1, backgroundColor: "#0F172A" },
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
  listContainer: { paddingVertical: 12 },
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
});
