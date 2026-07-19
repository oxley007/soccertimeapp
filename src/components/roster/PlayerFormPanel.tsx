import { useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { FootballPosition, Player } from "../../types/player";
import { PositionChip } from "../ui/PositionChip";

interface PlayerFormPanelProps {
  editingPlayerId: string | null;
  players?: Player[]; // ✨ FIXED: Made optional for safe inline list use
  player?: Player; // ✨ NEW: Accepts the direct player reference from the row card
  onSavePlayer: (playerData: {
    name: string;
    jerseyNumber: string;
    primaryPosition: FootballPosition | null;
    secondaryPositions: FootballPosition[];
  }) => void;
  onCancel: () => void;
}

export function PlayerFormPanel({
  editingPlayerId,
  players = [], // Fallback default to empty array
  player, // Destructure the passed inline object
  onSavePlayer,
  onCancel,
}: PlayerFormPanelProps) {
  const [playerName, setPlayerName] = useState("");
  const [jersey, setJersey] = useState("");
  const [selectedPositions, setSelectedPositions] = useState<
    FootballPosition[]
  >([]);
  const [preferredRole, setPreferredRole] = useState<FootballPosition | null>(
    null,
  );

  const positionsList: FootballPosition[] = [
    "Goalie",
    "Defender",
    "Midfielder",
    "Forward",
  ];

  // 🌟 FIX: Determine a single stable string dependency pointer
  const stableTargetId = player?.id || editingPlayerId;

  useEffect(() => {
    // Look up target data using our prioritized fallback logic
    const targetPlayer =
      player ||
      (editingPlayerId ? players.find((p) => p.id === editingPlayerId) : null);

    if (targetPlayer) {
      setPlayerName(targetPlayer.name);
      setJersey(targetPlayer.jerseyNumber);

      const combined: FootballPosition[] = [];
      if (targetPlayer.primaryPosition) {
        combined.push(targetPlayer.primaryPosition);
      }
      targetPlayer.secondaryPositions.forEach((p) => combined.push(p));

      setSelectedPositions(combined);
      setPreferredRole(targetPlayer.primaryPosition);
    } else {
      resetLocalForm();
    }
    // 🌟 FIX: Depend strictly on the stable string variable to avoid infinite mutation loops
  }, [stableTargetId]);

  useEffect(() => {
    if (selectedPositions.length < 2) {
      setPreferredRole(null);
    } else if (preferredRole && !selectedPositions.includes(preferredRole)) {
      setPreferredRole(null);
    }
  }, [selectedPositions]);

  const resetLocalForm = () => {
    setPlayerName("");
    setJersey("");
    setSelectedPositions([]);
    setPreferredRole(null);
  };

  const handleTogglePosition = (pos: FootballPosition) => {
    if (selectedPositions.includes(pos)) {
      setSelectedPositions(selectedPositions.filter((p) => p !== pos));
    } else {
      setSelectedPositions([...selectedPositions, pos]);
    }
  };

  const handleSubmit = () => {
    if (!playerName.trim()) {
      Alert.alert("Missing Name", "Please enter a player name.");
      return;
    }

    if (selectedPositions.length === 0) {
      Alert.alert(
        "Position Required",
        "At least one position played must be selected.",
      );
      return;
    }

    let finalJerseyValue = jersey.trim();
    if (!finalJerseyValue) {
      const nameParts = playerName.trim().split(/\s+/);
      const initials = nameParts
        .map((part) => part.charAt(0))
        .join("")
        .toUpperCase();
      finalJerseyValue =
        initials.length > 0
          ? initials.substring(0, 3)
          : playerName.trim().substring(0, 2).toUpperCase();
    }

    const secondary = selectedPositions.filter((p) => p !== preferredRole);

    onSavePlayer({
      name: playerName.trim(),
      jerseyNumber: finalJerseyValue,
      primaryPosition: preferredRole,
      secondaryPositions: secondary,
    });

    if (!editingPlayerId) {
      resetLocalForm();
    }
  };

  return (
    <View
      style={[
        styles.formPanel,
        editingPlayerId !== null && styles.formPanelEditingMode,
      ]}
    >
      <Text
        style={[
          styles.formLabel,
          editingPlayerId ? { color: "#EAB308" } : { color: "#94A3B8" },
        ]}
      >
        {editingPlayerId
          ? "⚡ Modify Selected Profile:"
          : "Add New Player Profile:"}
      </Text>

      <View style={styles.inputRow}>
        <TextInput
          style={[styles.input, { flex: 3 }]}
          placeholder="Player Name"
          value={playerName}
          onChangeText={setPlayerName}
          placeholderTextColor="#888"
        />
        <View style={{ flex: 1, alignItems: "center" }}>
          <TextInput
            style={[styles.input, { width: "100%", textAlign: "center" }]}
            placeholder="No."
            value={jersey}
            onChangeText={setJersey}
            keyboardType="default"
            placeholderTextColor="#888"
          />
          <Text style={styles.optionalLabel}>optional</Text>
        </View>
      </View>

      <Text style={styles.formLabel}>Positions Played:</Text>
      <Text style={styles.formSubLabel}>
        Tap all zones this player can safely play
      </Text>
      <View style={styles.positionSelectorRow}>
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

      {selectedPositions.length >= 2 && (
        <View style={styles.animatedContainer}>
          <Text style={styles.formLabel}>Preferred Role (Optional):</Text>
          <Text style={styles.formSubLabel}>
            Select their absolute best position to weight rotation priorities
            first
          </Text>
          <View style={styles.positionSelectorRow}>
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
        </View>
      )}

      <View
        style={[
          styles.btnContainer,
          editingPlayerId
            ? { flexDirection: "row" }
            : { flexDirection: "column" },
        ]}
      >
        {editingPlayerId && (
          <TouchableOpacity
            style={[styles.submitBtn, { flex: 1, backgroundColor: "#475569" }]}
            onPress={onCancel}
          >
            <Text style={styles.submitBtnText}>Cancel</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.submitBtn,
            {
              flex: editingPlayerId ? 2 : 0,
              backgroundColor: editingPlayerId ? "#EAB308" : "#10B981",
            },
          ]}
          onPress={handleSubmit}
        >
          <Text
            style={[
              styles.submitBtnText,
              editingPlayerId && { color: "#0F172A" },
            ]}
          >
            {editingPlayerId
              ? "Update Profile Changes"
              : "Add Player to Active Team"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formPanel: {
    backgroundColor: "#1E293B",
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
    marginTop: 16,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 0,
  },
  formPanelEditingMode: {
    borderColor: "#EAB308",
    backgroundColor: "#1E1B13",
  },
  formLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
  },
  formSubLabel: {
    color: "#64748B",
    fontSize: 10,
    marginBottom: 6,
    marginTop: 1,
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#0F172A",
    color: "#F8FAFC",
    padding: 12,
    borderRadius: 6,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  optionalLabel: {
    color: "#64748B",
    fontSize: 9,
    fontWeight: "500",
    marginTop: 4,
    textTransform: "lowercase",
  },
  positionSelectorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
    marginBottom: 6,
    marginTop: 4,
  },
  animatedContainer: {
    marginTop: 4,
    paddingVertical: 4,
    borderTopWidth: 1,
    borderColor: "#232E3F",
  },
  btnContainer: {
    gap: 8,
    marginTop: 8,
  },
  submitBtn: {
    backgroundColor: "#10B981",
    padding: 14,
    borderRadius: 6,
    alignItems: "center",
  },
  submitBtnText: {
    color: "#F8FAFC",
    fontSize: 15,
    fontWeight: "700",
  },
});
