// src/app/_layout.tsx
import * as Sentry from "@sentry/react-native";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SQLite from "expo-sqlite";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useRevenueCatListener } from "../hooks/useRevenueCatListener";
import "../services/firebase";
import { RevenueCatService } from "../services/revenueCatService";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

// 🔒 DEFENSIVE INITIALIZATION GUARD: Prevents infinite string regex backtracking crash inside Hermes AOT bundles
if (sentryDsn && sentryDsn.trim() !== "" && sentryDsn.startsWith("http")) {
  Sentry.init({
    dsn: sentryDsn,
    debug: __DEV__,
    environment: __DEV__ ? "development" : "production",
  });
} else {
  console.warn(
    "⚠️ Sentry initialization deferred: A valid EXPO_PUBLIC_SENTRY_DSN URL was not found.",
  );
}

function RootLayout() {
  const colorScheme = useColorScheme();
  const [isDbReady, setIsDbReady] = useState(false);

  useEffect(() => {
    RevenueCatService.initialize();

    async function initializeDatabase() {
      try {
        // ⚡ Asynchronously open the database connection to bypass the TestFlight Hermes SIGABRT crash
        const db = await SQLite.openDatabaseAsync("team_stats.db");

        // 📝 Removed trailing semicolons from the schema definition to prevent Java NPEs on Android Hermes engines
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS player_match_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            matchId TEXT,
            playerId TEXT,
            totalTimeOnField INTEGER,
            totalTimeAsSub INTEGER,
            positionBreakdown TEXT
          )
        `);
        console.log("🎒 SQLite initialized successfully");
        setIsDbReady(true);
      } catch (error) {
        console.error("❌ SQLite initialization failed", error);
        // Fail gracefully by allowing the UI to mount even if data layers fail
        setIsDbReady(true);
      }
    }

    initializeDatabase();
  }, []);

  useRevenueCatListener();

  // Use the existing splash overlay as a protective mount-gate while the native DB thread resolves
  if (!isDbReady) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemeProvider
          value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
        >
          <AnimatedSplashOverlay />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
  }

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

// 👈 Wrap your root output layout to trace system performance and runtime crashes
export default Sentry.wrap(RootLayout);
