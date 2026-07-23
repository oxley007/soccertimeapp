import { Player, PositionPlaytimeRecord } from "../../types/player";

export const updatePlayerMinutesForInterval = (
  players: Player[],
  currentTeamId: string | null,
): Player[] => {
  return players.map((player: Player) => {
    // Fix Defect 3: Skip minute calculations entirely for absent players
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
        currentMatchOnFieldMinutes: player.currentMatchOnFieldMinutes + 1,
        currentMatchPositionRecords: updatedRecords,
      };
    } else {
      return {
        ...player,
        currentMatchAsSubMinutes: player.currentMatchAsSubMinutes + 1,
      };
    }
  });
};
