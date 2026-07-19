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

    const updatedPlayers = currentPlayers.map((player: Player) => {
      if (player.teamId !== currentTeamId) return player;

      const isAlreadyArchived = player.historicalStats.some(
        (record: HistoricalPlayerMatchStats) => record.matchId === matchId,
      );
      if (isAlreadyArchived) {
        return player;
      }

      const newMatchRecord: HistoricalPlayerMatchStats = {
        matchId: matchId,
        totalTimeOnField: player.currentMatchOnFieldMinutes,
        totalTimeAsSub: player.currentMatchAsSubMinutes,
        positionBreakdown: [...player.currentMatchPositionRecords],
      };

      return {
        ...player,
        currentStatus: "sub" as PlayerMatchStatus,
        currentMatchOnFieldMinutes: 0,
        currentMatchAsSubMinutes: 0,
        currentMatchPositionRecords: [],
        pitchCoordinates: null,
        historicalStats: [...player.historicalStats, newMatchRecord],
      };
    });

    set(() => ({
      players: updatedPlayers,
      liveMatch: {
        activeMatchId: null,
        isActive: false,
        elapsedSeconds: 0,
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },
    }));

    if (userId && userId.trim().length > 0) {
      try {
        await syncMatchToFirebase(userId, matchId, updatedPlayers);
      } catch (error) {
        console.error(
          "Firebase cloud sync failed, fallback to local storage layer:",
          error,
        );
      }
    }
  },
});
