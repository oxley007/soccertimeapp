import { StateCreator } from "zustand";
import {
  CreatePlayerPayload,
  PitchSlotCoordinate,
  Player,
  PlayerStoreState,
  PositionPlaytimeRecord,
  Team,
  UpdatePlayerPayload,
} from "../../types/player";

export interface RosterSlice {
  teams: Team[];
  currentTeamId: string | null;
  players: Player[];
  addTeam: (name: string) => void;
  updateTeam: (teamId: string, name: string) => void;
  deleteTeam: (teamId: string) => void;
  setCurrentTeam: (teamId: string | null) => void;
  addPlayer: (payload: CreatePlayerPayload) => void;
  assignPlayerToCoordinate: (
    playerId: string,
    coords: PitchSlotCoordinate | null,
  ) => void;
  updatePlayer: (id: string, payload: UpdatePlayerPayload) => void;
  deletePlayer: (id: string) => void;
  togglePlayerAttendance: (playerId: string) => void;
}

export const createRosterSlice: StateCreator<
  PlayerStoreState,
  [],
  [],
  RosterSlice
> = (set, get) => ({
  // --- Core State Items ---
  teams: [],
  currentTeamId: null,
  players: [],

  // --- Team Logic Actuators ---
  addTeam: (name) => {
    const newTeam: Team = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      createdAt: Date.now(),
    };
    set((state: any) => {
      const updatedTeams = [...state.teams, newTeam];
      return {
        teams: updatedTeams,
        currentTeamId: state.currentTeamId || newTeam.id,
      };
    });
  },

  updateTeam: (teamId, name) => {
    set((state: any) => ({
      teams: state.teams.map((t: Team) =>
        t.id === teamId ? { ...t, name } : t,
      ),
    }));
  },

  deleteTeam: (teamId) => {
    set((state: any) => {
      const remainingTeams = state.teams.filter((t: Team) => t.id !== teamId);
      const remainingPlayers = state.players.filter(
        (p: Player) => p.teamId !== teamId,
      );

      let nextActiveId = state.currentTeamId;
      if (state.currentTeamId === teamId) {
        nextActiveId = remainingTeams.length > 0 ? remainingTeams[0].id : null;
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

  // --- Roster Setup Logic Actuators ---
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
    set((state: any) => ({ players: [...state.players, newPlayer] }));
  },

  assignPlayerToCoordinate: (playerId, coords) => {
    set((state: any) => {
      return {
        players: state.players.map((p: Player) => {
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
                (r: PositionPlaytimeRecord) => r.position === coords.row,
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
    set((state: any) => ({
      players: state.players.map((player: Player) =>
        player.id === id ? { ...player, ...payload } : player,
      ),
    }));
  },

  deletePlayer: (id) => {
    set((state: any) => ({
      players: state.players.filter((player: Player) => player.id !== id),
    }));
  },

  togglePlayerAttendance: (playerId) => {
    set((state: any) => ({
      players: state.players.map((player: Player) =>
        player.id === playerId
          ? { ...player, isAttending: !player.isAttending }
          : player,
      ),
    }));
  },
});
