/**
 * Pure Sleeper API payloads → import DTOs (no Convex I/O).
 * Owner identity = stable Sleeper user_id across seasons.
 * Logo CDN URLs are materialized into Convex file storage by sleeperSync.
 */

import { resolveFinalRanks } from './finalRanks';
import { seasonStatusFromSleeper, type SeasonStatus } from './seasonStatus';

export type SleeperProvider = 'sleeper';

export type SleeperLeagueRaw = {
  league_id: string;
  season: string;
  status: string;
  previous_league_id: string | null;
  draft_id?: string | null;
  roster_positions?: string[] | null;
  settings?: {
    start_week?: number;
    playoff_week_start?: number;
    last_scored_leg?: number;
    leg?: number;
  };
};

/** Subset of `/players/nfl` entries used for lineup display. */
export type SleeperPlayerRaw = {
  player_id?: string;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  position?: string | null;
  fantasy_positions?: string[] | null;
  team?: string | null;
};

export type SleeperPlayersMap = Record<string, SleeperPlayerRaw | undefined>;

const NON_STARTER_ROSTER_SLOTS = new Set(['BN', 'IR', 'TAXI']);

export type SleeperUserRaw = {
  user_id: string;
  display_name?: string | null;
  avatar?: string | null;
  metadata?: {
    team_name?: string | null;
    avatar?: string | null;
  } | null;
};

export type SleeperRosterSettings = {
  wins?: number;
  losses?: number;
  ties?: number;
  fpts?: number;
  fpts_decimal?: number;
  fpts_against?: number;
  fpts_against_decimal?: number;
  total_moves?: number;
};

export type SleeperRosterRaw = {
  roster_id: number;
  owner_id: string | null;
  settings?: SleeperRosterSettings | null;
};

export type SleeperMatchupRowRaw = {
  roster_id: number;
  matchup_id: number | null;
  points?: number | null;
  custom_points?: number | null;
  starters?: Array<string | null> | null;
  players?: Array<string | null> | null;
  starters_points?: Array<number | null> | null;
  players_points?: Record<string, number> | null;
};

export type SleeperBracketRowRaw = {
  r: number;
  m: number;
  t1?: number | null;
  t2?: number | null;
  w?: number | null;
  l?: number | null;
  p?: number | null;
};

export type SleeperDraftPickRaw = {
  roster_id: number | null;
  round: number;
  pick_no: number;
  draft_slot?: number;
  player_id?: string | null;
  metadata?: {
    first_name?: string;
    last_name?: string;
    position?: string;
    player_id?: string;
  } | null;
};

export type ImportTeamDto = {
  externalTeamId: string;
  ownerDisplayName: string;
  ownerExternalId: string;
  name: string;
  logoUrl: string;
  logoPath: string | null;
  moves: number | null;
  trades: number | null;
  regularSeasonRank: number | null;
  regularSeasonWins: number | null;
  regularSeasonLosses: number | null;
  regularSeasonTies: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
  finalRank: number | null;
};

export type ImportLineupSlotDto = {
  externalTeamId: string;
  slot: string;
  playerId: string;
  playerName: string;
  playerPosition: string;
  points: number;
  status: 'starter' | 'bench';
};

export type ImportMatchupDto = {
  week: number;
  phase: 'regular' | 'playoff';
  teamAExternalTeamId: string;
  teamBExternalTeamId: string;
  teamAScore: number;
  teamBScore: number;
  winnerExternalTeamId: string | null;
  slots: ImportLineupSlotDto[];
};

export type ImportDraftPickDto = {
  externalTeamId: string;
  round: number;
  pickInRound: number;
  pickOverall: number;
  playerId: string;
  playerName: string;
  playerPosition: string;
};

export type ImportSeasonDto = {
  year: number;
  provider: SleeperProvider;
  externalSeasonId: string;
  status: SeasonStatus;
  teams: ImportTeamDto[];
  matchups: ImportMatchupDto[];
  draftPicks: ImportDraftPickDto[];
};

export function sleeperAvatarUrl(avatarId: string | null | undefined): string | null {
  if (!avatarId) {
    return null;
  }
  if (avatarId.startsWith('http://') || avatarId.startsWith('https://')) {
    return avatarId;
  }
  return `https://sleepercdn.com/avatars/thumbs/${avatarId}`;
}

export function combineFpts(whole?: number, decimal?: number): number | null {
  if (whole === undefined || whole === null) {
    return null;
  }
  const frac = decimal ?? 0;
  return whole + frac / 100;
}

export function inferMatchupPhase(
  week: number,
  playoffWeekStart: number | undefined
): 'regular' | 'playoff' {
  if (playoffWeekStart !== undefined && playoffWeekStart > 0) {
    return week >= playoffWeekStart ? 'playoff' : 'regular';
  }
  return week >= 15 ? 'playoff' : 'regular';
}

export function weekRange(league: SleeperLeagueRaw): { start: number; end: number } {
  const start = league.settings?.start_week ?? 1;
  const scored = league.settings?.last_scored_leg ?? league.settings?.leg ?? 0;
  const end = Math.max(scored, start - 1);
  return { start, end };
}

/** Championship placements from winners_bracket only (ignore losers_bracket p:1 toilet). */
export function finalRanksFromWinnersBracket(bracket: SleeperBracketRowRaw[]): Map<number, number> {
  const ranks = new Map<number, number>();
  for (const row of bracket) {
    if (row.p === undefined || row.p === null) {
      continue;
    }
    if (row.w !== undefined && row.w !== null) {
      ranks.set(row.w, row.p);
    }
    if (row.l !== undefined && row.l !== null) {
      ranks.set(row.l, row.p + 1);
    }
  }
  return ranks;
}

export function computeRegularSeasonRanks(rosters: SleeperRosterRaw[]): Map<number, number> {
  const scored = rosters.map((roster) => {
    const wins = roster.settings?.wins ?? 0;
    const losses = roster.settings?.losses ?? 0;
    const ties = roster.settings?.ties ?? 0;
    const pointsFor = combineFpts(roster.settings?.fpts, roster.settings?.fpts_decimal) ?? 0;
    return { rosterId: roster.roster_id, wins, losses, ties, pointsFor };
  });

  scored.sort((a, b) => {
    if (b.wins !== a.wins) {
      return b.wins - a.wins;
    }
    if (b.ties !== a.ties) {
      return b.ties - a.ties;
    }
    if (b.pointsFor !== a.pointsFor) {
      return b.pointsFor - a.pointsFor;
    }
    return a.rosterId - b.rosterId;
  });

  const ranks = new Map<number, number>();
  scored.forEach((row, index) => {
    ranks.set(row.rosterId, index + 1);
  });
  return ranks;
}

export function starterSlotLabels(rosterPositions: string[] | null | undefined): string[] {
  return (rosterPositions ?? []).filter((slot) => !NON_STARTER_ROSTER_SLOTS.has(slot));
}

export function resolveSleeperPlayerDisplay(
  playerId: string,
  players: SleeperPlayersMap
): { playerName: string; playerPosition: string } {
  const player = players[playerId];
  if (!player) {
    return { playerName: playerId, playerPosition: '' };
  }

  const fromParts = `${player.first_name ?? ''} ${player.last_name ?? ''}`.trim();
  const playerName = player.full_name?.trim() || fromParts || playerId;
  const playerPosition = player.position?.trim() || player.fantasy_positions?.[0]?.trim() || '';
  return { playerName, playerPosition };
}

/** Sleeper empty starter sentinel — UI renders as “Empty slot”. */
export const SLEEPER_EMPTY_STARTER_ID = '0';
export const EMPTY_LINEUP_PLAYER_NAME = '--none--';

function isSleeperEmptyStarterId(playerId: string | null | undefined): boolean {
  return (
    playerId === null ||
    playerId === undefined ||
    playerId === '' ||
    playerId === SLEEPER_EMPTY_STARTER_ID
  );
}

function slotsForMatchupRow(
  row: SleeperMatchupRowRaw,
  players: SleeperPlayersMap,
  rosterPositions: string[] | null | undefined
): ImportLineupSlotDto[] {
  const externalTeamId = String(row.roster_id);
  // Keep index alignment with roster_positions / starters_points (null/"0" = empty starter slot).
  const starters = row.starters ?? [];
  const starterSet = new Set(
    starters.filter(
      (id): id is string => typeof id === 'string' && id.length > 0 && !isSleeperEmptyStarterId(id)
    )
  );
  const playersPoints = row.players_points ?? {};
  const starterPoints = row.starters_points ?? [];
  const slotLabels = starterSlotLabels(rosterPositions);

  const slots: ImportLineupSlotDto[] = [];
  starters.forEach((playerId, index) => {
    const slot = slotLabels[index] ?? `S${index + 1}`;
    if (isSleeperEmptyStarterId(playerId)) {
      slots.push({
        externalTeamId,
        slot,
        playerId: SLEEPER_EMPTY_STARTER_ID,
        playerName: EMPTY_LINEUP_PLAYER_NAME,
        playerPosition: '',
        points: 0,
        status: 'starter',
      });
      return;
    }
    if (typeof playerId !== 'string') {
      return;
    }
    const { playerName, playerPosition } = resolveSleeperPlayerDisplay(playerId, players);
    slots.push({
      externalTeamId,
      slot,
      playerId,
      playerName,
      playerPosition,
      points: starterPoints[index] ?? playersPoints[playerId] ?? 0,
      status: 'starter',
    });
  });

  for (const playerId of row.players ?? []) {
    if (!playerId || isSleeperEmptyStarterId(playerId) || starterSet.has(playerId)) {
      continue;
    }
    const { playerName, playerPosition } = resolveSleeperPlayerDisplay(playerId, players);
    slots.push({
      externalTeamId,
      slot: 'BN',
      playerId,
      playerName,
      playerPosition,
      points: playersPoints[playerId] ?? 0,
      status: 'bench',
    });
  }

  return slots;
}

/**
 * Resolve a roster's Matchup score from a Sleeper matchup row.
 *
 * Prefer `points` unless `custom_points` is a non-zero commissioner override.
 * Sleeper sometimes emits `custom_points: 0` alongside a real `points` total
 * (observed on WYML 2025 week 16); treating that 0 as an override zeros the
 * archive score while lineup slot points stay correct.
 */
export function sleeperRosterMatchupPoints(row: {
  points?: number | null;
  custom_points?: number | null;
}): number {
  if (typeof row.custom_points === 'number' && row.custom_points !== 0) {
    return row.custom_points;
  }
  return row.points ?? 0;
}

export function pairMatchupRows(
  rows: SleeperMatchupRowRaw[],
  week: number,
  playoffWeekStart: number | undefined,
  players: SleeperPlayersMap = {},
  rosterPositions?: string[] | null
): ImportMatchupDto[] {
  const byMatchup = new Map<number, SleeperMatchupRowRaw[]>();
  for (const row of rows) {
    if (row.matchup_id === undefined || row.matchup_id === null) {
      continue;
    }
    const group = byMatchup.get(row.matchup_id) ?? [];
    group.push(row);
    byMatchup.set(row.matchup_id, group);
  }

  const matchups: ImportMatchupDto[] = [];
  for (const group of byMatchup.values()) {
    if (group.length !== 2) {
      continue;
    }
    const [first, second] = group.toSorted((a, b) => a.roster_id - b.roster_id);
    if (!first || !second) {
      continue;
    }
    const teamAScore = sleeperRosterMatchupPoints(first);
    const teamBScore = sleeperRosterMatchupPoints(second);
    let winnerExternalTeamId: string | null = null;
    if (teamAScore > teamBScore) {
      winnerExternalTeamId = String(first.roster_id);
    } else if (teamBScore > teamAScore) {
      winnerExternalTeamId = String(second.roster_id);
    }

    matchups.push({
      week,
      phase: inferMatchupPhase(week, playoffWeekStart),
      teamAExternalTeamId: String(first.roster_id),
      teamBExternalTeamId: String(second.roster_id),
      teamAScore,
      teamBScore,
      winnerExternalTeamId,
      slots: [
        ...slotsForMatchupRow(first, players, rosterPositions),
        ...slotsForMatchupRow(second, players, rosterPositions),
      ],
    });
  }

  return matchups;
}

export function buildSleeperSeasonImport(args: {
  league: SleeperLeagueRaw;
  users: SleeperUserRaw[];
  rosters: SleeperRosterRaw[];
  matchupsByWeek: Record<number, SleeperMatchupRowRaw[]>;
  winnersBracket: SleeperBracketRowRaw[];
  draftPicks: SleeperDraftPickRaw[];
  players?: SleeperPlayersMap;
}): ImportSeasonDto {
  const { league, users, rosters, matchupsByWeek, winnersBracket, draftPicks, players = {} } = args;
  const year = Number(league.season);
  if (!Number.isFinite(year)) {
    throw new Error(`Invalid Sleeper season year: ${league.season}`);
  }

  const usersById = new Map(users.map((user) => [user.user_id, user]));
  const regularRanks = computeRegularSeasonRanks(rosters);
  const playoffRanks = finalRanksFromWinnersBracket(winnersBracket);
  const playoffWeekStart = league.settings?.playoff_week_start;
  const status = seasonStatusFromSleeper(league.status);
  const seasonComplete = status === 'complete';

  const ownedRosters = rosters.flatMap((roster) => {
    if (!roster.owner_id) {
      return [];
    }
    return [{ roster, ownerId: roster.owner_id }];
  });
  const finalRanks = seasonComplete
    ? resolveFinalRanks(
        ownedRosters.map(({ roster }) => ({
          teamId: String(roster.roster_id),
          playoffRank: playoffRanks.get(roster.roster_id) ?? null,
          regularSeasonRank: regularRanks.get(roster.roster_id) ?? null,
        }))
      )
    : new Map<string, number>();

  const teams: ImportTeamDto[] = [];
  for (const { roster, ownerId } of ownedRosters) {
    const user = usersById.get(ownerId);
    const displayName = user?.display_name?.trim() || ownerId;
    const teamName = user?.metadata?.team_name?.trim() || displayName;
    const logo = sleeperAvatarUrl(user?.metadata?.avatar) ?? sleeperAvatarUrl(user?.avatar) ?? null;
    const externalTeamId = String(roster.roster_id);

    teams.push({
      externalTeamId,
      ownerDisplayName: displayName,
      ownerExternalId: ownerId,
      name: teamName,
      logoUrl: logo ?? '',
      logoPath: logo,
      moves: roster.settings?.total_moves ?? null,
      trades: null,
      regularSeasonRank: regularRanks.get(roster.roster_id) ?? null,
      regularSeasonWins: roster.settings?.wins ?? null,
      regularSeasonLosses: roster.settings?.losses ?? null,
      regularSeasonTies: roster.settings?.ties ?? null,
      pointsFor: combineFpts(roster.settings?.fpts, roster.settings?.fpts_decimal),
      pointsAgainst: combineFpts(
        roster.settings?.fpts_against,
        roster.settings?.fpts_against_decimal
      ),
      finalRank: seasonComplete ? (finalRanks.get(externalTeamId) ?? null) : null,
    });
  }

  const matchups: ImportMatchupDto[] = [];
  for (const [weekKey, rows] of Object.entries(matchupsByWeek)) {
    const week = Number(weekKey);
    matchups.push(
      ...pairMatchupRows(rows, week, playoffWeekStart, players, league.roster_positions)
    );
  }
  matchups.sort(
    (a, b) => a.week - b.week || a.teamAExternalTeamId.localeCompare(b.teamAExternalTeamId)
  );

  const picks: ImportDraftPickDto[] = [];
  for (const pick of draftPicks) {
    if (pick.roster_id === undefined || pick.roster_id === null || !pick.player_id) {
      continue;
    }
    const first = pick.metadata?.first_name ?? '';
    const last = pick.metadata?.last_name ?? '';
    const playerName = `${first} ${last}`.trim() || pick.player_id;
    picks.push({
      externalTeamId: String(pick.roster_id),
      round: pick.round,
      pickInRound: pick.draft_slot ?? pick.pick_no,
      pickOverall: pick.pick_no,
      playerId: pick.player_id,
      playerName,
      playerPosition: pick.metadata?.position ?? '',
    });
  }
  picks.sort((a, b) => a.pickOverall - b.pickOverall);

  return {
    year,
    provider: 'sleeper',
    externalSeasonId: league.league_id,
    status,
    teams,
    matchups,
    draftPicks: picks,
  };
}
