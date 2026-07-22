import * as SQLite from "expo-sqlite";
import { Alert, Button, StyleSheet, Text, View } from "react-native";

// Connect directly to your persistent storage file
const db = SQLite.openDatabaseSync("team_stats.db");

export function DatabaseDiagnostics() {
  const checkStoredMatches = () => {
    try {
      // 🕵️‍♂️ 1. Query absolutely everything currently inside the local SQLite table
      const rows = db.getAllSync("SELECT * FROM player_match_history");

      console.log(
        `\n📋 [SQLite Diagnostic] Found ${rows.length} total rows saved.`,
      );
      console.log(
        "📦 Complete SQLite Database Dump:\n",
        JSON.stringify(rows, null, 2),
      );

      Alert.alert(
        "SQLite Diagnostic Check",
        `Found ${rows.length} historical logs in SQLite.\n\nCheck your computer Terminal/VS Code console windows to view the full stringified matrix dump!`,
      );
    } catch (error) {
      console.error("❌ Failed diagnostic execution query:", error);
      Alert.alert("Database Error", "Failed to search table.");
    }
  };

  const clearEntireDatabase = () => {
    Alert.alert(
      "Wipe SQLite History?",
      "Are you sure you want to delete all historical logs from this phone's hardware?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Wipe Data",
          style: "destructive",
          onPress: () => {
            try {
              db.execSync("DELETE FROM player_match_history;");
              Alert.alert("Success", "SQLite database wiped completely!");
            } catch (e) {
              console.error(e);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.debugCard}>
      <Text style={styles.debugTitle}>🛠️ SQLite Internal Diagnostics</Text>
      <View style={styles.btnGap}>
        <Button
          title="🔍 Print SQLite Table to Console"
          onPress={checkStoredMatches}
          color="#38BDF8"
        />
        <Button
          title="🗑️ Hard Reset SQLite Table"
          onPress={clearEntireDatabase}
          color="#EF4444"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  debugCard: {
    backgroundColor: "#1E293B",
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#EF4444", // Red border so you remember it's a debug tool
    margin: 16,
  },
  debugTitle: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
  },
  btnGap: {
    gap: 10,
  },
});
