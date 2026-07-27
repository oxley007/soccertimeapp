import { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity
import { StyleSheet } from "react-native-unistyles";
import { Team } from "../../types/player";
import { TeamChipsSlider } from "./TeamChipsSlider";

interface TeamWorkspacePanelProps {
  teams: Team[];
  currentTeamId: string | null;
  onSelectTeam: (id: string) => void;
  onAddTeam: (name: string) => void;
  onUpdateTeam: (id: string, name: string) => void;
  onDeleteTeamConfirm: () => void;
  onResetStore: () => void;
}

export function TeamWorkspacePanel({
  teams,
  currentTeamId,
  onSelectTeam,
  onAddTeam,
  onUpdateTeam,
  onDeleteTeamConfirm,
  onResetStore,
}: TeamWorkspacePanelProps) {
  const [newTeamName, setNewTeamName] = useState("");
  const [isEditingTeam, setIsEditingTeam] = useState(false);
  const [editTeamName, setEditTeamName] = useState("");

  const handleCreateOrUpdateTeam = () => {
    if (isEditingTeam && currentTeamId) {
      if (!editTeamName.trim()) return;
      onUpdateTeam(currentTeamId, editTeamName.trim());
      setIsEditingTeam(false);
    } else {
      if (!newTeamName.trim()) return;
      onAddTeam(newTeamName.trim());
      setNewTeamName("");
    }
  };

  const handleStartEditTeam = () => {
    const activeTeam = teams.find((t) => t.id === currentTeamId);
    if (!activeTeam) return;
    setEditTeamName(activeTeam.name);
    setIsEditingTeam(true);
  };

  return (
    <View style={styles.teamPanel}>
      {/* SECTION HEADER BLOCK */}
      <View style={styles.headerRow}>
        <Text style={styles.sectionHeading}>Active Team(s)</Text>
        <TouchableOpacity onPress={onResetStore} activeOpacity={0.7}>
          <Text style={styles.wipeText}>Wipe All</Text>
        </TouchableOpacity>
      </View>

      {/* HORIZONTAL SQUAD SELECTOR & SLIDER CONTROLS ROW */}
      {teams.length > 0 && (
        <TeamChipsSlider
          teams={teams}
          currentTeamId={currentTeamId}
          onSelectTeam={(id) => {
            setIsEditingTeam(false);
            onSelectTeam(id);
          }}
          onStartEdit={handleStartEditTeam}
          onDeleteConfirm={onDeleteTeamConfirm}
        />
      )}

      {/* CORE WORKSPACE ENTRY FIELD AREA */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input(isEditingTeam)}
          placeholder={
            isEditingTeam
              ? "Rename selected squad..."
              : "New team name (e.g., U10 Rockets)"
          }
          value={isEditingTeam ? editTeamName : newTeamName}
          onChangeText={isEditingTeam ? setEditTeamName : setNewTeamName}
          placeholderTextColor="#64748B"
        />
        {isEditingTeam && (
          <TouchableOpacity
            style={styles.cancelInlineButton}
            onPress={() => setIsEditingTeam(false)}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelBtnText}>X</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.submitBtn(isEditingTeam)}
          onPress={handleCreateOrUpdateTeam}
          activeOpacity={0.7}
        >
          <Text style={styles.submitBtnTextState}>
            {isEditingTeam ? "Save" : "+ Team"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// 🛠️ Unistyles v3 Production Style Registry Mapping (Zero Duplicate Tree Nodes)
const styles = StyleSheet.create((theme) => ({
  teamPanel: {
    backgroundColor: theme.colors.surface,
    padding: theme.margins.md,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionHeading: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  wipeText: {
    color: theme.colors.danger,
    fontSize: 11,
    fontWeight: "600",
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    marginTop: theme.margins.xs,
  },
  input: (isEditing: boolean) => ({
    flex: 3,
    backgroundColor: "#060e20",
    color: theme.colors.textPrimary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 4,
    fontSize: 14,
    borderWidth: 1,
    borderColor: isEditing ? theme.colors.alertYellow : theme.colors.border,
  }),
  cancelInlineButton: {
    backgroundColor: "#475569",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  submitBtn: (isEditing: boolean) => ({
    backgroundColor: isEditing ? theme.colors.alertYellow : "#39FF14",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
  }),
  submitBtnTextState: {
    color: "#0b1326",
    fontSize: 14,
    fontWeight: "700",
  },
}));
