/**
 * Resolve season final places: playoff/bracket ranks win; teams without a
 * playoff place follow by regular-season order after max(playoff place).
 * When no playoff places exist, finalRank = regularSeasonRank.
 */

export type FinalRankTeamInput = {
  teamId: string;
  playoffRank?: number | null;
  regularSeasonRank?: number | null;
};

export function resolveFinalRanks(teams: FinalRankTeamInput[]): Map<string, number> {
  const result = new Map<string, number>();
  const playoffAssigned = new Map<string, number>();

  for (const team of teams) {
    const playoff = team.playoffRank;
    if (playoff !== null && playoff !== undefined && playoff >= 1) {
      playoffAssigned.set(team.teamId, playoff);
      result.set(team.teamId, playoff);
    }
  }

  if (playoffAssigned.size === 0) {
    for (const team of teams) {
      const regular = team.regularSeasonRank;
      if (regular !== null && regular !== undefined && regular >= 1) {
        result.set(team.teamId, regular);
      }
    }
    return result;
  }

  let maxPlayoff = 0;
  for (const rank of playoffAssigned.values()) {
    if (rank > maxPlayoff) {
      maxPlayoff = rank;
    }
  }

  const remainder = teams
    .filter((team) => !playoffAssigned.has(team.teamId))
    .filter((team) => {
      const regular = team.regularSeasonRank;
      return regular !== null && regular !== undefined && regular >= 1;
    })
    .toSorted((a, b) => {
      const rankA = a.regularSeasonRank!;
      const rankB = b.regularSeasonRank!;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return a.teamId.localeCompare(b.teamId);
    });

  remainder.forEach((team, index) => {
    result.set(team.teamId, maxPlayoff + 1 + index);
  });

  return result;
}
