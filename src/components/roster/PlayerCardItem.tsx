import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";
// 🦄 V3 Paradigm: Direct stylesheet injection
import { StyleSheet } from "react-native-unistyles";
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
    router.push(`/player/${player.id}`);
  };

  return (
    <View style={styles.cardWrapperContainer}>
      <View style={styles.playerCard(isPresent)}>
        {/* --- LEFT BODY: Navigates to dedicated profile screen --- */}
        <TouchableOpacity
          activeOpacity={0.6}
          style={styles.playerInfoTouchTarget}
          onPress={handleCardPress}
        >
          <View style={styles.jerseyBadge(isPresent)}>
            <Text style={styles.jerseyText(isPresent)}>
              {player.jerseyNumber}
            </Text>
          </View>

          <View style={styles.textContainer}>
            <Text style={styles.playerName(isPresent)}>
              {player.name}
              {!isPresent && (
                <Text style={styles.absentTagIndicatorText}> (ABSENT)</Text>
              )}
            </Text>
            <Text style={styles.playerPosition}>
              Positions:{" "}
              <Text style={styles.positionsText(isPresent)}>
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
              <View style={styles.checkboxBase(isPresent)}>
                {isPresent && (
                  <Ionicons name="checkmark" size={11} color="#0b1326" />
                )}
              </View>
              <Text style={styles.attendanceLabelText(isPresent)}>
                Attending
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => onDelete(player.id)}
            activeOpacity={0.6}
          >
            <Ionicons name="trash-outline" size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  cardWrapperContainer: {
    backgroundColor: theme.colors.surface, // #131b2e Deep Space Surface Layer
    borderRadius: 8,
    marginBottom: theme.margins.sm, // 8
    marginHorizontal: theme.margins.md, // 16
    borderWidth: 1,
    borderColor: "transparent",
    overflow: "hidden",
  },
  playerCard: (isPresent: boolean) => ({
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: isPresent ? "transparent" : "#060e20", // brand-input canvas blend
    opacity: isPresent ? 1 : 0.7,
  }),
  playerInfoTouchTarget: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingVertical: 12,
    paddingLeft: 12,
  },
  textContainer: {
    flex: 1,
    paddingRight: 8,
  },
  jerseyBadge: (isPresent: boolean) => ({
    backgroundColor: isPresent ? theme.colors.border : "rgba(49, 57, 77, 0.4)",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  }),
  jerseyText: (isPresent: boolean) => ({
    color: isPresent ? theme.colors.primaryActionBlue : "#475569", // Volt highlight spec color: #d7ff00
    fontWeight: "700",
    fontSize: 14,
  }),
  playerName: (isPresent: boolean) => ({
    color: isPresent ? theme.colors.textPrimary : "#64748B",
    fontSize: 15,
    fontWeight: "600",
    textDecorationLine: isPresent ? "none" : "line-through",
  }),
  absentTagIndicatorText: {
    color: theme.colors.danger, // #ef4444 State tracking status
    fontSize: 10,
    fontWeight: "700",
    textDecorationLine: "none",
  },
  playerPosition: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  positionsText: (isPresent: boolean) => ({
    color: isPresent ? theme.colors.accentLightBlue : "#64748B", // Neon Green Action Trigger: #39FF14
    fontWeight: "500",
  }),
  rightActionControlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingRight: 10,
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
  checkboxBase: (isPresent: boolean) => ({
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    // 🎯 Synchronised perfectly to use identical brand-primary volt accent parameter styles
    backgroundColor: isPresent ? theme.colors.primaryActionBlue : "transparent",
    borderColor: isPresent
      ? theme.colors.primaryActionBlue
      : theme.colors.border,
  }),
  attendanceLabelText: (isPresent: boolean) => ({
    color: isPresent ? theme.colors.textSecondary : "#475569",
    fontSize: 9,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  }),
  deleteBtn: {
    padding: 10,
    justifyContent: "center",
    alignItems: "center",
  },
}));
