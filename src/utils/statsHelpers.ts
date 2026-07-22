import { FootballPosition, HistoricalPlayerMatchStats } from "../types/player";

export interface ChartSegment {
  label: string;
  percentage: number;
  color: string;
}

const POSITIONS_LIST: FootballPosition[] = [
  "Goalie",
  "Defender",
  "Midfielder",
  "Forward",
];

const COLORS_MAP: Record<FootballPosition, string> = {
  Forward: "#EF4444",
  Midfielder: "#3B82F6",
  Defender: "#10B981",
  Goalie: "#F59E0B",
};

/**
 * Computes lifetime playtime distribution segments for a chart trackbar
 * using an array of historical records drawn from local storage.
 */
export function calculateChartSegments(
  historicalData: HistoricalPlayerMatchStats[],
): ChartSegment[] {
  let totalMinutesPlayed = 0;
  let totalMinutesAsSub = 0;

  const historicalPositionMinutesMap: Record<FootballPosition, number> = {
    Goalie: 0,
    Defender: 0,
    Midfielder: 0,
    Forward: 0,
  };

  // 1️⃣ Aggregate historical metrics arrays
  historicalData.forEach((match) => {
    totalMinutesPlayed += match.totalTimeOnField || 0;
    totalMinutesAsSub += match.totalTimeAsSub || 0;

    if (match.positionBreakdown) {
      match.positionBreakdown.forEach((record) => {
        if (historicalPositionMinutesMap[record.position] !== undefined) {
          historicalPositionMinutesMap[record.position] +=
            record.minutesPlayed || 0;
        }
      });
    }
  });

  const totalSeasonTime = totalMinutesPlayed + totalMinutesAsSub;

  // Handle baseline zero edge cases
  if (totalSeasonTime === 0) {
    return [{ label: "No Stats", percentage: 100, color: "#475569" }];
  }

  const distributions: ChartSegment[] = [];

  // 2️⃣ Calculate field percentage shares based on accumulated historical minutes
  POSITIONS_LIST.forEach((pos) => {
    const mins = historicalPositionMinutesMap[pos];
    if (mins > 0) {
      const pct = Math.round((mins / totalSeasonTime) * 100);
      if (pct > 0) {
        distributions.push({
          label: pos.substring(0, 3).toUpperCase(),
          percentage: pct,
          color: COLORS_MAP[pos],
        });
      }
    }
  });

  // 3️⃣ Append cumulative lifetime substitution shares into tracking pool
  if (totalMinutesAsSub > 0) {
    const subPct = Math.round((totalMinutesAsSub / totalSeasonTime) * 100);
    if (subPct > 0) {
      distributions.push({
        label: "SUB",
        percentage: subPct,
        color: "#64748B",
      });
    }
  }

  // Normalize layout proportions if rounding math misses 100% slightly
  const sumPcts = distributions.reduce((acc, curr) => acc + curr.percentage, 0);
  if (sumPcts > 0 && sumPcts !== 100 && distributions.length > 0) {
    distributions[0].percentage += 100 - sumPcts;
  }

  return distributions;
}
