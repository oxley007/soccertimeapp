import {
  FootballPosition,
  MatchConfig,
  Player,
  SubstitutionRecommendation,
} from "../../types/player";

interface SubstitutionParams {
  players: Player[];
  currentTeamId: string | null;
  matchConfig: MatchConfig;
  suggestedSubGroupSize: number;
}

export const getSubstitutionRecommendations = ({
  players,
  currentTeamId,
  matchConfig,
  suggestedSubGroupSize,
}: SubstitutionParams): SubstitutionRecommendation[] => {
  const teamPlayers = players.filter(
    (p: Player) => p.teamId === currentTeamId && p.isAttending === true,
  );

  let onFieldPlayers = teamPlayers.filter(
    (p: Player) => p.currentStatus === "onField",
  );
  let subPlayers = teamPlayers.filter((p: Player) => p.currentStatus === "sub");

  if (onFieldPlayers.length === 0 || subPlayers.length === 0) return [];

  // Fix Defect 2: Evaluate coordinates rather than long-term preference roles
  if (!matchConfig.includeGoalie) {
    onFieldPlayers = onFieldPlayers.filter(
      (p: Player) => p.pitchCoordinates?.row !== "Goalie",
    );
    subPlayers = subPlayers.filter(
      (p: Player) =>
        p.primaryPosition !== "Goalie" || p.secondaryPositions.length > 0,
    );
  }

  const sortedOnField = [...onFieldPlayers].sort(
    (a: Player, b: Player) =>
      b.currentMatchOnFieldMinutes - a.currentMatchOnFieldMinutes,
  );

  const sortedSub = [...subPlayers].sort((a: Player, b: Player) => {
    if (a.currentMatchOnFieldMinutes !== b.currentMatchOnFieldMinutes) {
      return a.currentMatchOnFieldMinutes - b.currentMatchOnFieldMinutes;
    }
    return a.name.localeCompare(b.name);
  });

  const recommendations: SubstitutionRecommendation[] = [];
  const targetSubGroupSize =
    matchConfig.subGroupSizeOverride || suggestedSubGroupSize;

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
      (p: Player) =>
        p.primaryPosition === activeZone &&
        !recommendations.some(
          (r: SubstitutionRecommendation) => r.playerOnId === p.id,
        ),
    );

    if (pool.length === 0) {
      pool = sortedSub.filter(
        (p: Player) =>
          p.secondaryPositions.includes(activeZone) &&
          !recommendations.some(
            (r: SubstitutionRecommendation) => r.playerOnId === p.id,
          ),
      );
    }

    if (pool.length === 0 && !isGoalieZone) {
      pool = sortedSub.filter(
        (p: Player) =>
          p.primaryPosition !== "Goalie" &&
          !p.secondaryPositions.includes("Goalie") &&
          !recommendations.some(
            (r: SubstitutionRecommendation) => r.playerOnId === p.id,
          ),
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
          targetZone: activeZone as FootballPosition,
        });
      }
    }
  }

  return recommendations;
};
