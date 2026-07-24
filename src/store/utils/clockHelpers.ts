// src/store/utils/clockHelpers.ts
import { Player, PositionPlaytimeRecord } from "../../types/player";

export const updatePlayerMinutesForInterval = (
  players: Player[],
  currentTeamId: string | null,
  minutesToAdd: number = 1, // 🚀 FIXED: Default to 1, but accept dynamic values for background jumps
): Player[] => {
  return players.map((player: Player) => {
    // Skip minute calculations entirely for absent players
    if (player.teamId !== currentTeamId || player.isAttending === false)
      return player;

    if (player.currentStatus === "onField") {
      let updatedRecords = [...player.currentMatchPositionRecords];
      const activeZone =
        player.pitchCoordinates?.row || player.primaryPosition || "Midfielder";

      const recordIdx = updatedRecords.findIndex(
        (r: PositionPlaytimeRecord) => r.position === activeZone,
      );

      if (recordIdx !== -1) {
        updatedRecords[recordIdx] = {
          ...updatedRecords[recordIdx],
          // 🚀 FIXED: Credit the dynamic chunk of minutes passed
          minutesPlayed: updatedRecords[recordIdx].minutesPlayed + minutesToAdd,
        };
      } else {
        updatedRecords.push({
          position: activeZone,
          minutesPlayed: minutesToAdd,
        });
      }

      return {
        ...player,
        // 🚀 FIXED: Dynamic increment pass
        currentMatchOnFieldMinutes:
          player.currentMatchOnFieldMinutes + minutesToAdd,
        currentMatchPositionRecords: updatedRecords,
      };
    } else {
      return {
        ...player,
        // 🚀 FIXED: Dynamic increment pass for the bench
        currentMatchAsSubMinutes:
          player.currentMatchAsSubMinutes + minutesToAdd,
      };
    }
  });
};
