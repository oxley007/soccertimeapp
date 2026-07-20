import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Player } from "../../types/player";

interface PlayerCardItemProps {
  player: Player;
  onDelete: (id: string) => void;
  onToggleAttendance?: (id: string) => void;
}

export function PlayerCardItem({
  player,
  onDelete,
  onToggleAttendance,
}: PlayerCardItemProps) {
  const router = useRouter();
  const isPresent = player.isAttending !== false;

  const handleCardPress = () => {
    // Pushes to the dynamic stack route: src/app/player/[id].tsx
    router.push(`/player/${player.id}`);
  };

  return (
    <View style={styles.cardWrapperContainer}>
      <View style={[styles.playerCard, !isPresent && styles.playerCardAbsent]}>
        {/* --- LEFT BODY: Navigates to dedicated profile screen --- */}
        <TouchableOpacity
          activeOpacity={0.6}
          style={styles.playerInfoTouchTarget}
          onPress={handleCardPress}
        >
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

        {/* --- RIGHT CLUSTER: Highly Compact Action Controls --- */}
        <View style={styles.rightActionControlsContainer}>
          {onToggleAttendance && (
            <TouchableOpacity
              style={styles.checkboxTouchTarget}
              onPress={() => onToggleAttendance(player.id)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.checkboxBase,
                  isPresent ? styles.checkboxChecked : styles.checkboxUnchecked,
                ]}
              >
                {isPresent && (
                  <Ionicons name="checkmark" size={11} color="#0F172A" />
                )}
              </View>
              <Text
                style={[
                  styles.attendanceLabelText,
                  !isPresent && styles.attendanceLabelAbsent,
                ]}
              >
                Attending
              </Text>
            </TouchableOpacity>
          )}

          {/* 🗑️ UPDATED: Squeezed text out for a compact rubbish bin icon */}
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => onDelete(player.id)}
            activeOpacity={0.6}
          >
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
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
  playerCardAbsent: {
    backgroundColor: "#111827",
    opacity: 0.7,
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
  checkboxChecked: {
    backgroundColor: "#38BDF8",
    borderColor: "#38BDF8",
  },
  checkboxUnchecked: {
    backgroundColor: "transparent",
    borderColor: "#475569",
  },
  deleteBtnText: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "500",
  },
  playerInfoTouchTarget: {
    flexDirection: "row",
    alignItems: "center",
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
    marginRight: 12,
  },
  checkboxTouchTarget: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 6,
    minWidth: 54,
  },
  checkboxBase: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  attendanceLabelText: {
    color: "#94A3B8",
    fontSize: 9,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  attendanceLabelAbsent: {
    color: "#475569",
  },
  rightActionControlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2, // Highly compressed spacing for narrow phone displays
    paddingRight: 10,
  },
  deleteBtn: {
    padding: 10, // Larger visual touch target area but zero text bloat
    justifyContent: "center",
    alignItems: "center",
  },
});
