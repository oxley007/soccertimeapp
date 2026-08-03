import * as Sentry from "@sentry/react-native";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { DatabaseService } from "../services/databaseService"; // 👈 ADD THIS IMPORT
import "../services/firebase";
import { RevenueCatService } from "../services/revenueCatService";
import { usePlayerStore } from "../store/usePlayerStore"; // 👈 IMPORT THE STORE

// 🦄 INITIALISE UNISTYLES V3 RUNTIME ENGINE BEFORE COMPONENT MOUNT
import "../theme/unistyles";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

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
  const [isDbReady, setIsDbReady] = useState(false);
  const [isRcReady, setIsRcReady] = useState(false);
  const [storeReady, setStoreReady] = useState(false);

  useEffect(() => {
    // 🔍 Listen directly to Zustand's internal hydration events
    const unsubHydrate = usePlayerStore.persist.onHydrate(() =>
      setStoreReady(false),
    );
    const unsubFinish = usePlayerStore.persist.onFinishHydration(() =>
      setStoreReady(true),
    );

    // ✅ FIX: Safely invoke the method with parens to resolve current state instantly
    if (usePlayerStore.persist.hasHydrated()) {
      setStoreReady(true);
    }

    return () => {
      unsubHydrate();
      unsubFinish();
    };
  }, []);

  useEffect(() => {
    // 🚧 ENFORCE ORDER OF OPERATIONS: Zero async overwrite races
    if (!storeReady) return;

    async function bootstrapNativeLayers() {
      try {
        // 1. Initialize RevenueCat Client Engine safely
        await RevenueCatService.initialize();
        setIsRcReady(true);

        // 2. 🤖 PLATFORM ARCHITECTURE FORK SEPARATION
        await DatabaseService.executeWriteTransaction(async (db) => {
          if (Platform.OS === "ios") {
            // ==========================================
            // 🍎 STRATEGY A: APPLE iOS SCHEMA CHECKER
            // ==========================================
            await db.execAsync(`
              CREATE TABLE IF NOT EXISTS player_match_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                matchId TEXT,
                playerId TEXT,
                totalTimeOnField INTEGER,
                totalTimeAsSub INTEGER,
                positionBreakdown TEXT,
                homeScore INTEGER DEFAULT 0,
                awayScore INTEGER DEFAULT 0
             )
           `);

            try {
              const tableInfo: any[] = await db.getAllAsync(
                `PRAGMA table_info(player_match_history)`,
              );
              const existingColumns = tableInfo.map((col: any) => col.name);

              if (!existingColumns.includes("homeScore")) {
                console.log(
                  "[SQLite iOS Migration] Patching missing 'homeScore' column.",
                );
                await db.execAsync(
                  "ALTER TABLE player_match_history ADD COLUMN homeScore INTEGER DEFAULT 0",
                );
              }

              if (!existingColumns.includes("awayScore")) {
                console.log(
                  "[SQLite iOS Migration] Patching missing 'awayScore' column.",
                );
                await db.execAsync(
                  "ALTER TABLE player_match_history ADD COLUMN awayScore INTEGER DEFAULT 0",
                );
              }
            } catch (iosMigrationError) {
              console.error(
                "[SQLite iOS Migration] Column patch skipped:",
                iosMigrationError,
              );
            }
          } else {
            // ==========================================
            // 🤖 STRATEGY B: GOOGLE ANDROID HIGH-SPEED INITIALIZATION
            // ==========================================
            await db.execAsync(`
              CREATE TABLE IF NOT EXISTS player_match_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                matchId TEXT,
                playerId TEXT,
                totalTimeOnField INTEGER,
                totalTimeAsSub INTEGER,
                positionBreakdown TEXT,
                homeScore INTEGER DEFAULT 0,  
                awayScore INTEGER DEFAULT 0   
             )
           `);
          }
        });

        console.log(
          `🎒 SQLite initialized successfully for ${Platform.OS.toUpperCase()}`,
        );
        setIsDbReady(true);
      } catch (error) {
        console.error("❌ Subsystem initialization failed", error);
        setIsDbReady(true);
        setIsRcReady(true);
      }
    }

    bootstrapNativeLayers();
  }, [storeReady]);

  // 🎧 Only mount listener once RevenueCat engine config has executed and storage is stable
  useRevenueCatListenerGated(storeReady && isRcReady);

  // Remaining layout markup follows below...

  // Splash screen acts as the safety gate protecting against asynchronous rehydration layout shifts
  if (!isDbReady || !storeReady || !isRcReady) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemeProvider value={DarkTheme}>
          <AnimatedSplashOverlay />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={DarkTheme}>
        <AnimatedSplashOverlay />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

// Helper hook component wrapper to bypass conditional hook execution constraints cleanly
function useRevenueCatListenerGated(shouldListen: boolean) {
  const toggleSubscription = usePlayerStore(
    (state) => state.toggleSubscription,
  );

  useEffect(() => {
    if (!shouldListen) return;

    const unsubscribe = RevenueCatService.listenToCustomerInfo((isPremium) => {
      toggleSubscription(isPremium);
    });

    return () => {
      unsubscribe();
    };
  }, [shouldListen, toggleSubscription]);
}

export default Sentry.wrap(RootLayout);
