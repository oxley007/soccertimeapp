// src/store/usePlayerStore.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { PlayerStoreState } from "../types/player";

// Slice Imports
import { createLiveMatchSlice } from "./slices/createLiveMatchSlice";
import { createMatchConfigSlice } from "./slices/createMatchConfigSlice";
import { createMonetisationSlice } from "./slices/createMonetisationSlice";
import { createRosterSlice } from "./slices/createRosterSlice";

export const usePlayerStore = create<PlayerStoreState>()(
  persist(
    (set, get, store) => ({
      // --- Composed Modular Slices ---
      ...createMonetisationSlice(set, get, store),
      ...createRosterSlice(set, get, store),
      ...createMatchConfigSlice(set, get, store),
      ...createLiveMatchSlice(set, get, store),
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
      }),
    },
  ),
);
