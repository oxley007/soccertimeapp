import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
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
import { PositionChip } from "../ui/PositionChip";

export interface TacticalMatchPitchProps {
  onFieldPlayers: Player[];
  subPlayers: Player[];
  onAssignPlayer: (
    playerId: string,
    coords: PitchSlotCoordinate | null,
  ) => void;
  // ➕ Expose update action hook directly into the tactical pitch panel ecosystem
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

  // --- MODAL INTERACTION PROFILE SELECTION STATES ---
  const [selectedProfilePlayer, setSelectedProfilePlayer] =
    useState<Player | null>(null);

  const handlePitchLayout = (event: any) => {
    const { width, height } = event.nativeEvent.layout;
    setPitchLayout({ width, height });
  };

  return (
    <View style={styles.container}>
      {/* 🚀 Opening the Unified Canvas Wrapper here to capture all coordinates globally */}
      <View style={styles.unifiedCanvasWrapper}>
        <Text style={styles.sectionTitle}>⚽ Tactical Match Pitch Matrix</Text>

        {/* --- PITCH FIELD GRID AREA WITH TRUE VECTOR HALF-FIELD MARKINGS --- */}
        <View
          style={styles.pitchContainer}
          ref={pitchRef}
          collapsable={false}
          onLayout={handlePitchLayout}
        >
          <View style={styles.pitchMarkingsAbsoluteLayer} pointerEvents="none">
            <View style={styles.halfWayLine} />

            {/* Halfway line bottom center circle arc */}
            <View style={styles.centerCircleWrapper}>
              <View style={styles.centerCircleArc} />
            </View>

            {/* 👇 NEW: Penalty area top arc overlay */}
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

        {/* --- SQUAD BENCH POOL AREA --- */}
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
      {/* ✅ Unified Canvas Wrapper closed cleanly */}
      {/* --- LIVE METRIC EDITING INTERACTIVE OVERLAY MODAL --- */}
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

/* ==========================================================================
   📦 DRAGGABLE & TAPPABLE PLAYER TOKEN SUB-COMPONENT
   ========================================================================== */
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

  const getPlayerIdentifier = () => {
    if (player.jerseyNumber && player.jerseyNumber.trim() !== "") {
      return player.jerseyNumber;
    }
    const nameParts = player.name.trim().split(/\s+/);
    return nameParts.length >= 2
      ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
      : player.name.substring(0, 2).toUpperCase();
  };

  const getFormattedDisplayName = () => {
    const nameParts = player.name.trim().split(/\s+/);
    return nameParts.length >= 2
      ? `${nameParts[0]} ${nameParts[1][0]}.`
      : nameParts[0];
  };

  const isOnField = player.currentStatus === "onField";
  const playtime = player.currentMatchOnFieldMinutes || 0;

  // 1️⃣ Create separate Tap gesture instance configuration
  const tapGesture = Gesture.Tap()
    .runOnJS(true)
    .onEnd(() => {
      onTapPlayer();
    });

  // 2️⃣ Standardize pan kinematics layout physics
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

  // 3️⃣ Use a Gesture.Race to prevent dragging from triggering accidental edit taps
  return (
    <GestureDetector gesture={Gesture.Race(panGesture, tapGesture)}>
      <Animated.View
        style={[
          styles.playerToken,
          isOnField ? styles.playerTokenField : styles.playerTokenBench,
          animatedStyle,
        ]}
      >
        <Text style={[styles.jerseyText, isOnField && styles.jerseyTextField]}>
          {getPlayerIdentifier()}
        </Text>
        <Text
          style={[
            styles.playerNameText,
            isOnField && styles.playerNameTextField,
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {getFormattedDisplayName()}
        </Text>
        <Text
          style={[styles.largeTimeText, isOnField && styles.largeTimeTextField]}
        >
          {playtime}
          <Text
            style={[styles.smallMinText, isOnField && styles.smallMinTextField]}
          >
            min
          </Text>
        </Text>
      </Animated.View>
    </GestureDetector>
  );
}

/* ==========================================================================
   📊 METRIC PROFILES INTEGRATION DIALOG MODAL LAYOUT CONTAINER
   ========================================================================== */
interface ModalPanelProps {
  player: Player;
  visible: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
}

function PlayerMetricsEditModal({
  player,
  visible,
  onClose,
  onSave,
}: ModalPanelProps) {
  const [name, setName] = useState(player.name);
  const [jersey, setJersey] = useState(player.jerseyNumber);
  const [selectedPositions, setSelectedPositions] = useState<
    FootballPosition[]
  >([]);
  const [preferredRole, setPreferredRole] = useState<FootballPosition | null>(
    player.primaryPosition,
  );

  const positionsList: FootballPosition[] = [
    "Goalie",
    "Defender",
    "Midfielder",
    "Forward",
  ];

  useEffect(() => {
    const combined: FootballPosition[] = [];
    if (player.primaryPosition) combined.push(player.primaryPosition);
    player.secondaryPositions.forEach((pos) => combined.push(pos));
    setSelectedPositions(combined);
  }, [player]);

  const handleTogglePosition = (pos: FootballPosition) => {
    if (selectedPositions.includes(pos)) {
      setSelectedPositions(selectedPositions.filter((p) => p !== pos));
    } else {
      setSelectedPositions([...selectedPositions, pos]);
    }
  };

  // --- 📈 TIME RATIO PER POSITION CHART ENGINE ---
  const calculatePositionDistributionMetrics = () => {
    const totalOnField = player.currentMatchOnFieldMinutes || 0;
    const totalAsSub = player.currentMatchAsSubMinutes || 0;
    const totalMatchTime = totalOnField + totalAsSub;

    if (totalMatchTime === 0) {
      return [{ label: "Bench/Sub", percentage: 100, color: "#475569" }];
    }

    // Build the segments using actual played record logs
    const distributions: {
      label: string;
      percentage: number;
      color: string;
    }[] = [];
    const colorsMap: Record<string, string> = {
      Forward: "#EF4444",
      Midfielder: "#3B82F6",
      Defender: "#10B981",
      Goalie: "#F59E0B",
    };

    let accountedFieldMinutes = 0;
    player.currentMatchPositionRecords.forEach((record) => {
      const pct = Math.round((record.minutesPlayed / totalMatchTime) * 100);
      accountedFieldMinutes += record.minutesPlayed;
      if (pct > 0) {
        distributions.push({
          label: record.position.substring(0, 3),
          percentage: pct,
          color: colorsMap[record.position] || "#10B981",
        });
      }
    });

    // Handle any unrecorded running time on the pitch field configuration lines
    const untrackedFieldMinutes = totalOnField - accountedFieldMinutes;
    if (untrackedFieldMinutes > 0) {
      const activeRole = player.primaryPosition || "Midfielder";
      const pct = Math.round((untrackedFieldMinutes / totalMatchTime) * 100);
      distributions.push({
        label: activeRole.substring(0, 3),
        percentage: pct,
        color: colorsMap[activeRole],
      });
    }

    // Append standard bench metric allocation weights
    if (totalAsSub > 0) {
      const subPct = Math.round((totalAsSub / totalMatchTime) * 100);
      distributions.push({
        label: "SUB",
        percentage: subPct,
        color: "#64748B",
      });
    }

    return distributions;
  };

  const chartSegments = calculatePositionDistributionMetrics();

  const handleFormSubmit = () => {
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a valid player name.");
      return;
    }
    if (selectedPositions.length === 0) {
      Alert.alert("Position Required", "Please select at least one zone.");
      return;
    }
    const secondary = selectedPositions.filter((p) => p !== preferredRole);
    onSave({
      name: name.trim(),
      jerseyNumber: jersey,
      primaryPosition: preferredRole,
      secondaryPositions: secondary,
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={modalStyles.modalBlurOverlayContainer}>
        <View style={modalStyles.modalContentCard}>
          <Text style={modalStyles.modalHeaderTitle}>
            🪪 Player Tactical Profile
          </Text>

          {/* --- 📊 TIME ROTATION PROGRESS GRAPH LAYER --- */}
          <Text style={modalStyles.metricLabel}>
            Match Playtime Breakdown Ratio:
          </Text>
          <View style={modalStyles.chartTrackBar}>
            {chartSegments.map((seg, idx) => (
              <View
                key={idx}
                style={{
                  width: `${seg.percentage}%`,
                  backgroundColor: seg.color,
                  height: "100%",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                {seg.percentage > 12 && (
                  <Text style={modalStyles.chartBarText}>
                    {seg.percentage}%
                  </Text>
                )}
              </View>
            ))}
          </View>

          {/* Chart Color Indicator Legend Row */}
          <View style={modalStyles.chartLegendRow}>
            {chartSegments.map((seg, idx) => (
              <View key={idx} style={modalStyles.legendItem}>
                <View
                  style={[
                    modalStyles.legendDot,
                    { backgroundColor: seg.color },
                  ]}
                />
                <Text style={modalStyles.legendText}>
                  {seg.label} ({seg.percentage}%)
                </Text>
              </View>
            ))}
          </View>

          {/* --- PROFILE FIELDS UPDATE EDITING FORM --- */}
          <View style={modalStyles.inputRow}>
            <TextInput
              style={[modalStyles.input, { flex: 3 }]}
              placeholder="Name"
              value={name}
              onChangeText={setName}
              placeholderTextColor="#888"
            />
            <TextInput
              style={[modalStyles.input, { flex: 1, textAlign: "center" }]}
              placeholder="No."
              value={jersey}
              onChangeText={setJersey}
              placeholderTextColor="#888"
            />
          </View>

          <Text style={modalStyles.metricLabel}>Assigned Position Zones:</Text>
          <View style={modalStyles.positionSelectorRow}>
            {positionsList.map((pos) => {
              const isSelected = selectedPositions.includes(pos);
              return (
                <PositionChip
                  key={pos}
                  label={pos}
                  isActive={isSelected}
                  onPress={() => handleTogglePosition(pos)}
                />
              );
            })}
          </View>

          <Text style={modalStyles.metricLabel}>Preferred Core Role:</Text>
          <View style={modalStyles.positionSelectorRow}>
            {positionsList.map((pos) => {
              const isAvailable = selectedPositions.includes(pos);
              const isPreferred = preferredRole === pos;
              return (
                <PositionChip
                  key={pos}
                  label={pos}
                  isActive={isPreferred}
                  isPreferred={isPreferred}
                  isDisabled={!isAvailable}
                  onPress={() =>
                    setPreferredRole(preferredRole === pos ? null : pos)
                  }
                />
              );
            })}
          </View>

          {/* Dialog Action Buttons */}
          <View style={modalStyles.btnActionContainer}>
            <TouchableOpacity
              style={[modalStyles.dialogBtn, { backgroundColor: "#475569" }]}
              onPress={onClose}
            >
              <Text style={modalStyles.btnText}>Dismiss</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[modalStyles.dialogBtn, { backgroundColor: "#EAB308" }]}
              onPress={handleFormSubmit}
            >
              <Text style={[modalStyles.btnText, { color: "#0F172A" }]}>
                Save Profile
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ==========================================================================
   🎨 DESIGN STYLESHEET LAYOUT MAPS
   ========================================================================== */
const styles = StyleSheet.create({
  container: {
    padding: 12,
    backgroundColor: "#111",
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
    marginVertical: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  // 🎨 Add this to your stylesheet maps:
  unifiedCanvasWrapper: {
    width: "100%",
    position: "relative",
    overflow: "visible", // 🔓 Allows children tokens to cross bounds smoothly
    zIndex: 50,
  },

  // Clean up your existing container styles to unbind them completely:
  pitchContainer: {
    backgroundColor: "#2e6f40",
    borderRadius: 8,
    paddingTop: 4,
    paddingBottom: 12,
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.8)",
    marginBottom: 16,
    height: 260,
    position: "relative",
    overflow: "visible", // 🔓 Ensure overflow is entirely visible here too
  },
  benchContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    backgroundColor: "transparent",
    borderRadius: 8,
    padding: 10,
    minHeight: 80,
    borderWidth: 2,
    borderColor: "#999",
    overflow: "visible", // 🔓 Fully unbounded
  },

  pitchMarkMarkingsAbsoluteLayer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 40,
    right: 0,
    zIndex: 0,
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
  // 1. Add this wrapper style to crop the circle cleanly
  centerCircleWrapper: {
    position: "absolute",
    top: 0, // Pins it directly to the halfway line
    left: "50%",
    marginLeft: -30, // Half of the circle width (60 / 2)
    width: 60,
    height: 30, // Exactly half of the circle height (60 / 2)
    overflow: "hidden", // ✂️ Cuts off everything outside this box
  },
  // 2. Update your circle style
  centerCircleArc: {
    position: "absolute",
    top: -30, // Shifts the circle up by 30px so only the bottom half sits in the wrapper
    left: 0,
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.45)",
    backgroundColor: "transparent",
  },

  // Places a 60x30px clipping box exactly above the penalty area
  penaltyArcWrapper: {
    position: "absolute",
    bottom: 64, // Matches penaltyAreaBox height (64px) to sit right on top of it
    left: "50%",
    marginLeft: -30, // Center it horizontally (Half of the 60px arc width)
    width: 60,
    height: 30, // Half of the circle height
    overflow: "hidden", // ✂️ Cuts off the bottom half of the circle
  },
  // The circle inside that shifts down so only the top half shows
  penaltyArc: {
    position: "absolute",
    top: 0, // Kept at the top edge of the wrapper box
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
    // ✅ FIXED: Keeps individual slot rows organized behind the active drag token layers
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
    textShadowColor: "rgba(0, 0, 0, 0.75)",
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 4,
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
    // ✅ FIXED: Ensures cell wrapper view leaves overflow tracking entirely unbound
    overflow: "visible",
  },
  emptySlotText: {
    color: "rgba(255,255,255,0.2)",
    fontSize: 16,
    fontWeight: "300",
  },
  emptyBenchText: {
    color: "#666",
    fontSize: 12,
    fontStyle: "italic",
    textAlign: "center",
    width: "100%",
    marginTop: 20,
  },
  playerToken: {
    backgroundColor: "#007AFF",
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
    color: "#FFCC00",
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

const modalStyles = StyleSheet.create({
  modalBlurOverlayContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContentCard: {
    width: Dimensions.get("window").width - 32,
    backgroundColor: "#1E293B",
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: "#334155",
  },
  modalHeaderTitle: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 14,
    textAlign: "center",
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 6,
  },
  inputRow: { flexDirection: "row", gap: 8, marginVertical: 10 },
  input: {
    backgroundColor: "#0F172A",
    color: "#F8FAFC",
    padding: 12,
    borderRadius: 6,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  positionSelectorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
    marginVertical: 4,
  },
  btnActionContainer: { flexDirection: "row", gap: 8, marginTop: 18 },
  dialogBtn: { flex: 1, padding: 14, borderRadius: 6, alignItems: "center" },
  btnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  chartTrackBar: {
    height: 26,
    width: "100%",
    backgroundColor: "#0F172A",
    borderRadius: 6,
    flexDirection: "row",
    overflow: "hidden",
    marginVertical: 4,
  },
  chartBarText: { color: "#fff", fontSize: 10, fontWeight: "bold" },
  chartLegendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
    justifyContent: "center",
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: "#64748B", fontSize: 10, fontWeight: "500" },
});
