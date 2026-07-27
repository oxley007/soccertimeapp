import { useEffect, useState } from "react";
import { Alert, Text, TextInput, TouchableOpacity, View } from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hooks
import { StyleSheet } from "react-native-unistyles";
import { FootballPosition, Player } from "../../types/player";
import { PositionChip } from "../ui/PositionChip";

interface PlayerFormPanelProps {
  editingPlayerId: string | null;
  players?: Player[];
  player?: Player;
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
  players = [],
  player,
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

  const stableTargetId = player?.id || editingPlayerId;

  useEffect(() => {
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

  const isEditing = editingPlayerId !== null;

  return (
    <View style={styles.formPanel(isEditing)}>
      <Text style={styles.formLabelHeading(isEditing)}>
        {isEditing ? "⚡ Modify Selected Profile:" : "Add New Player Profile:"}
      </Text>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.nameInput}
          placeholder="Player Name"
          value={playerName}
          onChangeText={setPlayerName}
          placeholderTextColor="#64748B"
        />
        <View style={styles.jerseyInputContainer}>
          <TextInput
            style={styles.jerseyInput}
            placeholder="No."
            value={jersey}
            onChangeText={setJersey}
            keyboardType="default"
            placeholderTextColor="#64748B"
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

      <View style={styles.btnContainer(isEditing)}>
        {isEditing && (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={onCancel}
            activeOpacity={0.7}
          >
            <Text style={styles.submitBtnTextState(isEditing)}>Cancel</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.submitBtn(isEditing)}
          onPress={handleSubmit}
          activeOpacity={0.7}
        >
          <Text style={styles.submitBtnTextState(isEditing)}>
            {isEditing ? "Update Profile Changes" : "Add Player to Active Team"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  formPanel: (isEditing: boolean) => ({
    backgroundColor: isEditing ? "#1E1B13" : theme.colors.surface, // Subdued warning gold vs dark card background
    padding: theme.margins.md,
    borderWidth: 1,
    borderColor: isEditing ? theme.colors.alertYellow : theme.colors.border, // Highlight yellow alerts when editing
    marginTop: theme.margins.md,
    borderRadius: 12,
    marginHorizontal: theme.margins.md,
    marginBottom: 0,
  }),
  formLabelHeading: (isEditing: boolean) => ({
    color: isEditing ? theme.colors.alertYellow : theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  }),
  formLabel: {
    color: theme.colors.textSecondary,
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
  nameInput: {
    flex: 3,
    backgroundColor: "#060e20", // brand-input surface configuration
    color: theme.colors.textPrimary,
    padding: 12,
    borderRadius: 6,
    fontSize: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  jerseyInputContainer: {
    flex: 1,
    alignItems: "center",
  },
  jerseyInput: {
    width: "100%",
    textAlign: "center",
    backgroundColor: "#060e20",
    color: theme.colors.textPrimary,
    padding: 12,
    borderRadius: 6,
    fontSize: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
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
  // ... preceding stylesheet keys remain identical
  animatedContainer: {
    marginTop: 4,
    paddingVertical: 4,
    borderTopWidth: 1,
    borderColor: "#232E3F",
  },
  btnContainer: (isEditing: boolean) => ({
    flexDirection: isEditing ? "row" : "column",
    gap: 8,
    marginTop: 8,
  }), // 🎯 FIX: Correctly close the implicit object wrapper with ) instead of }
  cancelBtn: {
    flex: 1,
    backgroundColor: "#475569",
    padding: 14,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtn: (isEditing: boolean) => ({
    flex: isEditing ? 2 : 0,
    backgroundColor: isEditing ? theme.colors.alertYellow : "#39FF14",
    padding: 14,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  }),
  submitBtnTextState: (isEditing: boolean) => ({
    color: isEditing ? "#0b1326" : "#0F172A",
    fontSize: 15,
    fontWeight: "700",
  }),
}));
