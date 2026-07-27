import { ScrollView, Text, TouchableOpacity, View } from "react-native";
// 🦄 V3 Paradigm: Direct unistyles StyleSheet injection
import { StyleSheet } from "react-native-unistyles";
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
        {teams.map((t) => {
          const isActive = currentTeamId === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={styles.teamChip(isActive)}
              onPress={() => onSelectTeam(t.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.teamChipText(isActive)}>{t.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={onStartEdit}
          activeOpacity={0.7}
        >
          <Text style={styles.btnIcon}>✏️</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={onDeleteConfirm}
          activeOpacity={0.7}
        >
          <Text style={styles.btnIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.margins.xs,
    marginTop: theme.margins.xs,
  },
  teamSlider: {
    flexDirection: "row",
  },
  teamChip: (isActive: boolean) => ({
    backgroundColor: isActive ? "#d7ff00" : theme.colors.inputBg, // Active Volt vs Dark #060e20 background
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: theme.margins.sm,
    borderWidth: 1,
    borderColor: isActive ? "#d7ff00" : theme.colors.inputBg, // Highlight variant boundary lines
    justifyContent: "center",
  }),
  teamChipText: (isActive: boolean) => ({
    color: isActive ? "#0b1326" : theme.colors.textSecondary, // Deep navy high-contrast layout overlap text
    fontSize: 13,
    fontWeight: isActive ? "700" : "600",
  }),
  controlsRow: {
    flexDirection: "row",
    gap: 6,
    paddingLeft: theme.margins.sm,
    borderLeftWidth: 1,
    borderColor: theme.colors.border,
  },
  actionBtn: {
    backgroundColor: theme.colors.border, // Brand Bright Border Color matching UI spec
    padding: 8,
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteBtn: {
    backgroundColor: "rgba(239, 68, 68, 0.2)", // Unified translucent alert danger background
    padding: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  btnIcon: {
    fontSize: 12,
  },
}));
