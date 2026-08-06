/**
 * Season completion for placements (Champion / Runner-up / Last place).
 * Only finished Seasons get finalRank; in-progress Seasons keep standings via regularSeasonRank.
 */

export type SeasonStatus = 'complete' | 'in_progress';

export function seasonStatusFromSleeper(status: string): SeasonStatus {
  return status === 'complete' ? 'complete' : 'in_progress';
}

/** Legacy rows without `status` count as complete (historical NFL + finished Sleeper imports). */
export function isSeasonComplete(season: { status?: SeasonStatus | null }): boolean {
  if (season.status === 'in_progress') {
    return false;
  }
  return true;
}

/**
 * Infer status when the DB row has none yet (pre-status imports).
 * Sleeper Seasons with zero games played are treated as in progress.
 */
export function inferSeasonStatus(args: {
  provider: 'nfl_fantasy' | 'sleeper' | 'espn';
  status?: SeasonStatus | null;
  teams: Array<{
    regularSeasonWins?: number | null;
    regularSeasonLosses?: number | null;
    regularSeasonTies?: number | null;
  }>;
}): SeasonStatus {
  if (args.status === 'complete' || args.status === 'in_progress') {
    return args.status;
  }
  if (args.provider === 'nfl_fantasy' || args.provider === 'espn') {
    return 'complete';
  }
  const played = args.teams.some((team) => {
    const wins = team.regularSeasonWins ?? 0;
    const losses = team.regularSeasonLosses ?? 0;
    const ties = team.regularSeasonTies ?? 0;
    return wins + losses + ties > 0;
  });
  return played ? 'complete' : 'in_progress';
}
