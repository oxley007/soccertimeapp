import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// Remove createStyleSheet and useStyles. Import StyleSheet directly.
import { StyleSheet } from "react-native-unistyles";
import { PlayerCardItem } from "../../components/roster/PlayerCardItem";
import { PlayerFormPanel } from "../../components/roster/PlayerFormPanel";
import { TeamWorkspacePanel } from "../../components/team/TeamWorkspacePanel";
import { usePlayerStore } from "../../store/usePlayerStore";
import { FootballPosition } from "../../types/player";

export default function RosterSetupScreen() {
  const [showSettings, setShowSettings] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);

  // 💡 Optimization 1: Use specific selector matrices to prevent unneeded screen re-renders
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
  const togglePlayerAttendance = usePlayerStore(
    (state) => state.togglePlayerAttendance,
  );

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

  const handleWipeAllStoreDataPress = () => {
    Alert.alert(
      "🔴 WIPE ALL APPLICATION DATA?",
      "WARNING: This action is permanent and completely irreversible. It will instantly erase your entire team database, custom player rosters, active match tokens, and configuration properties across all tables.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Delete Everything",
          style: "destructive",
          onPress: () => {
            console.log(
              "🔥 [Store Purge] User confirmed wipe request. Initializing atomic store reset...",
            );
            resetStore();
          },
        },
      ],
      { cancelable: true },
    );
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
          onResetStore={handleWipeAllStoreDataPress} // 👈 Redirected to use your new secure alert confirmation wrapper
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
              currentTeamPlayers && currentTeamPlayers.length > 0 ? (
                // Refactored: Removed inline style bundle
                <View style={styles.headerSpacer}>
                  <Text style={styles.sectionHeading}>
                    Registered Squad Members (Tap player to edit)
                  </Text>
                </View>
              ) : null
            }
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                No players on this roster yet. Add squad members below!
              </Text>
            }
            renderItem={({ item }) => (
              <PlayerCardItem
                player={item}
                onDelete={(id) => {
                  deletePlayer(id);
                }}
                onToggleAttendance={(id) => togglePlayerAttendance(id)}
              />
            )}
            ListFooterComponent={
              // Refactored: Removed inline style bundle
              <View style={styles.footerSpacer}>
                <PlayerFormPanel
                  editingPlayerId={editingPlayerId}
                  players={allPlayers}
                  onSavePlayer={handleSaveOrUpdatePlayer}
                  onCancel={() => setEditingPlayerId(null)}
                />
              </View>
            }
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// 🦄 Pure Unistyles v3 Layout Registration Engine
const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContainer: {
    paddingBottom: 40,
  },
  onboardingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    variants: {
      breakpoints: {
        xs: { padding: theme.margins.xl },
        md: { padding: theme.margins.xl * 2 },
      },
    },
  },
  onboardingText: {
    color: theme.colors.textPrimary,
    fontSize: 20,
    fontWeight: "700",
    marginBottom: theme.margins.sm,
  },
  onboardingSubText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  headerSpacer: {
    marginBottom: theme.margins.sm,
  },
  footerSpacer: {
    marginTop: theme.margins.sm,
    marginBottom: theme.margins.xl * 2.5,
  },
  cardContainer: {
    marginTop: 0,
  },
  sectionHeading: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: theme.margins.md,
    marginBottom: theme.margins.sm,
    marginHorizontal: theme.margins.md,
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    textAlign: "center",
    fontStyle: "italic",
    marginTop: 20,
    marginHorizontal: theme.margins.md,
  },
}));
