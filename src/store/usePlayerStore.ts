// src/store/usePlayerStore.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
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
      ...createMonetisationSlice(set, get, store),
      ...createRosterSlice(set, get, store),
      ...createMatchConfigSlice(set, get, store),
      ...createLiveMatchSlice(set, get, store),
      ...createNotificationSlice(set, get, store),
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
        liveMatch: state.liveMatch,
        // 🚀 FIX: Whitelist the explicit user denial choice so consecutive games catch it permanently!
        hasDeclinedPermissionsOnce: state.hasDeclinedPermissionsOnce,
        permissionPrePromptDismissed: state.permissionPrePromptDismissed,
      }),
      // Force the game clock to pause safely upon a cold restart
      onRehydrateStorage: () => (state) => {
        if (state && state.liveMatch) {
          state.liveMatch.isActive = false;
        }
      },
    },
  ),
);
