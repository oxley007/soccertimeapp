import React from "react";
import { Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hooks
import { StyleSheet } from "react-native-unistyles";
import {
  FootballPosition,
  PitchSlotCoordinate,
  Player,
} from "../../types/player";

interface DraggableTokenProps {
  player: Player;
  pitchLayout: { width: number; height: number } | null;
  pitchRef: React.RefObject<View | null>;
  onAssignPlayer: (
    playerId: string,
    coords: PitchSlotCoordinate | null,
  ) => void;
  onTapPlayer: () => void;
}

export const DraggablePlayerToken = React.memo(
  function DraggablePlayerToken({
    player,
    pitchLayout,
    pitchRef,
    onAssignPlayer,
    onTapPlayer,
  }: DraggableTokenProps) {
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const rows: FootballPosition[] = [
      "Forward",
      "Midfielder",
      "Defender",
      "Goalie",
    ];

    const playerIdentifier = React.useMemo(() => {
      if (player.jerseyNumber?.trim()) return player.jerseyNumber;
      const parts = player.name.trim().split(/\s+/);
      return parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : player.name.substring(0, 2).toUpperCase();
    }, [player.name, player.jerseyNumber]);

    const displayName = React.useMemo(() => {
      const parts = player.name.trim().split(/\s+/);
      return parts.length >= 2 ? `${parts[0]} ${parts[1][0]}.` : parts[0];
    }, [player.name]);

    const isOnField = player.currentStatus === "onField";
    const playtime = player.currentMatchOnFieldMinutes || 0;

    const tapGesture = Gesture.Tap()
      .runOnJS(true)
      .onEnd(() => onTapPlayer());

    const panGesture = Gesture.Pan()
      .runOnJS(true)
      .onUpdate((event) => {
        translateX.value = event.translationX;
        translateY.value = event.translationY;
      })
      .onEnd((event) => {
        if (!pitchRef.current || !pitchLayout) return;

        pitchRef.current.measure((fx, fy, pWidth, pHeight, pPageX, pPageY) => {
          const dropLocalX = event.absoluteX - pPageX;
          const dropLocalY = event.absoluteY - pPageY;
          const activeGridWidth = pitchLayout.width - 40;

          const cellWidth = activeGridWidth / 7;
          const cellHeight = pitchLayout.height / 4;

          const targetedCol = Math.floor((dropLocalX - 40) / cellWidth);
          const targetedRowIndex = Math.floor(dropLocalY / cellHeight);

          if (
            targetedCol >= 0 &&
            targetedCol < 7 &&
            targetedRowIndex >= 0 &&
            targetedRowIndex < 4
          ) {
            onAssignPlayer(player.id, {
              row: rows[targetedRowIndex],
              colIndex: targetedCol,
            });
          } else {
            onAssignPlayer(player.id, null);
          }
        });

        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      });

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
      ],
      zIndex: translateX.value !== 0 || translateY.value !== 0 ? 999 : 5,
    }));

    return (
      <GestureDetector gesture={Gesture.Race(panGesture, tapGesture)}>
        <Animated.View style={[styles.playerToken(isOnField), animatedStyle]}>
          <Text style={styles.jerseyText(isOnField)}>{playerIdentifier}</Text>
          <Text
            style={styles.playerNameText(isOnField)}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {displayName}
          </Text>
          <Text style={styles.largeTimeText(isOnField)}>
            {playtime}
            <Text style={styles.smallMinText(isOnField)}>min</Text>
          </Text>
        </Animated.View>
      </GestureDetector>
    );
  },
  (prev, next) => {
    return (
      prev.player.id === next.player.id &&
      prev.player.currentStatus === next.player.currentStatus &&
      prev.player.currentMatchOnFieldMinutes ===
        next.player.currentMatchOnFieldMinutes &&
      prev.pitchLayout?.width === next.pitchLayout?.width &&
      prev.pitchLayout?.height === next.pitchLayout?.height
    );
  },
);

// ==========================================
// 🛠️ TYPE-SAFE UNISTYLES V3 STYLESHEET
// ==========================================
const styles = StyleSheet.create((theme) => ({
  playerToken: (isOnField: boolean) => ({
    backgroundColor: isOnField ? theme.colors.surface : "#060e20", // #131b2e vs #060e20
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    // Active field tiles carry the glowing Highlighter Volt outline
    borderColor: isOnField
      ? theme.colors.primaryActionBlue
      : theme.colors.border, // #d7ff00 vs #31394d
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 6,
    width: isOnField ? 44 : 58,
    height: isOnField ? 44 : 58,
    margin: isOnField ? 0 : 4,
    padding: isOnField ? 1 : 4,
  }),
  jerseyText: (isOnField: boolean) => ({
    color: theme.colors.primaryActionBlue, // Glowing volt text output: #d7ff00
    fontWeight: "800",
    fontSize: isOnField ? 10 : 12,
    lineHeight: isOnField ? 11 : 14,
  }),
  playerNameText: (isOnField: boolean) => ({
    color: theme.colors.textPrimary, // High contrast white text
    fontWeight: "500",
    textAlign: "center",
    width: "100%",
    fontSize: isOnField ? 7 : 9,
  }),
  largeTimeText: (isOnField: boolean) => ({
    color: theme.colors.accentLightBlue, // Vivid Neon Action Green: #39FF14
    fontWeight: "bold",
    fontSize: isOnField ? 9 : 11,
    marginTop: isOnField ? 0 : 1,
  }),
  smallMinText: (isOnField: boolean) => ({
    fontWeight: "normal",
    color: "rgba(255, 255, 255, 0.7)", // Semi-translucent label
    marginLeft: 1,
    fontSize: isOnField ? 5 : 7,
  }),
}));
