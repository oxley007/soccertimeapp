import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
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
      <View style={styles.headerRow}>
        <Text style={styles.sectionHeading}>Active Squad Workspace</Text>
        <TouchableOpacity onPress={onResetStore}>
          <Text style={styles.wipeText}>Wipe All</Text>
        </TouchableOpacity>
      </View>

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

      <View style={styles.inputRow}>
        <TextInput
          style={[
            styles.input,
            { flex: 3 },
            isEditingTeam && { borderColor: "#EAB308" },
          ]}
          placeholder={
            isEditingTeam
              ? "Rename selected squad..."
              : "New team name (e.g., U10 Rockets)"
          }
          value={isEditingTeam ? editTeamName : newTeamName}
          onChangeText={isEditingTeam ? setEditTeamName : setNewTeamName}
          placeholderTextColor="#888"
        />
        {isEditingTeam && (
          <TouchableOpacity
            style={[styles.teamInlineBtn, styles.cancelBtn]}
            onPress={() => setIsEditingTeam(false)}
          >
            <Text style={styles.submitBtnText}>X</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.teamInlineBtn,
            isEditingTeam && { backgroundColor: "#EAB308" },
          ]}
          onPress={handleCreateOrUpdateTeam}
        >
          <Text
            style={[
              styles.submitBtnText,
              isEditingTeam && { color: "#0F172A" },
            ]}
          >
            {isEditingTeam ? "Save" : "+ Team"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  teamPanel: {
    backgroundColor: "#1E293B",
    padding: 16,
    borderBottomWidth: 1,
    borderColor: "#334155",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sectionHeading: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  wipeText: {
    color: "#EF4444",
    fontSize: 11,
    fontWeight: "600",
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#0F172A",
    color: "#F8FAFC",
    padding: 12,
    borderRadius: 6,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  teamInlineBtn: {
    backgroundColor: "#10B981",
    paddingHorizontal: 16,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelBtn: {
    backgroundColor: "#475569",
    marginRight: 4,
  },
  submitBtnText: {
    color: "#F8FAFC",
    fontSize: 15,
    fontWeight: "700",
  },
});
