import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { usePlayerStore } from "../../store/usePlayerStore";
import { Player } from "../../types/player";
import { PlayerFormPanel } from "./PlayerFormPanel";

interface PlayerCardItemProps {
  player: Player;
  isEditing: boolean;
  onSelect: (id: string | null) => void;
  onDelete: (id: string) => void;
  onToggleAttendance?: (id: string) => void;
}

export function PlayerCardItem({
  player,
  isEditing,
  onSelect,
  onDelete,
  onToggleAttendance,
}: PlayerCardItemProps) {
  const store = usePlayerStore();
  const isPresent = player.isAttending !== false;

  const handleCardPress = () => {
    if (isEditing) {
      onSelect(null);
    } else {
      onSelect(player.id);
    }
  };

  return (
    <View
      style={[
        styles.cardWrapperContainer,
        isEditing && styles.cardWrapperEditing,
      ]}
    >
      {/* --- ✨ REMOVED GLOBAL CARD TOUCHABLE OPACITY CONTAINER WRAPPER --- */}
      <View style={[styles.playerCard, !isPresent && styles.playerCardAbsent]}>
        {/* --- 1️⃣ LEFT BODY: Taps here toggle the accordion profile drawer cleanly --- */}
        {/* --- 1️⃣ LEFT BODY: Taps here toggle the accordion profile drawer cleanly --- */}
        <TouchableOpacity
          activeOpacity={0.6}
          style={styles.playerInfoTouchTarget}
          onPress={handleCardPress}
        >
          {/* ✨ FIXED: Circle sits perfectly to the left of the text content */}
          <View
            style={[styles.jerseyBadge, !isPresent && styles.jerseyBadgeAbsent]}
          >
            <Text
              style={[styles.jerseyText, !isPresent && styles.jerseyTextAbsent]}
            >
              {player.jerseyNumber}
            </Text>
          </View>

          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text
              style={[styles.playerName, !isPresent && styles.playerNameAbsent]}
            >
              {player.name}
              {!isPresent && (
                <Text style={styles.absentTagIndicatorText}> (ABSENT)</Text>
              )}
            </Text>
            <Text style={styles.playerPosition}>
              Positions:{" "}
              <Text
                style={{
                  color: isPresent ? "#38BDF8" : "#64748B",
                  fontWeight: "500",
                }}
              >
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
        </TouchableOpacity>

        {/* --- 2️⃣ RIGHT CLUSTER: Elements here are completely free from parent touch interception --- */}
        <View style={styles.rightActionControlsContainer}>
          {onToggleAttendance && (
            <TouchableOpacity
              style={styles.checkboxTouchTarget}
              onPress={() => onToggleAttendance(player.id)} // 🚀 FIXED: Works perfectly on the very first tap!
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.checkboxBase,
                  isPresent ? styles.checkboxChecked : styles.checkboxUnchecked,
                ]}
              >
                {isPresent && (
                  <Ionicons name="checkmark" size={12} color="#0F172A" />
                )}
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => onDelete(player.id)}
          >
            <Text style={styles.deleteBtnText}>Delete</Text>
          </TouchableOpacity>

          <Ionicons
            name={isEditing ? "chevron-up" : "chevron-down"}
            size={16}
            color="#64748B"
            style={{ marginLeft: 4 }}
          />
        </View>
      </View>

      {/* --- 3️⃣ INLINE EDIT DRAWER SECTION ACCORDION PORTAL --- */}
      {isEditing && (
        <View style={styles.inlineFormDrawer}>
          <Text style={styles.inlineFormHeaderLabel}>
            ✏️ Edit Player Tactical Profile:
          </Text>
          <PlayerFormPanel
            editingPlayerId={player.id}
            player={player}
            onSavePlayer={(updatedData) => {
              store.updatePlayer(player.id, updatedData);
              onSelect(null);
            }}
            onCancel={() => onSelect(null)}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrapperContainer: {
    backgroundColor: "#1E293B",
    borderRadius: 8,
    marginBottom: 8,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: "transparent",
    overflow: "hidden",
  },
  cardWrapperEditing: {
    borderColor: "#EAB308",
    backgroundColor: "#1E293B",
  },
  playerCardAbsent: {
    backgroundColor: "#111827",
    opacity: 0.7,
  },
  playerInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  jerseyBadgeAbsent: {
    backgroundColor: "#1F2937",
  },
  jerseyText: {
    color: "#38BDF8",
    fontWeight: "700",
    fontSize: 14,
  },
  jerseyTextAbsent: {
    color: "#475569",
  },
  playerName: {
    color: "#F8FAFC",
    fontSize: 15,
    fontWeight: "600",
  },
  playerNameAbsent: {
    color: "#64748B",
    textDecorationLine: "line-through",
  },
  absentTagIndicatorText: {
    color: "#EF4444",
    fontSize: 10,
    fontWeight: "700",
    textDecorationLine: "none",
  },
  playerPosition: {
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 3,
  },
  checkboxTouchTarget: {
    padding: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxBase: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: "#38BDF8",
    borderColor: "#38BDF8",
  },
  checkboxUnchecked: {
    backgroundColor: "transparent",
    borderColor: "#475569",
  },
  deleteBtn: {
    padding: 6,
  },
  deleteBtnText: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "500",
  },
  inlineFormDrawer: {
    backgroundColor: "#0F172A",
    padding: 14,
    borderTopWidth: 1,
    borderColor: "#334155",
  },
  inlineFormHeaderLabel: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  playerInfoTouchTarget: {
    flexDirection: "row", // ✨ FIXED: Aligns circle left and name right horizontally
    alignItems: "center", // Vertically centers the items alongside each other
    flex: 1,
    paddingVertical: 12,
    paddingLeft: 12,
  },
  playerCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "transparent",
  },
  jerseyBadge: {
    backgroundColor: "#334155",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12, // ✨ Adds spacing to separate the circle from the player text name
  },
  rightActionControlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingRight: 12, // ✨ Adds symmetric balance to match the left margin bounds
  },
});
