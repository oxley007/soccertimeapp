import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Player } from "../../types/player";

interface PlayerCardItemProps {
  player: Player;
  isEditing: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export function PlayerCardItem({
  player,
  isEditing,
  onSelect,
  onDelete,
}: PlayerCardItemProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.6}
      style={[styles.playerCard, isEditing && styles.playerCardEditing]}
      onPress={() => onSelect(player.id)}
    >
      <View style={styles.playerInfo}>
        <View style={styles.jerseyBadge}>
          <Text style={styles.jerseyText}>{player.jerseyNumber}</Text>
        </View>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.playerName}>{player.name}</Text>
          <Text style={styles.playerPosition}>
            Positions:{" "}
            <Text style={{ color: "#38BDF8", fontWeight: "500" }}>
              {player.primaryPosition
                ? `${player.primaryPosition} (Preferred)${
                    player.secondaryPositions.length > 0
                      ? `, ${player.secondaryPositions.join(", ")}`
                      : ""
                  }`
                : [...player.secondaryPositions].join(", ")}
            </Text>
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() => onDelete(player.id)}
      >
        <Text style={styles.deleteBtnText}>Remove</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  playerCard: {
    backgroundColor: "#1E293B",
    padding: 12,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: "transparent",
  },
  playerCardEditing: {
    borderColor: "#EAB308",
    backgroundColor: "#282512",
  },
  playerInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  jerseyBadge: {
    backgroundColor: "#334155",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  jerseyText: {
    color: "#38BDF8",
    fontWeight: "700",
    fontSize: 14,
  },
  playerName: {
    color: "#F8FAFC",
    fontSize: 15,
    fontWeight: "600",
  },
  playerPosition: {
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 3,
  },
  deleteBtn: {
    padding: 6,
  },
  deleteBtnText: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "500",
  },
});
