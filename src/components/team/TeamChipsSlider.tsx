import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Team } from "../../types/player";

interface TeamChipsSliderProps {
  teams: Team[];
  currentTeamId: string | null;
  onSelectTeam: (id: string) => void;
  onStartEdit: () => void;
  onDeleteConfirm: () => void;
}

export function TeamChipsSlider({
  teams,
  currentTeamId,
  onSelectTeam,
  onStartEdit,
  onDeleteConfirm,
}: TeamChipsSliderProps) {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.teamSlider}
      >
        {teams.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[
              styles.teamChip,
              currentTeamId === t.id && styles.teamChipActive,
            ]}
            onPress={() => onSelectTeam(t.id)}
          >
            <Text
              style={[
                styles.teamChipText,
                currentTeamId === t.id && styles.teamChipTextActive,
              ]}
            >
              {t.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.controlsRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={onStartEdit}>
          <Text style={styles.btnIcon}>✏️</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.deleteBtn]}
          onPress={onDeleteConfirm}
        >
          <Text style={styles.btnIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    marginTop: 4,
  },
  teamSlider: {
    flexDirection: "row",
  },
  teamChip: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#334155",
    justifyContent: "center",
  },
  teamChipActive: {
    backgroundColor: "#0284C7",
    borderColor: "#38BDF8",
  },
  teamChipText: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "600",
  },
  teamChipTextActive: {
    color: "#F8FAFC",
    fontWeight: "700",
  },
  controlsRow: {
    flexDirection: "row",
    gap: 6,
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderColor: "#334155",
  },
  actionBtn: {
    backgroundColor: "#334155",
    padding: 6,
    borderRadius: 6,
  },
  deleteBtn: {
    backgroundColor: "#7F1D1D",
  },
  btnIcon: {
    fontSize: 12,
  },
});
