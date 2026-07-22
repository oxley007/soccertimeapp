import * as SQLite from "expo-sqlite";
import { StateCreator } from "zustand";
import { syncMatchToFirebase } from "../../services/firebaseServices";
import {
  HistoricalPlayerMatchStats,
  LiveMatchState,
  Player,
  PlayerMatchStatus,
  PlayerStoreState,
  PositionPlaytimeRecord,
  SubstitutionRecommendation,
} from "../../types/player";
import { updatePlayerMinutesForInterval } from "../utils/clockHelpers";
import { getSubstitutionRecommendations } from "../utils/substitutionHelpers";

const db = SQLite.openDatabaseSync("team_stats.db");

export interface LiveMatchSlice {
  liveMatch: LiveMatchState;
  pauseLiveMatchClock: () => void;
  tickLiveMatchClock: (secondsDelta: number) => { requestVibration: boolean };
  assignManualStatus: (
    playerId: string,
    status: PlayerMatchStatus,
    position?: any,
  ) => void;
  calculateSubstitutionRecommendations: () => SubstitutionRecommendation[];
  executeSingleSubstitution: (
    playerOffId: string,
    playerOnId: string,
  ) => boolean;
  requestPaidSubstitutionRecommendation: () => {
    success: boolean;
    data: SubstitutionRecommendation[] | null;
  };
  startLiveMatchClock: () => void;
  completeMatchAndHandover: (userId: string, matchId: string) => Promise<void>;
  resetStore: () => void;
}

export const createLiveMatchSlice: StateCreator<
  PlayerStoreState,
  [],
  [],
  LiveMatchSlice
> = (set, get) => ({
  liveMatch: {
    activeMatchId: null,
    isActive: false,
    elapsedSeconds: 0,
    currentPeriod: 1,
    intermissionActive: false,
    intermissionElapsedSeconds: 0,
  },

  pauseLiveMatchClock: () => {
    set((state: any) => ({
      liveMatch: { ...state.liveMatch, isActive: false },
    }));
  },

  // Inside src/store/slices/createLiveMatchSlice.ts

  tickLiveMatchClock: (secondsDelta) => {
    let requestVibration = false;
    const { matchConfig, liveMatch, currentTeamId } = get();
    const halfTimeSeconds = (matchConfig.matchDuration / 2) * 60;

    if (liveMatch.intermissionActive) {
      const prevIntermission = liveMatch.intermissionElapsedSeconds;
      const nextIntermission = prevIntermission + secondsDelta;

      const prevCheckpoints = Math.floor(prevIntermission / 300);
      const nextCheckpoints = Math.floor(nextIntermission / 300);
      if (nextCheckpoints > prevCheckpoints && nextIntermission % 300 === 0) {
        requestVibration = true;
      }

      set((state: any) => ({
        liveMatch: {
          ...state.liveMatch,
          intermissionElapsedSeconds: nextIntermission,
        },
      }));
      return { requestVibration };
    }
    const nextElapsedSeconds = liveMatch.elapsedSeconds + secondsDelta;

    if (
      liveMatch.currentPeriod === 1 &&
      nextElapsedSeconds >= halfTimeSeconds
    ) {
      set((state: any) => ({
        liveMatch: {
          ...state.liveMatch,
          isActive: false,
          elapsedSeconds: halfTimeSeconds,
          currentPeriod: 2,
          intermissionActive: true,
          intermissionElapsedSeconds: 0,
        },
      }));
      return { requestVibration: false };
    }

    // Pure helper updates player minutes when a full minute ticks past
    if (nextElapsedSeconds > 0 && nextElapsedSeconds % 60 === 0) {
      set((state: any) => ({
        players: updatePlayerMinutesForInterval(state.players, currentTeamId),
      }));
    }

    set((state: any) => ({
      liveMatch: { ...state.liveMatch, elapsedSeconds: nextElapsedSeconds },
    }));

    return { requestVibration };
  },

  calculateSubstitutionRecommendations: () => {
    const { players, currentTeamId, matchConfig } = get();
    const suggestedSize = get().suggestedSubGroupSize();

    // Delegate tracking work to the pure utility function
    return getSubstitutionRecommendations({
      players,
      currentTeamId,
      matchConfig,
      suggestedSubGroupSize: suggestedSize,
    });
  },

  assignManualStatus: (playerId, status, position) => {
    set((state: any) => ({
      players: state.players.map((p: Player) => {
        if (p.id !== playerId) return p;

        let records = [...p.currentMatchPositionRecords];
        if (status === "onField" && position) {
          const matchIdx = records.findIndex(
            (r: PositionPlaytimeRecord) => r.position === position,
          );
          if (matchIdx !== -1) {
            records[matchIdx] = { ...records[matchIdx] };
          } else {
            records.push({ position, minutesPlayed: 0 });
          }
        }

        return {
          ...p,
          currentStatus: status,
          currentMatchPositionRecords: records,
        };
      }),
    }));
  },

  executeSingleSubstitution: (playerOffId: string, playerOnId: string) => {
    set((state: any) => {
      const outgoingPlayer = state.players.find(
        (p: Player) => p.id === playerOffId,
      );
      const targetedCoordinates = outgoingPlayer
        ? outgoingPlayer.pitchCoordinates
        : null;

      return {
        players: state.players.map((p: Player) => {
          if (p.id === playerOffId) {
            return { ...p, currentStatus: "sub", pitchCoordinates: null };
          }
          if (p.id === playerOnId) {
            let records = [...p.currentMatchPositionRecords];
            if (targetedCoordinates !== null) {
              const matchIdx = records.findIndex(
                (r: PositionPlaytimeRecord) =>
                  r.position === targetedCoordinates.row,
              );
              if (matchIdx === -1) {
                records.push({
                  position: targetedCoordinates.row,
                  minutesPlayed: 0,
                });
              }
            }
            return {
              ...p,
              currentStatus: "onField",
              pitchCoordinates: targetedCoordinates,
              currentMatchPositionRecords: records,
            };
          }
          return p;
        }),
      };
    });
    return true;
  },

  requestPaidSubstitutionRecommendation: () => {
    const didDeduct = get().deductToken();
    if (!didDeduct) {
      return { success: false, data: null };
    }
    const recommendation = get().calculateSubstitutionRecommendations();
    return { success: true, data: recommendation };
  },

  startLiveMatchClock: () => {
    set((state: any) => {
      const currentId = state.liveMatch.activeMatchId;
      const assignedId =
        currentId ||
        `match-uid-${Math.random().toString(36).substring(2, 9)}-${Date.now()}`;

      return {
        liveMatch: {
          ...state.liveMatch,
          activeMatchId: assignedId,
          isActive: true,
          intermissionActive: false,
        },
      };
    });
  },

  resetStore: () =>
    set({
      players: [],
      teams: [],
      currentTeamId: null,
      tokens: 10,
      isSubscribed: false,
      matchConfig: {
        matchDuration: 40,
        totalFieldPositions: 7,
        includeGoalie: false,
        subGroupSizeOverride: null,
      },
      liveMatch: {
        activeMatchId: null,
        isActive: false,
        elapsedSeconds: 0,
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },
    }),

  completeMatchAndHandover: async (userId, matchId) => {
    const currentPlayers = get().players;
    const currentTeamId = get().currentTeamId;

    // 1️⃣ STEP ONE: Map and create the exact snapshot payload to upload to Firebase
    const firebaseUploadPayload: Player[] = currentPlayers.map(
      (player: Player) => {
        if (player.teamId !== currentTeamId) return player;

        // Create the temporary single match record
        const newMatchRecord: HistoricalPlayerMatchStats = {
          matchId: matchId,
          totalTimeOnField: player.currentMatchOnFieldMinutes,
          totalTimeAsSub: player.currentMatchAsSubMinutes,
          positionBreakdown: [...player.currentMatchPositionRecords],
        };

        // Attach it to historicalStats for the Firebase snapshot ONLY
        return {
          ...player,
          historicalStats: [newMatchRecord], // Send only this match's snapshot to this match doc
        };
      },
    );

    // 2️⃣ STEP TWO: Upload the accurate snapshot data to Firebase right away
    if (userId && userId.trim().length > 0) {
      try {
        await syncMatchToFirebase(userId, matchId, firebaseUploadPayload);
      } catch (error) {
        console.error("Firebase cloud sync failed:", error);
      }
    }

    // 3️⃣ STEP THREE: Save to local SQLite hardware and clean out Zustand memory
    const updatedStorePlayers: Player[] = currentPlayers.map(
      (player: Player) => {
        if (player.teamId !== currentTeamId) return player;

        const totalTimeOnField = player.currentMatchOnFieldMinutes;
        const totalTimeAsSub = player.currentMatchAsSubMinutes;
        const positionBreakdownStr = JSON.stringify(
          player.currentMatchPositionRecords,
        );

        // Save stats locally on the phone hardware instantly
        try {
          db.runSync(
            `INSERT INTO player_match_history 
            (matchId, playerId, totalTimeOnField, totalTimeAsSub, positionBreakdown) 
            VALUES (?, ?, ?, ?, ?);`,
            [
              matchId,
              player.id,
              totalTimeOnField,
              totalTimeAsSub,
              positionBreakdownStr,
            ],
          );
        } catch (e) {
          console.error("Failed writing player stats to SQLite:", e);
        }

        // Reset metrics to clean operational states for the active store
        return {
          ...player,
          currentStatus: "sub" as PlayerMatchStatus,
          currentMatchOnFieldMinutes: 0,
          currentMatchAsSubMinutes: 0,
          currentMatchPositionRecords: [] as PositionPlaytimeRecord[],
          pitchCoordinates: null,
          historicalStats: [] as HistoricalPlayerMatchStats[], // Keep Zustand store memory footprint empty
        };
      },
    );

    // 4️⃣ STEP FOUR: Safely update the store state
    set((state) => ({
      ...state,
      players: updatedStorePlayers,
      liveMatch: {
        activeMatchId: null,
        isActive: false,
        elapsedSeconds: 0,
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },
    }));
  },

  resetPlaygroundWithoutSaving: () => {
    const currentPlayers = get().players;
    const currentTeamId = get().currentTeamId;

    // 1️⃣ Reset player metrics directly in memory
    const resetStorePlayers: Player[] = currentPlayers.map((player: Player) => {
      if (player.teamId !== currentTeamId) return player;

      return {
        ...player,
        currentStatus: "sub" as PlayerMatchStatus,
        currentMatchOnFieldMinutes: 0,
        currentMatchAsSubMinutes: 0,
        currentMatchPositionRecords: [] as PositionPlaytimeRecord[],
        pitchCoordinates: null,
        historicalStats: [] as HistoricalPlayerMatchStats[],
      };
    });

    // 2️⃣ Wipe out match state instantly
    set((state) => ({
      ...state,
      players: resetStorePlayers,
      liveMatch: {
        activeMatchId: null,
        isActive: false,
        elapsedSeconds: 0,
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },
    }));
  },
});
