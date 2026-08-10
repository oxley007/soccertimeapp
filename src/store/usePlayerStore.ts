// src/store/usePlayerStore.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DatabaseService } from "../services/databaseService";
import { PlayerStoreState } from "../types/player";

// Slice Imports
import { createLiveMatchSlice } from "./slices/createLiveMatchSlice";
import { createMatchConfigSlice } from "./slices/createMatchConfigSlice";
import { createMonetisationSlice } from "./slices/createMonetisationSlice";
import { createNotificationSlice } from "./slices/createNotificationSlice";
import { createRosterSlice } from "./slices/createRosterSlice";

export const usePlayerStore = create<PlayerStoreState>()(
  persist(
    (set, get, store) => ({
      // 1️⃣ Domain Slice Composition Layout Chains
      ...createMonetisationSlice(set, get, store),
      ...createRosterSlice(set, get, store),
      ...createMatchConfigSlice(set, get, store),
      ...createLiveMatchSlice(set, get, store),
      ...createNotificationSlice(set, get, store),

      // 2️⃣ Global Cloud Restore Handler Pass (No Trailing Semicolons)
      // src/store/usePlayerStore.ts

      // 2️⃣ Global Cloud Restore Handler Pass (No Trailing Semicolons)
      restoreUserCloudSession: async (payload) => {
        // Enforce in-memory state overwrites across all slice configurations instantly
        set({
          ...payload.storeState,
        });

        // Safe async non-blocking SQLite data injection loop
        await DatabaseService.executeWriteTransaction(async (db) => {
          try {
            console.log(
              "📡 [Store Cloud Restore] Syncing local relational database tables...",
            );

            // 🚀 THE FIX: Safeguard table executions so missing schemas don't break the success chain
            // Ensure the table structure exists before performing transactional operations
            await db.execAsync(`
        CREATE TABLE IF NOT EXISTS player_match_stats (
          player_id TEXT PRIMARY KEY,
          minutes_played INTEGER
        )
      `);

            await db.execAsync("DELETE FROM player_match_stats");

            for (const row of payload.sqliteRows) {
              await db.runAsync(
                "INSERT INTO player_match_stats (player_id, minutes_played) VALUES (?, ?)",
                [row.player_id, row.minutes_played],
              );
            }
          } catch (sqliteError: any) {
            console.warn(
              "⚠️ [Store Cloud Restore] SQLite Relational update bypassed:",
              sqliteError.message || sqliteError,
            );
          }
        });

        // 🚀 Lock down drive persistent cache synchronization safely (Now reliably reached!)
        await usePlayerStore.persist.rehydrate();
      },

      // 3️⃣ Native Interactive Purge Options Action Trigger (Promise-Wrapped)
      triggerSecureLogout: async (onNavigationRedirect: () => void) => {
        return new Promise<void>((resolve) => {
          Alert.alert(
            "Sign Out Account",
            "Are you sure you want to log out of your NextSub account? Your local settings will remain safe, but cloud synchronization will pause.",
            [
              {
                text: "Cancel",
                style: "cancel",
                onPress: () => {
                  resolve(); // Close the dialog box, do nothing
                },
              },
              {
                text: "Keep Local Data",
                style: "default",
                onPress: async () => {
                  // Execute your auth context disconnect and file-based router routing step here
                  await onNavigationRedirect();
                  resolve();
                },
              },
              {
                text: "Wipe Everything",
                style: "destructive",
                onPress: async () => {
                  // 1️⃣ Purge AsyncStorage and Zustand Cache layers safely
                  await AsyncStorage.clear();
                  usePlayerStore.persist.clearStorage();

                  // 2️⃣ Clean SQLite structures sequentially using your write lock context wrapper
                  await DatabaseService.executeWriteTransaction(async (db) => {
                    try {
                      console.log(
                        "🧼 [Store Secure Logout] Purging relational player tables...",
                      );
                      await db.execAsync("DELETE FROM player_match_stats");
                    } catch (sqliteError: any) {
                      console.warn(
                        "⚠️ [Store Secure Logout] SQLite Table purge bypassed:",
                        sqliteError.message || sqliteError,
                      );
                    }
                  });

                  // 3️⃣ Completely reset application runtime memory boundaries including monetization details
                  set({
                    teams: [],
                    currentTeamId: null,
                    players: [],
                    tokens: 0,
                    isSubscribed: false,
                    expirationTimestamp: null, // 🌟 Explicit Reset: Prevent expired state leaks
                    isCheckingSubscription: false, // 🌟 Explicit Reset: Reset transient processing parameters
                    scheduledTriggers: [],
                    permissionPrePromptDismissed: false,
                    hasDeclinedPermissionsOnce: false,
                    matchConfig: {
                      matchDuration: 40,
                      totalFieldPositions: 7,
                      includeGoalie: false,
                      subGroupSizeOverride: null,
                      remindersEnabled: false,
                      halftimeDuration: 300,
                    },
                    liveMatch: {
                      activeMatchId: null,
                      isActive: false,
                      elapsedSeconds: 0,
                      currentPeriod: 1,
                      intermissionActive: false,
                      intermissionElapsedSeconds: 0,
                      homeScore: 0,
                      awayScore: 0,
                      lastTimestamp: null,
                    },
                  });

                  // 4️⃣ Safely execute firebase signout and redirection
                  console.log(
                    "📡 [Store Secure Logout] Memory cleared. Invoking UI auth handoff pass...",
                  );
                  await onNavigationRedirect();
                  resolve();
                },
              },
            ],
            { cancelable: false }, // Prevent accidental dismissals by clicking outside the box
          );
        });
      },
    }),
    {
      name: "tactical-roster-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        teams: state.teams,
        currentTeamId: state.currentTeamId,
        players: state.players,
        matchConfig: state.matchConfig,
        tokens: state.tokens,
        isSubscribed: state.isSubscribed,
        expirationTimestamp: state.expirationTimestamp, // 🌟 Explicit Sync: Keep timestamp across application restarts
        liveMatch: state.liveMatch,
        hasDeclinedPermissionsOnce: state.hasDeclinedPermissionsOnce,
        permissionPrePromptDismissed: state.permissionPrePromptDismissed,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.liveMatch) {
          state.liveMatch.isActive = false;
        }
      },
    },
  ),
);
