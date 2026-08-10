// src/store/slices/createLiveMatchSlice.ts
import * as Notifications from "expo-notifications";
import { StateCreator } from "zustand";
import { DatabaseService } from "../../services/databaseService";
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
  resetPlaygroundWithoutSaving: () => void;
  // 🌟 Clean Abstract Signature (Zero code blocks inside the interface)
  editLiveMatchTime: (targetSeconds: number) => {
    success: boolean;
    errorReason?: "OVER_HALF_TIME" | "OVER_FULL_TIME";
    maxAllowedSeconds?: number;
  };
}

let matchCompletionLockInProgress = false;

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
      const nowEpoch = Date.now();
      const currentElapsedMs = state.liveMatch.elapsedSeconds * 1000;
      return {
        liveMatch: {
          ...state.liveMatch,
          activeMatchId: assignedId,
          isActive: true,
          intermissionActive: false,
          lastTimestamp: nowEpoch - currentElapsedMs,
        },
      };
    });
    get().syncNotificationPipeline();
  },

  pauseLiveMatchClock: () => {
    set((state: any) => ({
      liveMatch: { ...state.liveMatch, isActive: false, lastTimestamp: null },
    }));
    get().syncNotificationPipeline();
  },

  tickLiveMatchClock: (secondsDelta) => {
    let requestVibration = false;
    const { matchConfig, currentTeamId } = get();
    const halfTimeSeconds = (matchConfig.matchDuration / 2) * 60;
    const totalTargetSeconds = matchConfig.matchDuration * 60;
    const nowEpoch = Date.now();
    const liveMatchSnapshot = get().liveMatch;

    // Intercept Intermission Active Clock State Processing
    if (liveMatchSnapshot.intermissionActive) {
      const nextIntermission =
        (liveMatchSnapshot.intermissionElapsedSeconds ?? 0) + secondsDelta;

      // Compute our target notification breach line cleanly: Halftime length + 120 seconds buffer
      const breachThreshold = (matchConfig?.halftimeDuration ?? 300) + 120;
      let shouldTriggerAlert = false;

      if (
        nextIntermission >= breachThreshold &&
        !liveMatchSnapshot.halftimeAlertTriggered
      ) {
        shouldTriggerAlert = true;
      }

      const prevCheckpoints = Math.floor(
        liveMatchSnapshot.intermissionElapsedSeconds / 300,
      );
      const nextCheckpoints = Math.floor(nextIntermission / 300);
      if (nextCheckpoints > prevCheckpoints && nextIntermission % 300 === 0) {
        requestVibration = true;
      }

      // Execute absolute atomic state mutations safely using shallow expansion copy updates
      set((state: any) => ({
        liveMatch: {
          ...state.liveMatch,
          intermissionElapsedSeconds: nextIntermission,
          lastTimestamp: nowEpoch,
          halftimeAlertTriggered:
            state.liveMatch.halftimeAlertTriggered || shouldTriggerAlert,
        },
      }));

      // Trigger local push notification reminder immediately if the threshold is breached
      if (shouldTriggerAlert && matchConfig.remindersEnabled) {
        (async () => {
          try {
            const perm = await Notifications.getPermissionsAsync();
            if (perm.status === "granted") {
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: "Halftime Over!",
                  body: "The halftime break has been over for 2 minutes. Open NextSub to kick off the second half.",
                  sound: true,
                },
                trigger: null, // Null value instructs engine to push notification instantly
              });
            }
          } catch (e) {
            // Safeguard the background ticking thread against unhandled native notification exceptions
          }
        })();
      }

      return { requestVibration };
    }

    // Ensure halftimeAlertTriggered is systematically cleared when a period shifts out of intermission state
    let nextElapsedSeconds = liveMatchSnapshot.elapsedSeconds + secondsDelta;
    const anchorTimestamp =
      liveMatchSnapshot.lastTimestamp ||
      nowEpoch - liveMatchSnapshot.elapsedSeconds * 1000;

    if (process.env.NODE_ENV !== "test") {
      const totalRealWorldMsPassed = nowEpoch - anchorTimestamp;
      nextElapsedSeconds = Math.floor(totalRealWorldMsPassed / 1000);
    }

    if (nextElapsedSeconds >= totalTargetSeconds) {
      nextElapsedSeconds = totalTargetSeconds;
    }

    const prevMinutes = Math.floor(liveMatchSnapshot.elapsedSeconds / 60);
    const nextMinutes = Math.floor(nextElapsedSeconds / 60);
    const minutesEarned = nextMinutes - prevMinutes;

    if (minutesEarned > 0) {
      set((state: any) => ({
        players: updatePlayerMinutesForInterval(
          state.players,
          currentTeamId,
          minutesEarned,
        ),
      }));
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
          halftimeAlertTriggered: false, // Ensure this property is fully initialized to false when transitioning
          lastTimestamp: null,
        },
      }));
      get().syncNotificationPipeline();
      return { requestVibration: true };
    }

    set((state: any) => ({
      liveMatch: {
        ...state.liveMatch,
        elapsedSeconds: nextElapsedSeconds,
        lastTimestamp:
          process.env.NODE_ENV === "test" ? nowEpoch : anchorTimestamp,
      },
    }));

    return { requestVibration };
  },

  calculateSubstitutionRecommendations: () => {
    const { players, currentTeamId, matchConfig } = get();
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

  // 🌟 WORKING IMPLEMENTATION PASS
  editLiveMatchTime: (targetSeconds) => {
    const { matchConfig, currentTeamId } = get();
    const liveMatchSnapshot = get().liveMatch;
    const halfTimeSeconds = (matchConfig.matchDuration / 2) * 60;
    const totalTargetSeconds = matchConfig.matchDuration * 60;

    if (
      liveMatchSnapshot.currentPeriod === 1 &&
      targetSeconds > halfTimeSeconds
    ) {
      return {
        success: false,
        errorReason: "OVER_HALF_TIME",
        maxAllowedSeconds: halfTimeSeconds,
      };
    }

    if (
      liveMatchSnapshot.currentPeriod === 2 &&
      targetSeconds > totalTargetSeconds
    ) {
      return {
        success: false,
        errorReason: "OVER_FULL_TIME",
        maxAllowedSeconds: totalTargetSeconds,
      };
    }

    // 🧠 DELTA CALCULATIONS FOR ROSTER SYNCHRONIZATION
    // Convert current state and target times into clean minutes to isolate the difference
    const prevMinutes = Math.floor(liveMatchSnapshot.elapsedSeconds / 60);
    const nextMinutes = Math.floor(targetSeconds / 60);
    const minutesDelta = nextMinutes - prevMinutes;

    let updatedTimestamp = liveMatchSnapshot.lastTimestamp;
    if (liveMatchSnapshot.isActive && updatedTimestamp !== null) {
      updatedTimestamp = Date.now() - targetSeconds * 1000;
    }

    // Atomically commit the updated time bounds alongside the mutated player array
    set((state: any) => {
      let updatedPlayers = state.players;

      // 📈 Case A: Fast-forward (e.g. going from 1 min to 3 mins)
      // Distribute the positive minute difference to the active on-field configuration
      if (minutesDelta > 0) {
        updatedPlayers = updatePlayerMinutesForInterval(
          state.players,
          currentTeamId,
          minutesDelta,
        );
      }
      // 📉 Case B: Rewind (e.g. adjusting down from 5 mins back to 3 mins)
      // Safely trim back accumulated values while guarding against negative calculations
      else if (minutesDelta < 0) {
        const absoluteReduction = Math.abs(minutesDelta);
        updatedPlayers = state.players.map((p: any) => {
          if (p.teamId !== currentTeamId || !p.isAttending) return p;

          if (p.currentStatus === "onField") {
            const nextOnFieldMins = Math.max(
              0,
              p.currentMatchOnFieldMinutes - absoluteReduction,
            );

            // Adjust individual position tracking metrics sequentially
            const nextPositionRecords = p.currentMatchPositionRecords
              .map((rec: any) => {
                if (
                  p.pitchCoordinates &&
                  rec.position === p.pitchCoordinates.row
                ) {
                  return {
                    ...rec,
                    minutesPlayed: Math.max(
                      0,
                      rec.minutesPlayed - absoluteReduction,
                    ),
                  };
                }
                return rec;
              })
              .filter((rec: any) => rec.minutesPlayed > 0); // Purge empty arrays cleanly

            return {
              ...p,
              currentMatchOnFieldMinutes: nextOnFieldMins,
              currentMatchPositionRecords: nextPositionRecords,
            };
          } else {
            // Adjust cached bench metrics safely for backup players
            return {
              ...p,
              currentMatchAsSubMinutes: Math.max(
                0,
                p.currentMatchAsSubMinutes - absoluteReduction,
              ),
            };
          }
        });
      }

      return {
        players: updatedPlayers,
        liveMatch: {
          ...state.liveMatch,
          elapsedSeconds: targetSeconds,
          lastTimestamp: updatedTimestamp,
        },
      };
    });

    get().syncNotificationPipeline();
    return { success: true };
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
            return {
              ...p,
              currentStatus: "sub" as PlayerMatchStatus,
              pitchCoordinates: null,
            };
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
              currentStatus: "onField" as PlayerMatchStatus,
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
      console.warn(
        "[LiveMatchSlice] Paid recommendation blocked: Insufficient wallet balance.",
      );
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
        remindersEnabled: true,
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
    }),

  completeMatchAndHandover: async (userId, matchId) => {
    if (matchCompletionLockInProgress) {
      console.warn(
        "[LiveMatchSlice] Intercepted duplicate multi-tap submission request. Aborting execution thread.",
      );
      return;
    }
    const currentPlayers = get().players;
    const currentTeamId = get().currentTeamId;
    const finalHomeScore = get().liveMatch.homeScore ?? 0;
    const finalAwayScore = get().liveMatch.awayScore ?? 0;

    try {
      matchCompletionLockInProgress = true;
      await DatabaseService.executeWriteTransaction(async (db) => {
        const participatingPlayers = currentPlayers.filter(
          (p: Player) => p.teamId === currentTeamId && p.isAttending === true,
        );
        for (const player of participatingPlayers) {
          const totalTimeOnField = player.currentMatchOnFieldMinutes;
          const totalTimeAsSub = player.currentMatchAsSubMinutes;
          const positionBreakdownStr = JSON.stringify(
            player.currentMatchPositionRecords,
          );
          try {
            const paramMatchId = String(
              matchId || `match-unknown-${Date.now()}`,
            ).trim();
            const paramPlayerId = String(player.id || "unknown_player").trim();
            const paramOnField = Number.isInteger(totalTimeOnField)
              ? totalTimeOnField
              : 0;
            const paramAsSub = Number.isInteger(totalTimeAsSub)
              ? totalTimeAsSub
              : 0;
            const paramBreakdown = String(positionBreakdownStr || "[]").trim();
            const paramHomeScore = Number.isInteger(finalHomeScore)
              ? finalHomeScore
              : 0;
            const paramAwayScore = Number.isInteger(finalAwayScore)
              ? finalAwayScore
              : 0;

            await db.runAsync(
              `INSERT INTO player_match_history (matchId, playerId, totalTimeOnField, totalTimeAsSub, positionBreakdown, homeScore, awayScore) VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                paramMatchId,
                paramPlayerId,
                paramOnField,
                paramAsSub,
                paramBreakdown,
                paramHomeScore,
                paramAwayScore,
              ],
            );
          } catch (e) {
            console.error(
              `❌ Failed writing stats to SQLite for player ${player.name}:`,
              e,
            );
          }
        }
      });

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
          return { ...player, historicalStats: [newMatchRecord] };
        });

      if (
        userId &&
        userId !== "guest_coach" &&
        userId.trim().length > 0 &&
        firebaseUploadPayload.length > 0
      ) {
        try {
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

      const updatedStorePlayers = currentPlayers.map((player: Player) => {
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
    } finally {
      matchCompletionLockInProgress = false;
    }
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
