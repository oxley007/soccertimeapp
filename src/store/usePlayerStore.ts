import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { syncMatchToFirebase } from "../services/firebaseServices";
import {
  HistoricalPlayerMatchStats,
  Player,
  PlayerMatchStatus,
  PlayerStoreState,
  Team,
} from "../types/player";

export const usePlayerStore = create<PlayerStoreState>()(
  persist(
    (set, get) => ({
      // --- ✅ NEW: Monetisation Ledger States ---
      tokens: 10,
      isSubscribed: false,

      // --- Team Management State & Actions ---
      teams: [],
      currentTeamId: null,

      addTeam: (name) => {
        const newTeam: Team = {
          id: Math.random().toString(36).substring(2, 9),
          name,
          createdAt: Date.now(),
        };
        set((state) => {
          const updatedTeams = [...state.teams, newTeam];
          return {
            teams: updatedTeams,
            currentTeamId: state.currentTeamId || newTeam.id,
          };
        });
      },

      updateTeam: (teamId, name) => {
        set((state) => ({
          teams: state.teams.map((t) => (t.id === teamId ? { ...t, name } : t)),
        }));
      },

      deleteTeam: (teamId) => {
        set((state) => {
          const remainingTeams = state.teams.filter((t) => t.id !== teamId);
          const remainingPlayers = state.players.filter(
            (p) => p.teamId !== teamId,
          );

          let nextActiveId = state.currentTeamId;
          if (state.currentTeamId === teamId) {
            nextActiveId =
              remainingTeams.length > 0 ? remainingTeams[0].id : null;
          }

          return {
            teams: remainingTeams,
            players: remainingPlayers,
            currentTeamId: nextActiveId,
          };
        });
      },

      setCurrentTeam: (teamId) => {
        set({ currentTeamId: teamId });
      },

      // --- Roster Configuration ---
      players: [],

      addPlayer: (payload) => {
        const newPlayer: Player = {
          ...payload,
          id: Math.random().toString(36).substring(2, 9),
          createdAt: Date.now(),
          isAttending: true,
          currentStatus: "sub",
          currentMatchOnFieldMinutes: 0,
          currentMatchAsSubMinutes: 0,
          currentMatchPositionRecords: [],
          historicalStats: [],
          pitchCoordinates: null,
        };
        set((state) => ({ players: [...state.players, newPlayer] }));
      },

      assignPlayerToCoordinate: (playerId, coords) => {
        set((state) => {
          return {
            players: state.players.map((p) => {
              if (p.teamId !== state.currentTeamId) return p;

              if (
                coords !== null &&
                p.id !== playerId &&
                p.pitchCoordinates?.row === coords.row &&
                p.pitchCoordinates?.colIndex === coords.colIndex
              ) {
                return { ...p, currentStatus: "sub", pitchCoordinates: null };
              }

              if (p.id === playerId) {
                let records = [...p.currentMatchPositionRecords];
                if (coords !== null) {
                  const matchIdx = records.findIndex(
                    (r) => r.position === coords.row,
                  );
                  if (matchIdx === -1)
                    records.push({ position: coords.row, minutesPlayed: 0 });
                }
                return {
                  ...p,
                  currentStatus: coords === null ? "sub" : "onField",
                  pitchCoordinates: coords,
                  currentMatchPositionRecords: records,
                };
              }

              return p;
            }),
          };
        });
      },

      updatePlayer: (id, payload) => {
        set((state) => ({
          players: state.players.map((player) =>
            player.id === id ? { ...player, ...payload } : player,
          ),
        }));
      },

      deletePlayer: (id) => {
        set((state) => ({
          players: state.players.filter((player) => player.id !== id),
        }));
      },

      togglePlayerAttendance: (playerId) => {
        set((state) => ({
          players: state.players.map((player) =>
            player.id === playerId
              ? { ...player, isAttending: !player.isAttending }
              : player,
          ),
        }));
      },

      // --- Match Engine Parameters ---
      matchConfig: {
        matchDuration: 40,
        totalFieldPositions: 7,
        includeGoalie: false,
        subGroupSizeOverride: null,
      },

      updateMatchConfig: (config) => {
        set((state) => ({
          matchConfig: { ...state.matchConfig, ...config },
        }));
      },

      // --- ✅ NEW: Monetisation Actuators & Guard Rules ---
      deductToken: () => {
        const { isSubscribed, tokens } = get();
        if (isSubscribed) return true;
        if (tokens <= 0) return false;

        set((state) => ({ tokens: state.tokens - 1 }));
        return true;
      },

      purchaseTokens: (amount) => {
        set((state) => ({ tokens: state.tokens + amount }));
      },

      toggleSubscription: (active) => {
        set({ isSubscribed: active });
      },

      calculateTargetPlaytime: () => {
        const { players, matchConfig, currentTeamId } = get();
        const teamPlayers = players.filter((p) => p.teamId === currentTeamId);
        const totalSquadCount = teamPlayers.length;
        const { matchDuration, totalFieldPositions, includeGoalie } =
          matchConfig;

        const activeFieldPositions = includeGoalie
          ? totalFieldPositions
          : Math.max(1, totalFieldPositions - 1);
        const activeRotatingPlayers = includeGoalie
          ? totalSquadCount
          : Math.max(1, totalSquadCount - 1);

        if (activeRotatingPlayers <= activeFieldPositions) {
          return matchDuration;
        }
        return Math.round(
          (matchDuration * activeFieldPositions) / activeRotatingPlayers,
        );
      },

      suggestedSubGroupSize: () => {
        const { players, matchConfig, currentTeamId } = get();
        if (matchConfig.subGroupSizeOverride !== null) {
          return matchConfig.subGroupSizeOverride;
        }

        const teamPlayers = players.filter((p) => p.teamId === currentTeamId);
        const totalSquadCount = teamPlayers.length;
        const benchSize = totalSquadCount - matchConfig.totalFieldPositions;

        if (benchSize <= 1) return 1;
        if (benchSize >= 6) return 3;
        return 2;
      },

      calculateRotationInterval: () => {
        const { players, matchConfig, currentTeamId, suggestedSubGroupSize } =
          get();
        const teamPlayers = players.filter((p) => p.teamId === currentTeamId);
        const totalSquadCount = teamPlayers.length;
        const { matchDuration, totalFieldPositions, includeGoalie } =
          matchConfig;

        const activeFieldPositions = includeGoalie
          ? totalFieldPositions
          : Math.max(1, totalFieldPositions - 1);
        const activeRotatingPlayers = includeGoalie
          ? totalSquadCount
          : Math.max(1, totalSquadCount - 1);

        if (activeRotatingPlayers <= activeFieldPositions) {
          return matchDuration;
        }
        const activeSubGroupSize = suggestedSubGroupSize();
        return Math.round(
          (matchDuration / activeRotatingPlayers) * activeSubGroupSize,
        );
      },

      // --- Option B: Live Match Clock States & Tactical Actuators ---
      liveMatch: {
        activeMatchId: null,
        isActive: false,
        elapsedSeconds: 0,
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },

      pauseLiveMatchClock: () => {
        set((state) => ({
          liveMatch: { ...state.liveMatch, isActive: false },
        }));
      },

      tickLiveMatchClock: (secondsDelta) => {
        let requestVibration = false;
        const { matchConfig, liveMatch } = get();
        const halfTimeSeconds = (matchConfig.matchDuration / 2) * 60;

        if (liveMatch.intermissionActive) {
          const prevIntermission = liveMatch.intermissionElapsedSeconds;
          const nextIntermission = prevIntermission + secondsDelta;

          const prevCheckpoints = Math.floor(prevIntermission / 300);
          const nextCheckpoints = Math.floor(nextIntermission / 300);
          if (
            nextCheckpoints > prevCheckpoints &&
            nextIntermission % 300 === 0
          ) {
            requestVibration = true;
          }

          set((state) => ({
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
          set((state) => ({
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

        if (nextElapsedSeconds > 0 && nextElapsedSeconds % 60 === 0) {
          set((state) => ({
            players: state.players.map((player) => {
              if (player.teamId !== state.currentTeamId) return player;

              if (player.currentStatus === "onField") {
                let updatedRecords = [...player.currentMatchPositionRecords];
                const activeZone =
                  player.pitchCoordinates?.row ||
                  player.primaryPosition ||
                  "Midfielder";

                const recordIdx = updatedRecords.findIndex(
                  (r) => r.position === activeZone,
                );

                if (recordIdx !== -1) {
                  updatedRecords[recordIdx] = {
                    ...updatedRecords[recordIdx],
                    minutesPlayed: updatedRecords[recordIdx].minutesPlayed + 1,
                  };
                } else {
                  updatedRecords.push({
                    position: activeZone,
                    minutesPlayed: 1,
                  });
                }

                return {
                  ...player,
                  currentMatchOnFieldMinutes:
                    player.currentMatchOnFieldMinutes + 1,
                  currentMatchPositionRecords: updatedRecords,
                };
              } else {
                return {
                  ...player,
                  currentMatchAsSubMinutes: player.currentMatchAsSubMinutes + 1,
                };
              }
            }),
          }));
        }

        set((state) => ({
          liveMatch: { ...state.liveMatch, elapsedSeconds: nextElapsedSeconds },
        }));

        return { requestVibration };
      },

      assignManualStatus: (playerId, status, position) => {
        set((state) => ({
          players: state.players.map((p) => {
            if (p.id !== playerId) return p;

            let records = [...p.currentMatchPositionRecords];
            if (status === "onField" && position) {
              const matchIdx = records.findIndex(
                (r) => r.position === position,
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

      executeAutoLineup: () => {
        const didDeduct = get().deductToken();
        if (!didDeduct) {
          return { success: false, tokenDeducted: false };
        }
        return { success: true, tokenDeducted: !get().isSubscribed };
      },

      calculateSubstitutionRecommendations: () => {
        const { players, currentTeamId, suggestedSubGroupSize, matchConfig } =
          get();

        const teamPlayers = players.filter(
          (p) => p.teamId === currentTeamId && p.isAttending === true,
        );

        let onFieldPlayers = teamPlayers.filter(
          (p) => p.currentStatus === "onField",
        );
        let subPlayers = teamPlayers.filter((p) => p.currentStatus === "sub");

        if (onFieldPlayers.length === 0 || subPlayers.length === 0) return [];

        if (!matchConfig.includeGoalie) {
          onFieldPlayers = onFieldPlayers.filter(
            (p) =>
              p.pitchCoordinates?.row !== "Goalie" &&
              p.primaryPosition !== "Goalie",
          );
          subPlayers = subPlayers.filter((p) => p.primaryPosition !== "Goalie");
        }

        const sortedOnField = [...onFieldPlayers].sort(
          (a, b) => b.currentMatchOnFieldMinutes - a.currentMatchOnFieldMinutes,
        );

        const sortedSub = [...subPlayers].sort((a, b) => {
          if (a.currentMatchOnFieldMinutes !== b.currentMatchOnFieldMinutes) {
            return a.currentMatchOnFieldMinutes - b.currentMatchOnFieldMinutes;
          }
          return a.name.localeCompare(b.name);
        });

        const recommendations: any[] = [];
        const targetSubGroupSize =
          matchConfig.subGroupSizeOverride || suggestedSubGroupSize();

        for (let i = 0; i < sortedOnField.length; i++) {
          if (recommendations.length >= targetSubGroupSize) break;

          const playerOff = sortedOnField[i];
          const activeZone =
            playerOff.currentMatchPositionRecords.length > 0
              ? playerOff.currentMatchPositionRecords[
                  playerOff.currentMatchPositionRecords.length - 1
                ].position
              : playerOff.primaryPosition || "Midfielder";

          const isGoalieZone = activeZone === "Goalie";

          let pool = sortedSub.filter(
            (p) =>
              p.primaryPosition === activeZone &&
              !recommendations.some((r) => r.playerOnId === p.id),
          );

          if (pool.length === 0) {
            pool = sortedSub.filter(
              (p) =>
                p.secondaryPositions.includes(activeZone) &&
                !recommendations.some((r) => r.playerOnId === p.id),
            );
          }

          if (pool.length === 0 && !isGoalieZone) {
            pool = sortedSub.filter(
              (p) =>
                p.primaryPosition !== "Goalie" &&
                !p.secondaryPositions.includes("Goalie") &&
                !recommendations.some((r) => r.playerOnId === p.id),
            );
          }

          if (pool.length > 0) {
            const bestCandidate = pool[0];

            if (
              bestCandidate.currentMatchOnFieldMinutes <
              playerOff.currentMatchOnFieldMinutes
            ) {
              recommendations.push({
                playerOffId: playerOff.id,
                playerOffMinutes: playerOff.currentMatchOnFieldMinutes,
                playerOnId: bestCandidate.id,
                playerOnMinutes: bestCandidate.currentMatchOnFieldMinutes,
                targetZone: activeZone,
              });
            }
          }
        }

        return recommendations;
      },

      executeSingleSubstitution: (playerOffId: string, playerOnId: string) => {
        set((state) => {
          const outgoingPlayer = state.players.find(
            (p) => p.id === playerOffId,
          );
          const targetedCoordinates = outgoingPlayer
            ? outgoingPlayer.pitchCoordinates
            : null;

          return {
            players: state.players.map((p) => {
              if (p.id === playerOffId) {
                return { ...p, currentStatus: "sub", pitchCoordinates: null };
              }
              if (p.id === playerOnId) {
                let records = [...p.currentMatchPositionRecords];
                if (targetedCoordinates !== null) {
                  const matchIdx = records.findIndex(
                    (r) => r.position === targetedCoordinates.row,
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

      // ✅ KEEP only this single instance at the bottom of your action block:
      startLiveMatchClock: () => {
        set((state) => {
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

        const updatedPlayers = currentPlayers.map((player) => {
          if (player.teamId !== currentTeamId) return player;

          const isAlreadyArchived = player.historicalStats.some(
            (record) => record.matchId === matchId,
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
