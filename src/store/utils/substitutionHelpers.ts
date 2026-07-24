// src/store/utils/substitutionHelpers.ts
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
  // 1️⃣ SANITIZE INPUTS: Convert literal "null" string profiles into clean types instantly
  const sanitizedPlayers = players.map((p) => {
    const rawPos = p.primaryPosition as any;
    const isMalformedNull = rawPos === "null" || rawPos === null || !rawPos;
    return {
      ...p,
      primaryPosition: isMalformedNull ? null : p.primaryPosition,
    };
  });

  const teamPlayers = sanitizedPlayers.filter(
    (p: Player) => p.teamId === currentTeamId && p.isAttending === true,
  );

  let onFieldPlayers = teamPlayers.filter(
    (p: Player) => p.currentStatus === "onField",
  );
  let subPlayers = teamPlayers.filter((p: Player) => p.currentStatus === "sub");

  if (onFieldPlayers.length === 0 || subPlayers.length === 0) return [];

  // Goalie exclusion filtering based on active configurations
  if (!matchConfig.includeGoalie) {
    onFieldPlayers = onFieldPlayers.filter(
      (p: Player) => p.pitchCoordinates?.row !== "Goalie",
    );
    subPlayers = subPlayers.filter(
      (p: Player) =>
        p.primaryPosition !== "Goalie" || p.secondaryPositions.length > 0,
    );
  }

  // Sort on-field players top-down by highest playtime to distribute rest equity
  const sortedOnField = [...onFieldPlayers].sort(
    (a: Player, b: Player) =>
      b.currentMatchOnFieldMinutes - a.currentMatchOnFieldMinutes,
  );

  // Sort bench players strictly by lowest playtime first to guarantee equal playtime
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

    // Identify exactly what zone this player is currently holding on the field
    const activeZone =
      playerOff.currentMatchPositionRecords.length > 0
        ? playerOff.currentMatchPositionRecords[
            playerOff.currentMatchPositionRecords.length - 1
          ].position
        : playerOff.primaryPosition || "Midfielder";

    const isGoalieZone = activeZone === "Goalie";

    // 🚀 UNIFIED EQUITY LOOP: Find any available bench player who can play this zone
    // evaluated strictly by lowest playtime minutes first (Primary OR Secondary combined)
    let pool = sortedSub.filter(
      (p: Player) =>
        (p.primaryPosition === activeZone ||
          p.secondaryPositions.includes(activeZone)) &&
        !recommendations.some(
          (r: SubstitutionRecommendation) => r.playerOnId === p.id,
        ),
    );

    // Loop 3: Universal fallback pool matching while protecting goalkeeper restrictions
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

      // Enforce strict equity check: Bench candidate must have strictly less time than on-field asset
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
