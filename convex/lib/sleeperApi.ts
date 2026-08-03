import {
  weekRange,
  type SleeperBracketRowRaw,
  type SleeperDraftPickRaw,
  type SleeperLeagueRaw,
  type SleeperMatchupRowRaw,
  type SleeperPlayersMap,
  type SleeperRosterRaw,
  type SleeperUserRaw,
} from './sleeperImport';

export const SLEEPER_API_BASE = 'https://api.sleeper.app/v1';

export const WYML_SLEEPER_LEAGUE_ID = '1317214286652657664';

async function sleeperGet<T>(path: string): Promise<T> {
  const response = await fetch(`${SLEEPER_API_BASE}${path}`);
  if (!response.ok) {
    throw new Error(`Sleeper API ${path} failed: HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

export async function fetchLeague(leagueId: string): Promise<SleeperLeagueRaw> {
  return await sleeperGet<SleeperLeagueRaw>(`/league/${leagueId}`);
}

export async function fetchUsers(leagueId: string): Promise<SleeperUserRaw[]> {
  return await sleeperGet<SleeperUserRaw[]>(`/league/${leagueId}/users`);
}

export async function fetchRosters(leagueId: string): Promise<SleeperRosterRaw[]> {
  return await sleeperGet<SleeperRosterRaw[]>(`/league/${leagueId}/rosters`);
}

export async function fetchMatchups(
  leagueId: string,
  week: number
): Promise<SleeperMatchupRowRaw[]> {
  return await sleeperGet<SleeperMatchupRowRaw[]>(`/league/${leagueId}/matchups/${week}`);
}

export async function fetchWinnersBracket(leagueId: string): Promise<SleeperBracketRowRaw[]> {
  return await sleeperGet<SleeperBracketRowRaw[]>(`/league/${leagueId}/winners_bracket`);
}

export async function fetchDrafts(
  leagueId: string
): Promise<Array<{ draft_id: string; status?: string }>> {
  return await sleeperGet<Array<{ draft_id: string; status?: string }>>(
    `/league/${leagueId}/drafts`
  );
}

export async function fetchDraftPicks(draftId: string): Promise<SleeperDraftPickRaw[]> {
  return await sleeperGet<SleeperDraftPickRaw[]>(`/draft/${draftId}/picks`);
}

export async function fetchNflState(): Promise<{
  season: string;
  league_season: string;
  previous_season: string;
  week: number;
  display_week: number;
  season_type: string;
}> {
  return await sleeperGet(`/state/nfl`);
}

/** Full NFL player id map (~5MB). Call at most once per sync/backfill job. */
export async function fetchNflPlayers(): Promise<SleeperPlayersMap> {
  return await sleeperGet<SleeperPlayersMap>('/players/nfl');
}

export async function walkPreviousLeagueIds(startLeagueId: string): Promise<SleeperLeagueRaw[]> {
  const seasons: SleeperLeagueRaw[] = [];
  let id: string | null = startLeagueId;
  const seen = new Set<string>();

  while (id) {
    if (seen.has(id)) {
      throw new Error(`Sleeper previous_league_id cycle at ${id}`);
    }
    seen.add(id);
    const league = await fetchLeague(id);
    seasons.push(league);
    id = league.previous_league_id;
  }

  return seasons;
}

export async function fetchSeasonBundle(league: SleeperLeagueRaw): Promise<{
  league: SleeperLeagueRaw;
  users: SleeperUserRaw[];
  rosters: SleeperRosterRaw[];
  matchupsByWeek: Record<number, SleeperMatchupRowRaw[]>;
  winnersBracket: SleeperBracketRowRaw[];
  draftPicks: SleeperDraftPickRaw[];
}> {
  const leagueId = league.league_id;
  const [users, rosters, winnersBracket, drafts] = await Promise.all([
    fetchUsers(leagueId),
    fetchRosters(leagueId),
    fetchWinnersBracket(leagueId).catch(() => [] as SleeperBracketRowRaw[]),
    fetchDrafts(leagueId).catch(() => [] as Array<{ draft_id: string }>),
  ]);

  const { start, end } = weekRange(league);
  const matchupsByWeek: Record<number, SleeperMatchupRowRaw[]> = {};
  for (let week = start; week <= end; week += 1) {
    const rows = await fetchMatchups(leagueId, week);
    if (rows.length > 0) {
      matchupsByWeek[week] = rows;
    }
  }

  let draftPicks: SleeperDraftPickRaw[] = [];
  const draftId = drafts[0]?.draft_id ?? league.draft_id;
  if (draftId) {
    draftPicks = await fetchDraftPicks(draftId).catch(() => []);
  }

  return { league, users, rosters, matchupsByWeek, winnersBracket, draftPicks };
}

/** Discover successor league id after season roll (no next_league_id on Sleeper). */
export async function discoverSuccessorLeagueId(
  previousLeagueId: string,
  userId: string,
  newSeason: string
): Promise<string | null> {
  const leagues = await sleeperGet<SleeperLeagueRaw[]>(`/user/${userId}/leagues/nfl/${newSeason}`);
  const match = leagues.find((league) => league.previous_league_id === previousLeagueId);
  return match?.league_id ?? null;
}
