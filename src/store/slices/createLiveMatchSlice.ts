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
  updateMatchScore: (homeDelta: number, awayDelta: number) => void;
  // 👉 ADD THIS LINE TO CLEAR THE COMPILATION ERROR
  resetPlaygroundWithoutSaving: () => void;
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
    homeScore: 0,
    awayScore: 0,
    lastTimestamp: null,
  },

  updateMatchScore: (homeDelta, awayDelta) => {
    set((state: any) => ({
      liveMatch: {
        ...state.liveMatch,
        homeScore: Math.max(0, state.liveMatch.homeScore + homeDelta),
        awayScore: Math.max(0, state.liveMatch.awayScore + awayDelta),
      },
    }));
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
          lastTimestamp: Date.now(),
        },
      };
    });
  },

  pauseLiveMatchClock: () => {
    set((state: any) => ({
      liveMatch: {
        ...state.liveMatch,
        isActive: false,
        lastTimestamp: null,
      },
    }));
  },

  tickLiveMatchClock: (secondsDelta) => {
    let requestVibration = false;
    const { matchConfig, currentTeamId } = get();
    const halfTimeSeconds = (matchConfig.matchDuration / 2) * 60;
    const totalTargetSeconds = matchConfig.matchDuration * 60;
    const nowEpoch = Date.now();

    // Pull standard snapshot value to safely evaluate current state paths
    const liveMatchSnapshot = get().liveMatch;

    if (liveMatchSnapshot.intermissionActive) {
      const prevIntermission = liveMatchSnapshot.intermissionElapsedSeconds;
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
          lastTimestamp: state.liveMatch.isActive ? nowEpoch : null,
        },
      }));
      return { requestVibration };
    }

    const currentElapsed = liveMatchSnapshot.elapsedSeconds;
    let nextElapsedSeconds = currentElapsed + secondsDelta;

    if (nextElapsedSeconds >= totalTargetSeconds) {
      nextElapsedSeconds = totalTargetSeconds;
    }

    let tempElapsed = currentElapsed;
    for (let step = 1; step <= secondsDelta; step++) {
      tempElapsed += 1;
      if (tempElapsed > totalTargetSeconds) break;

      if (tempElapsed > 0 && tempElapsed % 60 === 0) {
        set((state: any) => ({
          players: updatePlayerMinutesForInterval(state.players, currentTeamId),
        }));
      }
    }

    if (
      liveMatchSnapshot.currentPeriod === 1 &&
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
          lastTimestamp: null,
        },
      }));
      return { requestVibration: false };
    }

    set((state: any) => ({
      liveMatch: {
        ...state.liveMatch,
        elapsedSeconds: nextElapsedSeconds,
        lastTimestamp: state.liveMatch.isActive ? nowEpoch : null,
      },
    }));

    return { requestVibration };
  },

  calculateSubstitutionRecommendations: () => {
    const { players, currentTeamId, matchConfig } = get();
    // Assuming suggestedSubGroupSize exists on store context
    const suggestedSize = (get() as any).suggestedSubGroupSize();
    const {
      getSubstitutionRecommendations,
    } = require("../utils/substitutionHelpers");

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
    const didDeduct = (get() as any).deductToken();
    if (!didDeduct) {
      return { success: false, data: null };
    }
    const recommendation = get().calculateSubstitutionRecommendations();
    return { success: true, data: recommendation };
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
        homeScore: 0,
        awayScore: 0,
        lastTimestamp: null,
      },
    }),

  completeMatchAndHandover: async (userId, matchId) => {
    const currentPlayers = get().players;
    const currentTeamId = get().currentTeamId;

    // 👉 Capture the active game score values from your store before they are wiped
    const finalHomeScore = get().liveMatch.homeScore ?? 0;
    const finalAwayScore = get().liveMatch.awayScore ?? 0;

    const firebaseUploadPayload: Player[] = currentPlayers
      .filter(
        (p: Player) => p.teamId === currentTeamId && p.isAttending === true,
      )
      .map((player: Player) => {
        const newMatchRecord: HistoricalPlayerMatchStats = {
          matchId: matchId,
          totalTimeOnField: player.currentMatchOnFieldMinutes,
          totalTimeAsSub: player.currentMatchAsSubMinutes,
          positionBreakdown: [...player.currentMatchPositionRecords],
        };

        return {
          ...player,
          historicalStats: [newMatchRecord],
        };
      });

    if (
      userId &&
      userId.trim().length > 0 &&
      firebaseUploadPayload.length > 0
    ) {
      try {
        // 👉 Pass the final scores directly into our upgraded Firebase service function
        await syncMatchToFirebase(
          userId,
          matchId,
          firebaseUploadPayload,
          finalHomeScore,
          finalAwayScore,
        );
      } catch (error) {
        console.error("Firebase cloud sync failed:", error);
      }
    }

    // 👉 SCHEMA MIGRATION: Non-destructively add score fields to the local database table schema if missing
    try {
      db.runSync(
        `ALTER TABLE player_match_history ADD COLUMN homeScore INTEGER DEFAULT 0;`,
      );
    } catch (_) {
      // Table column already exists or migration step skipped safely
    }
    try {
      db.runSync(
        `ALTER TABLE player_match_history ADD COLUMN awayScore INTEGER DEFAULT 0;`,
      );
    } catch (_) {
      // Table column already exists or migration step skipped safely
    }

    const updatedStorePlayers: Player[] = currentPlayers.map(
      (player: Player) => {
        if (player.teamId !== currentTeamId) return player;

        if (player.isAttending === true) {
          const totalTimeOnField = player.currentMatchOnFieldMinutes;
          const totalTimeAsSub = player.currentMatchAsSubMinutes;
          const positionBreakdownStr = JSON.stringify(
            player.currentMatchPositionRecords,
          );

          try {
            // 👉 UPDATED SQL QUERY: Store the historical homeScore and awayScore parameters alongside player metrics
            db.runSync(
              `INSERT INTO player_match_history 
                (matchId, playerId, totalTimeOnField, totalTimeAsSub, positionBreakdown, homeScore, awayScore) 
                VALUES (?, ?, ?, ?, ?, ?, ?);`,
              [
                matchId,
                player.id,
                totalTimeOnField,
                totalTimeAsSub,
                positionBreakdownStr,
                finalHomeScore,
                finalAwayScore,
              ],
            );
          } catch (e) {
            console.error("Failed writing player stats to SQLite:", e);
          }
        }

        return {
          ...player,
          currentStatus: "sub" as PlayerMatchStatus,
          currentMatchOnFieldMinutes: 0,
          currentMatchAsSubMinutes: 0,
          currentMatchPositionRecords: [] as PositionPlaytimeRecord[],
          pitchCoordinates: null,
          historicalStats: [] as HistoricalPlayerMatchStats[],
        };
      },
    );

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
        homeScore: 0,
        awayScore: 0,
        lastTimestamp: null,
      },
    }));
  },

  resetPlaygroundWithoutSaving: () => {
    const currentPlayers = get().players;
    const currentTeamId = get().currentTeamId;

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
        homeScore: 0,
        awayScore: 0,
        lastTimestamp: null,
      },
    }));
  },
});
