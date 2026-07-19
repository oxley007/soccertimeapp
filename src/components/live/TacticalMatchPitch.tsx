import { useRef, useState } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import {
  FootballPosition,
  PitchSlotCoordinate,
  Player,
} from "../../types/player";
import { DraggablePlayerToken } from "./DraggablePlayerToken";
import { PlayerMetricsEditModal } from "./PlayerMetricsEditModal";

export interface TacticalMatchPitchProps {
  onFieldPlayers: Player[];
  subPlayers: Player[];
  onAssignPlayer: (
    playerId: string,
    coords: PitchSlotCoordinate | null,
  ) => void;
  onUpdatePlayerProfile?: (id: string, updatedData: any) => void;
}

export function TacticalMatchPitch({
  onFieldPlayers,
  subPlayers,
  onAssignPlayer,
  onUpdatePlayerProfile,
}: TacticalMatchPitchProps) {
  const rows: FootballPosition[] = [
    "Forward",
    "Midfielder",
    "Defender",
    "Goalie",
  ];
  const columns = Array.from({ length: 7 }, (_, i) => i);

  const [pitchLayout, setPitchLayout] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const pitchRef = useRef<View>(null);
  const [selectedProfilePlayer, setSelectedProfilePlayer] =
    useState<Player | null>(null);

  const handlePitchLayout = (event: any) => {
    const { width, height } = event.nativeEvent.layout;
    setPitchLayout({ width, height });
  };

  return (
    <View style={styles.container}>
      <View style={styles.unifiedCanvasWrapper}>
        <Text style={styles.sectionTitle}>⚽ Tactical Match Pitch Matrix</Text>

        <View
          style={styles.pitchContainer}
          ref={pitchRef}
          collapsable={false}
          onLayout={handlePitchLayout}
        >
          <View style={styles.pitchMarkingsAbsoluteLayer} pointerEvents="none">
            <View style={styles.halfWayLine} />
            <View style={styles.centerCircleWrapper}>
              <View style={styles.centerCircleArc} />
            </View>
            <View style={styles.penaltyArcWrapper}>
              <View style={styles.penaltyArc} />
            </View>
            <View style={styles.penaltyAreaBox} />
            <View style={styles.goalAreaBox} />
          </View>

          {rows.map((row) => (
            <View key={row} style={styles.rowContainer}>
              <View style={styles.rowLabelContainer}>
                <Text style={styles.rowLabel}>
                  {row.substring(0, 3).toUpperCase()}
                </Text>
              </View>
              <View style={styles.slotsWrapper}>
                {columns.map((colIndex) => {
                  const assignedPlayer = onFieldPlayers.find(
                    (p) =>
                      p.pitchCoordinates?.row === row &&
                      p.pitchCoordinates?.colIndex === colIndex,
                  );

                  return (
                    <View key={colIndex} style={styles.gridSlot}>
                      {assignedPlayer ? (
                        <View style={styles.pitchTokenWrapper}>
                          <DraggablePlayerToken
                            player={assignedPlayer}
                            pitchLayout={pitchLayout}
                            pitchRef={pitchRef}
                            onAssignPlayer={onAssignPlayer}
                            onTapPlayer={() =>
                              setSelectedProfilePlayer(assignedPlayer)
                            }
                          />
                        </View>
                      ) : (
                        <Text style={styles.emptySlotText}>+</Text>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>
          🪑 Squad Bench Pool (Drag to Field / Tap for stats/edit)
        </Text>
        <View style={styles.benchContainer}>
          {subPlayers.length === 0 ? (
            <Text style={styles.emptyBenchText}>No players on the bench</Text>
          ) : (
            subPlayers.map((player) => (
              <DraggablePlayerToken
                key={player.id}
                player={player}
                pitchLayout={pitchLayout}
                pitchRef={pitchRef}
                onAssignPlayer={onAssignPlayer}
                onTapPlayer={() => setSelectedProfilePlayer(player)}
              />
            ))
          )}
        </View>
      </View>

      {selectedProfilePlayer && (
        <PlayerMetricsEditModal
          player={selectedProfilePlayer}
          visible={selectedProfilePlayer !== null}
          onClose={() => setSelectedProfilePlayer(null)}
          onSave={(updatedData) => {
            if (onUpdatePlayerProfile) {
              onUpdatePlayerProfile(selectedProfilePlayer.id, updatedData);
            }
            setSelectedProfilePlayer(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 12, backgroundColor: "#0F172A" },
  sectionTitle: {
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "bold",
    marginVertical: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  unifiedCanvasWrapper: {
    width: "100%",
    position: "relative",
    overflow: "visible",
    zIndex: 50,
  },
  pitchContainer: {
    backgroundColor: "#15803d",
    borderRadius: 8,
    paddingTop: 4,
    paddingBottom: 12,
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.8)",
    marginBottom: 16,
    height: 260,
    position: "relative",
    overflow: "visible",
  },
  benchContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    backgroundColor: "#1E293B",
    borderRadius: 8,
    padding: 10,
    minHeight: 80,
    borderWidth: 1,
    borderColor: "#334155",
    overflow: "visible",
  },
  pitchMarkingsAbsoluteLayer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 40,
    right: 0,
    zIndex: 0,
  },
  halfWayLine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  centerCircleWrapper: {
    position: "absolute",
    top: 0,
    left: "50%",
    marginLeft: -30,
    width: 60,
    height: 30,
    overflow: "hidden",
  },
  centerCircleArc: {
    position: "absolute",
    top: -30,
    left: 0,
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.45)",
    backgroundColor: "transparent",
  },
  penaltyArcWrapper: {
    position: "absolute",
    bottom: 64,
    left: "50%",
    marginLeft: -30,
    width: 60,
    height: 30,
    overflow: "hidden",
  },
  penaltyArc: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.45)",
    backgroundColor: "transparent",
  },
  penaltyAreaBox: {
    position: "absolute",
    bottom: 0,
    left: "50%",
    width: 170,
    height: 64,
    marginLeft: -85,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: "rgba(255,255,255,0.45)",
    backgroundColor: "transparent",
  },
  goalAreaBox: {
    position: "absolute",
    bottom: 0,
    left: "50%",
    width: 80,
    height: 22,
    marginLeft: -40,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: "rgba(255,255,255,0.45)",
    backgroundColor: "transparent",
  },
  rowContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    marginVertical: 4,
    zIndex: 1,
  },
  rowLabelContainer: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 10,
    fontWeight: "bold",
  },
  slotsWrapper: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  gridSlot: {
    width: (Dimensions.get("window").width - 72) / 7,
    height: 44,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  pitchTokenWrapper: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  emptySlotText: {
    color: "rgba(255,255,255,0.2)",
    fontSize: 16,
    fontWeight: "300",
  },
  emptyBenchText: {
    color: "#64748B",
    fontSize: 12,
    fontStyle: "italic",
    textAlign: "center",
    width: "100%",
    marginTop: 20,
  },
});
