// src/app/_layout.tsx
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SQLite from "expo-sqlite"; // ✅ Good
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useRevenueCatListener } from "../hooks/useRevenueCatListener";
import "../services/firebase";
import { RevenueCatService } from "../services/revenueCatService";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

export default function RootLayout() {
  const colorScheme = useColorScheme();

  // ⚡️ Run setup configurations exactly ONCE on app boot
  useEffect(() => {
    // Initialize RevenueCat
    RevenueCatService.initialize();

    try {
      // 1. Open the database file on the phone
      const db = SQLite.openDatabaseSync("team_stats.db");

      // 2. Create the table safely inside the useEffect wrapper
      db.execSync(`
        CREATE TABLE IF NOT EXISTS player_match_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          matchId TEXT,
          playerId TEXT,
          totalTimeOnField INTEGER,
          totalTimeAsSub INTEGER,
          positionBreakdown TEXT
        );
      `);
      console.log("🎒 SQLite initialized successfully");
    } catch (error) {
      console.error("❌ SQLite initialization failed", error);
    }
  }, []); // 👈 The empty array ensures this block only ever fires once!

  useRevenueCatListener();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
