import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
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
        <Animated.View
          style={[
            styles.playerToken,
            isOnField ? styles.playerTokenField : styles.playerTokenBench,
            animatedStyle,
          ]}
        >
          <Text
            style={[styles.jerseyText, isOnField && styles.jerseyTextField]}
          >
            {playerIdentifier}
          </Text>
          <Text
            style={[
              styles.playerNameText,
              isOnField && styles.playerNameTextField,
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {displayName}
          </Text>
          <Text
            style={[
              styles.largeTimeText,
              isOnField && styles.largeTimeTextField,
            ]}
          >
            {playtime}
            <Text
              style={[
                styles.smallMinText,
                isOnField && styles.smallMinTextField,
              ]}
            >
              min
            </Text>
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

const styles = StyleSheet.create({
  playerToken: {
    backgroundColor: "#0284C7",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 6,
  },
  playerTokenBench: { width: 58, height: 58, margin: 4, padding: 4 },
  playerTokenField: { width: 44, height: 44, padding: 1 },
  jerseyText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
    lineHeight: 14,
  },
  jerseyTextField: { fontSize: 10, lineHeight: 11 },
  playerNameText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "500",
    textAlign: "center",
    width: "100%",
  },
  playerNameTextField: { fontSize: 7 },
  largeTimeText: {
    color: "#38BDF8",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 1,
  },
  largeTimeTextField: { fontSize: 9, marginTop: 0 },
  smallMinText: {
    fontSize: 7,
    fontWeight: "normal",
    color: "rgba(255,255,255,0.7)",
    marginLeft: 1,
  },
  smallMinTextField: { fontSize: 5 },
});
