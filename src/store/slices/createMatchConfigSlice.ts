import { StateCreator } from "zustand";
import { MatchConfig, Player, PlayerStoreState } from "../../types/player";

export interface MatchConfigSlice {
  matchConfig: MatchConfig;
  updateMatchConfig: (config: Partial<MatchConfig>) => void;
  calculateTargetPlaytime: () => number;
  suggestedSubGroupSize: () => number;
  calculateRotationInterval: () => number;
  // ✅ FIX: Declare the missing method signature here to satisfy the compiler
  calculateRotationIntervalForPreview: (forcedSize: number | null) => number;
}

export const createMatchConfigSlice: StateCreator<
  PlayerStoreState,
  [],
  [],
  MatchConfigSlice
> = (set, get) => ({
  matchConfig: {
    matchDuration: 40,
    totalFieldPositions: 7,
    includeGoalie: false,
    subGroupSizeOverride: null,
    remindersEnabled: true,
  },

  updateMatchConfig: (config) => {
    set((state: any) => ({
      matchConfig: { ...state.matchConfig, ...config },
    }));
  },

  calculateTargetPlaytime: () => {
    const { players, matchConfig, currentTeamId } = get();
    const teamPlayers = players.filter(
      (p: Player) => p.teamId === currentTeamId,
    );
    const totalSquadCount = teamPlayers.length;
    const { matchDuration, totalFieldPositions, includeGoalie } = matchConfig;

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

    const teamPlayers = players.filter(
      (p: Player) => p.teamId === currentTeamId,
    );
    const totalSquadCount = teamPlayers.length;
    const benchSize = totalSquadCount - matchConfig.totalFieldPositions;

    if (benchSize <= 1) return 1;
    if (benchSize >= 6) return 3;
    return 2;
  },

  calculateRotationInterval: () => {
    const { players, matchConfig, currentTeamId, suggestedSubGroupSize } =
      get();
    const teamPlayers = players.filter(
      (p: Player) => p.teamId === currentTeamId,
    );
    const totalSquadCount = teamPlayers.length;
    const { matchDuration, totalFieldPositions, includeGoalie } = matchConfig;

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

  calculateRotationIntervalForPreview: (forcedSize: number | null) => {
    const { players, matchConfig, currentTeamId, suggestedSubGroupSize } =
      get();
    const teamPlayers = players.filter(
      (p: Player) => p.teamId === currentTeamId,
    );
    const totalSquadCount = teamPlayers.length;
    const { matchDuration, totalFieldPositions, includeGoalie } = matchConfig;

    const activeFieldPositions = includeGoalie
      ? totalFieldPositions
      : Math.max(1, totalFieldPositions - 1);
    const activeRotatingPlayers = includeGoalie
      ? totalSquadCount
      : Math.max(1, totalSquadCount - 1);

    if (activeRotatingPlayers <= activeFieldPositions) return matchDuration;

    // Read custom preview argument size parameters natively; fallback to auto if null
    const activeSubGroupSize =
      forcedSize !== null ? forcedSize : suggestedSubGroupSize();

    return Math.round(
      (matchDuration / activeRotatingPlayers) * activeSubGroupSize,
    );
  },
});
