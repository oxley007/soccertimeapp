import { collection, doc, getFirestore, writeBatch } from "firebase/firestore";
import { create } from "zustand";
// 1️⃣ Import the persist middleware and AsyncStorage
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage, persist } from "zustand/middleware";
import { Player, PlayerStoreState, Team } from "../types/player";

export const usePlayerStore = create<PlayerStoreState>()(
  persist(
    (set, get) => ({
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

      syncToFirebase: async (userId, matchId) => {
        const activePlayersList = get().players;
        if (activePlayersList.length === 0) return;

        const db = getFirestore();
        const batch = writeBatch(db);

        activePlayersList.forEach((player) => {
          const playerDocRef = doc(
            collection(db, "users", userId, "matches", matchId, "players"),
            player.id,
          );
          batch.set(playerDocRef, player);
        });

        await batch.commit();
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
        isActive: false,
        elapsedSeconds: 0,
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },

      startLiveMatchClock: () => {
        set((state) => ({
          liveMatch: {
            ...state.liveMatch,
            isActive: true,
            intermissionActive: false,
          },
        }));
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

        // Inside src/store/usePlayerStore.ts -> tickLiveMatchClock
        if (nextElapsedSeconds > 0 && nextElapsedSeconds % 60 === 0) {
          set((state) => ({
            players: state.players.map((player) => {
              if (player.teamId !== state.currentTeamId) return player;

              if (player.currentStatus === "onField") {
                // 1️⃣ Copy existing position log arrays safely
                let updatedRecords = [...player.currentMatchPositionRecords];

                // 2️⃣ Determine what zone row they are physically sitting in right now
                const activeZone =
                  player.pitchCoordinates?.row ||
                  player.primaryPosition ||
                  "Midfielder";

                // 3️⃣ Find if they already have an active timer for that role
                const recordIdx = updatedRecords.findIndex(
                  (r) => r.position === activeZone,
                );

                if (recordIdx !== -1) {
                  // Increment existing position cell metric
                  updatedRecords[recordIdx] = {
                    ...updatedRecords[recordIdx],
                    minutesPlayed: updatedRecords[recordIdx].minutesPlayed + 1,
                  };
                } else {
                  // Initialize a fresh position row ledger entry if it's their first minute there
                  updatedRecords.push({
                    position: activeZone,
                    minutesPlayed: 1,
                  });
                }

                return {
                  ...player,
                  currentMatchOnFieldMinutes:
                    player.currentMatchOnFieldMinutes + 1,
                  currentMatchPositionRecords: updatedRecords, // ✅ Save updated role metrics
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
        return { success: true, tokenDeducted: true };
      },

      calculateSubstitutionRecommendations: () => {
        const { players, currentTeamId } = get();
        const teamPlayers = players.filter((p) => p.teamId === currentTeamId);

        const onFieldPlayers = teamPlayers.filter(
          (p) => p.currentStatus === "onField",
        );
        const subPlayers = teamPlayers.filter((p) => p.currentStatus === "sub");

        if (onFieldPlayers.length === 0 || subPlayers.length === 0) return [];

        const recommendations: any[] = [];

        onFieldPlayers.forEach((playerOff) => {
          const activeZone =
            playerOff.currentMatchPositionRecords.length > 0
              ? playerOff.currentMatchPositionRecords[
                  playerOff.currentMatchPositionRecords.length - 1
                ].position
              : playerOff.primaryPosition || "Midfielder";

          let pool = subPlayers.filter((p) => p.primaryPosition === activeZone);

          if (pool.length === 0) {
            pool = subPlayers.filter((p) =>
              p.secondaryPositions.includes(activeZone),
            );
          }

          if (pool.length === 0) {
            pool = [...subPlayers];
          }

          pool.sort((a, b) => a.name.localeCompare(b.name));

          if (pool.length > 0) {
            recommendations.push({
              playerOffId: playerOff.id,
              playerOnId: pool[0].id,
              targetZone: activeZone,
            });
          }
        });

        recommendations.sort((a, b) => {
          const pA = onFieldPlayers.find((p) => p.id === a.playerOffId)!;
          const pB = onFieldPlayers.find((p) => p.id === b.playerOffId)!;
          return pB.currentMatchOnFieldMinutes - pA.currentMatchOnFieldMinutes;
        });

        return recommendations.length > 0 ? [recommendations[0]] : [];
      },

      resetStore: () =>
        set({
          players: [],
          teams: [],
          currentTeamId: null,
          matchConfig: {
            matchDuration: 40,
            totalFieldPositions: 7,
            includeGoalie: false,
            subGroupSizeOverride: null,
          },
          liveMatch: {
            isActive: false,
            elapsedSeconds: 0,
            currentPeriod: 1,
            intermissionActive: false,
            intermissionElapsedSeconds: 0,
          },
        }),
    }),
    {
      name: "tactical-roster-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        teams: state.teams,
        currentTeamId: state.currentTeamId,
        players: state.players,
        matchConfig: state.matchConfig,
      }),
    },
  ),
);
