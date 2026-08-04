/**
 * Completed Matchup + outcome rules (CONTEXT / ADR 0006).
 * Shared by analytics boards and archive campaign reads.
 */

export type MatchupSides = {
  teamAId: string;
  teamBId: string;
  teamAScore: number | null;
  teamBScore: number | null;
  winnerTeamId: string | null;
};

/** Side that won, or tie — only for completed Matchups. */
export type MatchupOutcomeSide = 'a' | 'b' | 'tie';

/** Result from one Team’s perspective (incomplete = no W–L credit). */
export type TeamMatchupResult = 'win' | 'loss' | 'tie' | 'incomplete';

export function isCompletedMatchup(matchup: MatchupSides): boolean {
  const a = matchup.teamAScore;
  const b = matchup.teamBScore;
  // Zero on either side is treated as incomplete: e.g. WYML consolation teams
  // forced empty lineups because Sleeper cannot run a 6-team consolation bracket.
  return a !== null && b !== null && Number.isFinite(a) && Number.isFinite(b) && a !== 0 && b !== 0;
}

export function matchupOutcome(matchup: MatchupSides): MatchupOutcomeSide | null {
  if (!isCompletedMatchup(matchup)) {
    return null;
  }
  const a = matchup.teamAScore!;
  const b = matchup.teamBScore!;
  if (a === b) {
    return 'tie';
  }
  if (matchup.winnerTeamId === matchup.teamAId) {
    return 'a';
  }
  if (matchup.winnerTeamId === matchup.teamBId) {
    return 'b';
  }
  return a > b ? 'a' : 'b';
}

export function teamMatchupResult(teamId: string, matchup: MatchupSides): TeamMatchupResult {
  const outcome = matchupOutcome(matchup);
  if (!outcome) {
    return 'incomplete';
  }
  if (outcome === 'tie') {
    return 'tie';
  }
  if (matchup.teamAId === teamId) {
    return outcome === 'a' ? 'win' : 'loss';
  }
  if (matchup.teamBId === teamId) {
    return outcome === 'b' ? 'win' : 'loss';
  }
  return 'incomplete';
}
