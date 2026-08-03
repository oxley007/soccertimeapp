import { useRef, useState } from "react";
import { Text, View } from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hook weight
import { StyleSheet } from "react-native-unistyles";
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
          {/* 🎯 RADIAL FIELD VIBE GRADIENT ACCENT OVERLAY */}
          <View
            style={styles.pitchRadialGradientOverlay}
            pointerEvents="none"
          />

          {/* Native-Thread Grass Field Markings Layers */}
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

// ==========================================
// 🛠️ TYPE-SAFE UNISTYLES V3 STYLESHEET
// ==========================================
const styles = StyleSheet.create((theme) => ({
  container: {
    padding: 12,
    backgroundColor: theme.colors.background, // Deep Space Navy: #0b1326
    // ✅ ADDED: Ensure the parent canvas container allows total structural breakout
    overflow: "visible",
    zIndex: 1,
  },
  sectionTitle: {
    color: theme.colors.textPrimary, // #FFFFFF High Contrast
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
    zIndex: 50, // Keep this high so it floats above standard navigation layers
  },
  pitchContainer: {
    backgroundColor: "#133a27",
    borderRadius: 8,
    paddingTop: 4,
    paddingBottom: 12,
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: theme.colors.primaryActionBlue,
    marginBottom: 16,
    height: 260,
    position: "relative",
    overflow: "visible",
    // ✅ CHANGED: Equalised stack weights with the bench so they share a flat layered plane
    zIndex: 20,
  },
  pitchRadialGradientOverlay: {
    position: "absolute",
    top: -50, // 🚨 THE BUG: Bleeds outside the pitch container when overflow is visible!
    left: -50,
    borderRadius: 9999, // 🚨 Forms the massive overlapping oval shape
    zIndex: 0,
  },

  benchContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    backgroundColor: "transparent",
    borderRadius: 8,
    padding: 10,
    minHeight: 80,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "visible",
    // ✅ CHANGED: Elevated to match the pitch container. Now, tokens moving between either
    // container layer will never be covered up by the structural background shapes.
    zIndex: 20,
  },
  pitchMarkingsAbsoluteLayer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 40,
    right: 0,
    zIndex: 1,
  },
  halfWayLine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.35)",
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
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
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
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "transparent",
  },
  penaltyAreaBox: {
    position: "absolute",
    bottom: 0,
    left: "50%",
    width: 170,
    height: 64,
    marginLeft: -85,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "transparent",
  },
  goalAreaBox: {
    position: "absolute",
    bottom: 0,
    left: "50%",
    width: 80,
    height: 22,
    marginLeft: -40,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "transparent",
  },
  rowContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    marginVertical: 4,
    // ✅ CHANGED: Stripped fixed zIndex here so stacking can be handled cleanly at the individual grid slot/token level
    overflow: "visible",
  },
  rowLabelContainer: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 10,
    fontWeight: "bold",
  },
  slotsWrapper: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    overflow: "visible", // ✅ ADDED: Prevent slot containers from clipping active tokens
  },
  gridSlot: {
    width: "13%",
    height: 44,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible", // ✅ ADDED: Allows active dragging components to break outward
  },
  pitchTokenWrapper: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
    zIndex: 999, // ✅ CHANGED: Maximise stacking height so active selections float above underlying static nodes
  },
  emptySlotText: {
    color: "rgba(255, 255, 255, 0.4)",
    fontSize: 14,
    fontWeight: "400",
  },
  emptyBenchText: {
    color: "#64748B",
    fontSize: 12,
    fontStyle: "italic",
    textAlign: "center",
    width: "100%",
    marginTop: 20,
  },
}));
