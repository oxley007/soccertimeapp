import { collection, doc, getFirestore, writeBatch } from "firebase/firestore";
import { create } from "zustand";
// 1️⃣ Import the persist middleware and AsyncStorage
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage, persist } from "zustand/middleware";
import { Player, PlayerStoreState, Team } from "../types/player";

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

      // --- ✅ NEW: Monetisation Actuators & Guard Rules ---
      deductToken: () => {
        const { isSubscribed, tokens } = get();
        if (isSubscribed) return true; // Unlimited Subscription Gate Bypass
        if (tokens <= 0) return false; // Hard Zero-Balance Guard Intercept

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

      // ✅ UPDATED: Enforce credit deductions on line-up generation passes
      executeAutoLineup: () => {
        const didDeduct = get().deductToken();
        if (!didDeduct) {
          return { success: false, tokenDeducted: false };
        }
        return { success: true, tokenDeducted: !get().isSubscribed };
      },

      // 1️⃣ Keep the raw math calculation free for underlying automated hooks
      calculateSubstitutionRecommendations: () => {
        const { players, currentTeamId, suggestedSubGroupSize, matchConfig } =
          get();

        // 1️⃣ Strict Attendance Isolation Layer: Only pull players checked-in as attending!
        const teamPlayers = players.filter(
          (p) => p.teamId === currentTeamId && p.isAttending === true,
        );

        let onFieldPlayers = teamPlayers.filter(
          (p) => p.currentStatus === "onField",
        );
        let subPlayers = teamPlayers.filter((p) => p.currentStatus === "sub");

        if (onFieldPlayers.length === 0 || subPlayers.length === 0) return [];

        // 1️⃣ Goalie Exclusion Logic Check
        if (!matchConfig.includeGoalie) {
          onFieldPlayers = onFieldPlayers.filter(
            (p) =>
              p.pitchCoordinates?.row !== "Goalie" &&
              p.primaryPosition !== "Goalie",
          );
          subPlayers = subPlayers.filter((p) => p.primaryPosition !== "Goalie");
        }

        // Sort Field Players descending by total minutes on field (most tired first)
        const sortedOnField = [...onFieldPlayers].sort(
          (a, b) => b.currentMatchOnFieldMinutes - a.currentMatchOnFieldMinutes,
        );

        // Sort Bench Players ascending by total field minutes (least played comes on first)
        const sortedSub = [...subPlayers].sort((a, b) => {
          if (a.currentMatchOnFieldMinutes !== b.currentMatchOnFieldMinutes) {
            return a.currentMatchOnFieldMinutes - b.currentMatchOnFieldMinutes;
          }
          return a.name.localeCompare(b.name);
        });

        const recommendations: any[] = [];
        const targetSubGroupSize =
          matchConfig.subGroupSizeOverride || suggestedSubGroupSize();

        // 2️⃣ Core Mapping Loop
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

          // Match Strategy 1: Find bench players with this primary position choice
          let pool = sortedSub.filter(
            (p) =>
              p.primaryPosition === activeZone &&
              !recommendations.some((r) => r.playerOnId === p.id),
          );

          // Match Strategy 2: Check secondary capability positions
          if (pool.length === 0) {
            pool = sortedSub.filter(
              (p) =>
                p.secondaryPositions.includes(activeZone) &&
                !recommendations.some((r) => r.playerOnId === p.id),
            );
          }

          // Match Strategy 3: General backup fallback (STRICTLY OUTFIELD ONLY)
          if (pool.length === 0 && !isGoalieZone) {
            pool = sortedSub.filter(
              (p) =>
                p.primaryPosition !== "Goalie" &&
                !p.secondaryPositions.includes("Goalie") &&
                !recommendations.some((r) => r.playerOnId === p.id),
            );
          }

          // 3️⃣ PLAYTIME EQUITY GUARD FILTER LAYER
          if (pool.length > 0) {
            const bestCandidate = pool[0];

            // ✨ STRICT RULE INTERCEPT: Only sub if the bench player has less or equal time than the field player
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
            // If the best bench player has more/equal time, we skip this on-field player to preserve equity!
          }
        }

        return recommendations;
      },

      // ➕ ADD THIS NEW ACTION MAPPING INTERACTION UNIT INSIDE YOUR STORE:
      executeSingleSubstitution: (playerOffId: string, playerOnId: string) => {
        set((state) => {
          // Locate the specific field position details held by the player coming off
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

      // 2️⃣ ADD THIS: Paid gate wrapper for the UI "Show Next Subs" panel
      requestPaidSubstitutionRecommendation: () => {
        const didDeduct = get().deductToken();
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
        tokens: state.tokens, // ✅ NEW: Persist remaining balances
        isSubscribed: state.isSubscribed,
      }),
    },
  ),
);
