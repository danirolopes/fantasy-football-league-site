/**
 * Pure ESPN Fantasy API payloads → import DTOs (no Convex I/O).
 * Owner identity = ESPN member GUID (primaryOwner / members[].id).
 * Team logos stay as remote URLs until the import action materializes storage.
 */

import type { SeasonStatus } from './seasonStatus';
import type {
  ImportDraftPickDto,
  ImportLineupSlotDto,
  ImportMatchupDto,
  ImportSeasonDto,
  ImportTeamDto,
} from './sleeperImport';

export type EspnImportSeasonDto = Omit<ImportSeasonDto, 'provider'> & { provider: EspnProvider };

export type EspnProvider = 'espn';

export type EspnCookies = {
  swid: string;
  espnS2: string;
};

export type EspnMemberRaw = {
  id: string;
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
};

export type EspnTeamRecordOverall = {
  wins?: number;
  losses?: number;
  ties?: number;
  pointsFor?: number;
  pointsAgainst?: number;
};

export type EspnTeamRaw = {
  id: number;
  abbrev?: string | null;
  name?: string | null;
  logo?: string | null;
  primaryOwner?: string | null;
  owners?: string[] | null;
  playoffSeed?: number | null;
  rankCalculatedFinal?: number | null;
  record?: { overall?: EspnTeamRecordOverall | null } | null;
  transactionCounter?: {
    acquisitions?: number | null;
    trades?: number | null;
    moveToIr?: number | null;
  } | null;
};

export type EspnRosterEntryRaw = {
  lineupSlotId?: number | null;
  playerId?: number | null;
  playerPoolEntry?: {
    player?: {
      id?: number | null;
      fullName?: string | null;
      defaultPositionId?: number | null;
    } | null;
    appliedStatTotal?: number | null;
  } | null;
};

export type EspnRosterPeriodRaw = {
  entries?: EspnRosterEntryRaw[] | null;
};

export type EspnScheduleSideRaw = {
  teamId?: number | null;
  totalPoints?: number | null;
  rosterForCurrentScoringPeriod?: EspnRosterPeriodRaw | null;
};

export type EspnScheduleRowRaw = {
  id?: number;
  matchupPeriodId?: number | null;
  home?: EspnScheduleSideRaw | null;
  away?: EspnScheduleSideRaw | null;
  winner?: string | null;
  playoffTierType?: string | null;
};

/** week → externalTeamId → lineup slots for that Team in that week */
export type EspnLineupsByWeek = Map<number, Map<string, ImportLineupSlotDto[]>>;

export type EspnDraftPickRaw = {
  overallPickNumber?: number | null;
  roundId?: number | null;
  roundPickNumber?: number | null;
  teamId?: number | null;
  playerId?: number | null;
  lineupSlotId?: number | null;
  keeper?: boolean | null;
};

export type EspnDraftDetailRaw = {
  drafted?: boolean | null;
  inProgress?: boolean | null;
  picks?: EspnDraftPickRaw[] | null;
};

export type EspnLeagueSeasonRaw = {
  id?: number;
  seasonId?: number;
  draftDetail?: EspnDraftDetailRaw | null;
  members?: EspnMemberRaw[] | null;
  teams?: EspnTeamRaw[] | null;
  schedule?: EspnScheduleRowRaw[] | null;
  status?: {
    previousSeasons?: number[] | null;
    finalScoringPeriod?: number | null;
    latestScoringPeriod?: number | null;
  } | null;
};

export type EspnPlayerInfo = {
  playerId: string;
  fullName: string;
  defaultPosition: string;
};

/** Common ESPN lineupSlotId → archive slot label. */
export function espnLineupSlotLabel(slotId: number | null | undefined): string {
  switch (slotId) {
    case 0:
      return 'QB';
    case 1:
      return 'TQB';
    case 2:
      return 'RB';
    case 3:
      return 'RB/WR';
    case 4:
      return 'WR';
    case 5:
      return 'WR/TE';
    case 6:
      return 'TE';
    case 7:
      return 'OP';
    case 8:
      return 'DT';
    case 9:
      return 'DE';
    case 10:
      return 'LB';
    case 11:
      return 'DL';
    case 12:
      return 'CB';
    case 13:
      return 'S';
    case 14:
      return 'DB';
    case 15:
      return 'DP';
    case 16:
      return 'D/ST';
    case 17:
      return 'K';
    case 18:
      return 'P';
    case 19:
      return 'HC';
    case 20:
      return 'BN';
    case 21:
      return 'IR';
    case 23:
      return 'FLEX';
    default:
      return slotId === null || slotId === undefined ? 'UNK' : `S${slotId}`;
  }
}

/**
 * Rewrite legacy ESPN import fallbacks (`S10`, `S14`, …) to real slot labels.
 * Safe only for ESPN-stored slots — Sleeper uses `S{n}` for unknown index slots.
 */
export function resolveEspnStoredSlotLabel(stored: string): string {
  const match = /^S(\d+)$/.exec(stored);
  if (!match) {
    return stored;
  }
  const slotId = Number(match[1]);
  const label = espnLineupSlotLabel(slotId);
  return label === `S${slotId}` ? stored : label;
}

/** Common ESPN defaultPositionId → short label (best-effort). */
export function positionLabelFromEspnDefaultId(id: number | null | undefined): string {
  switch (id) {
    case 1:
      return 'QB';
    case 2:
      return 'RB';
    case 3:
      return 'WR';
    case 4:
      return 'TE';
    case 5:
      return 'K';
    case 7:
      return 'P';
    case 9:
      return 'DT';
    case 10:
      return 'DE';
    case 11:
      return 'LB';
    case 12:
      return 'CB';
    case 13:
      return 'S';
    case 14:
      return 'HC';
    case 16:
      return 'D/ST';
    default:
      return '';
  }
}

/**
 * ESPN D/ST playerIds are negative: `-16000 - proTeamId` (e.g. -16016 = Vikings).
 * @see https://github.com/cwendt94/espn-api/blob/master/espn_api/football/constant.py
 */
const ESPN_PRO_TEAM_ABBREV: Record<number, string> = {
  1: 'ATL',
  2: 'BUF',
  3: 'CHI',
  4: 'CIN',
  5: 'CLE',
  6: 'DAL',
  7: 'DEN',
  8: 'DET',
  9: 'GB',
  10: 'TEN',
  11: 'IND',
  12: 'KC',
  13: 'LV',
  14: 'LAR',
  15: 'MIA',
  16: 'MIN',
  17: 'NE',
  18: 'NO',
  19: 'NYG',
  20: 'NYJ',
  21: 'PHI',
  22: 'ARI',
  23: 'PIT',
  24: 'LAC',
  25: 'SF',
  26: 'SEA',
  27: 'TB',
  28: 'WSH',
  29: 'CAR',
  30: 'JAX',
  33: 'BAL',
  34: 'HOU',
};

/** True for real ESPN player/D/ST ids (D/ST are negative; 0 is empty). */
export function isEspnPlayerId(playerId: number | null | undefined): playerId is number {
  return typeof playerId === 'number' && playerId !== 0 && Number.isFinite(playerId);
}

/** Resolve D/ST display from negative ESPN fantasy id. */
export function espnDstDisplayName(playerId: number): string | null {
  if (playerId >= 0) {
    return null;
  }
  const proTeamId = Math.abs(playerId) - 16000;
  const abbrev = ESPN_PRO_TEAM_ABBREV[proTeamId];
  if (!abbrev) {
    return `D/ST ${playerId}`;
  }
  return `${abbrev} D/ST`;
}

export function resolveEspnPlayerDisplay(
  playerId: number,
  players: Map<string, EspnPlayerInfo> = new Map(),
  embeddedName?: string | null,
  embeddedPositionId?: number | null
): { playerName: string; playerPosition: string } {
  const key = String(playerId);
  const fromMap = players.get(key);
  if (fromMap && !fromMap.fullName.startsWith('Player ')) {
    return {
      playerName: fromMap.fullName,
      playerPosition: fromMap.defaultPosition || positionLabelFromEspnDefaultId(embeddedPositionId),
    };
  }
  const embedded = embeddedName?.trim();
  if (embedded) {
    return {
      playerName: embedded,
      playerPosition: positionLabelFromEspnDefaultId(embeddedPositionId),
    };
  }
  const dst = espnDstDisplayName(playerId);
  if (dst) {
    return { playerName: dst, playerPosition: 'D/ST' };
  }
  if (fromMap) {
    return {
      playerName: fromMap.fullName,
      playerPosition: fromMap.defaultPosition || positionLabelFromEspnDefaultId(embeddedPositionId),
    };
  }
  return {
    playerName: `Player ${playerId}`,
    playerPosition: positionLabelFromEspnDefaultId(embeddedPositionId),
  };
}

export function isEspnBenchSlot(slotId: number | null | undefined): boolean {
  return slotId === 20 || slotId === 21;
}

export function slotsFromEspnRosterSide(
  externalTeamId: string,
  side: EspnScheduleSideRaw | null | undefined,
  players: Map<string, EspnPlayerInfo> = new Map()
): ImportLineupSlotDto[] {
  const entries = side?.rosterForCurrentScoringPeriod?.entries ?? [];
  const slots: ImportLineupSlotDto[] = [];
  for (const entry of entries) {
    const player =
      entry.playerPoolEntry?.player ??
      (entry.playerId !== null && entry.playerId !== undefined
        ? { id: entry.playerId, fullName: null, defaultPositionId: null }
        : null);
    const playerIdNum = player?.id ?? entry.playerId;
    if (!isEspnPlayerId(playerIdNum)) {
      continue;
    }
    const slotId = entry.lineupSlotId ?? null;
    const { playerName, playerPosition } = resolveEspnPlayerDisplay(
      playerIdNum,
      players,
      player?.fullName,
      player?.defaultPositionId ?? (slotId === 16 ? 16 : null)
    );
    slots.push({
      externalTeamId,
      slot: espnLineupSlotLabel(slotId),
      playerId: String(playerIdNum),
      playerName,
      playerPosition: playerPosition || (slotId === 16 ? 'D/ST' : ''),
      points: entry.playerPoolEntry?.appliedStatTotal ?? 0,
      status: isEspnBenchSlot(slotId) ? 'bench' : 'starter',
    });
  }
  return slots;
}

/** Harvest player display info from a week schedule (for draft name backfill). */
export function harvestEspnPlayersFromSchedule(
  schedule: EspnScheduleRowRaw[],
  into: Map<string, EspnPlayerInfo> = new Map()
): Map<string, EspnPlayerInfo> {
  for (const row of schedule) {
    for (const side of [row.home, row.away]) {
      for (const entry of side?.rosterForCurrentScoringPeriod?.entries ?? []) {
        const player = entry.playerPoolEntry?.player;
        const id = player?.id ?? entry.playerId;
        if (!isEspnPlayerId(id)) {
          continue;
        }
        const key = String(id);
        const existing = into.get(key);
        if (
          existing &&
          !existing.fullName.startsWith('Player ') &&
          !existing.fullName.startsWith('D/ST ')
        ) {
          continue;
        }
        const embedded = player?.fullName?.trim();
        const dst = espnDstDisplayName(id);
        const fullName = embedded || dst;
        if (!fullName) {
          continue;
        }
        into.set(key, {
          playerId: key,
          fullName,
          defaultPosition:
            positionLabelFromEspnDefaultId(player?.defaultPositionId) || (dst ? 'D/ST' : ''),
        });
      }
    }
  }
  return into;
}

/** Normalize ESPN member GUID for joins (strip braces, lowercase). */
export function normalizeEspnMemberId(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.replace(/^\{|\}$/g, '').toLowerCase();
}

export function memberDisplayName(member: EspnMemberRaw | undefined, fallbackId: string): string {
  const display = member?.displayName?.trim();
  if (display) {
    return display;
  }
  const first = member?.firstName?.trim() ?? '';
  const last = member?.lastName?.trim() ?? '';
  const combined = `${first} ${last}`.trim();
  return combined || fallbackId;
}

export function isEspnSeasonComplete(league: EspnLeagueSeasonRaw): boolean {
  if (league.draftDetail?.drafted !== true) {
    return false;
  }
  const schedule = league.schedule ?? [];
  if (schedule.length === 0) {
    return false;
  }
  const decided = schedule.filter((row) => {
    const winner = row.winner?.toUpperCase();
    return winner === 'HOME' || winner === 'AWAY' || winner === 'TIE';
  });
  // Require every scheduled game decided (history import only).
  return decided.length === schedule.length;
}

export function inferEspnMatchupPhase(
  playoffTierType: string | null | undefined
): 'regular' | 'playoff' {
  if (!playoffTierType || playoffTierType === 'NONE') {
    return 'regular';
  }
  // Winners bracket (and consolation) count as playoff for archive browsing.
  return 'playoff';
}

export function winnerExternalTeamIdFromEspnRow(row: EspnScheduleRowRaw): string | null {
  const winner = row.winner?.toUpperCase();
  if (winner === 'HOME' && row.home?.teamId !== null && row.home?.teamId !== undefined) {
    return String(row.home.teamId);
  }
  if (winner === 'AWAY' && row.away?.teamId !== null && row.away?.teamId !== undefined) {
    return String(row.away.teamId);
  }
  return null;
}

export function computeEspnRegularSeasonRanks(teams: EspnTeamRaw[]): Map<number, number> {
  const sorted = [...teams].toSorted((a, b) => {
    const aO = a.record?.overall;
    const bO = b.record?.overall;
    const aWins = aO?.wins ?? 0;
    const bWins = bO?.wins ?? 0;
    if (bWins !== aWins) {
      return bWins - aWins;
    }
    const aPf = aO?.pointsFor ?? 0;
    const bPf = bO?.pointsFor ?? 0;
    if (bPf !== aPf) {
      return bPf - aPf;
    }
    return a.id - b.id;
  });
  const ranks = new Map<number, number>();
  sorted.forEach((team, index) => {
    ranks.set(team.id, index + 1);
  });
  return ranks;
}

export function externalSeasonIdForEspn(espnLeagueId: string, year: number): string {
  return `${espnLeagueId}:${year}`;
}

/** Build matchup DTOs for one week from mMatchup (includes lineup slots). */
export function matchupsFromEspnWeekSchedule(
  schedule: EspnScheduleRowRaw[],
  week: number,
  players: Map<string, EspnPlayerInfo> = new Map()
): ImportMatchupDto[] {
  const matchups: ImportMatchupDto[] = [];
  for (const row of schedule) {
    if (
      row.matchupPeriodId !== null &&
      row.matchupPeriodId !== undefined &&
      row.matchupPeriodId !== week
    ) {
      continue;
    }
    const homeId = row.home?.teamId;
    const awayId = row.away?.teamId;
    if (homeId === null || homeId === undefined || awayId === null || awayId === undefined) {
      continue;
    }
    const teamAExternalTeamId = String(Math.min(homeId, awayId));
    const teamBExternalTeamId = String(Math.max(homeId, awayId));
    const homeIsA = String(homeId) === teamAExternalTeamId;
    const teamAScore = (homeIsA ? row.home?.totalPoints : row.away?.totalPoints) ?? 0;
    const teamBScore = (homeIsA ? row.away?.totalPoints : row.home?.totalPoints) ?? 0;

    matchups.push({
      week: row.matchupPeriodId ?? week,
      phase: inferEspnMatchupPhase(row.playoffTierType),
      teamAExternalTeamId,
      teamBExternalTeamId,
      teamAScore,
      teamBScore,
      winnerExternalTeamId: winnerExternalTeamIdFromEspnRow(row),
      slots: [
        ...slotsFromEspnRosterSide(String(homeId), row.home, players),
        ...slotsFromEspnRosterSide(String(awayId), row.away, players),
      ],
    });
  }
  matchups.sort((a, b) => a.teamAExternalTeamId.localeCompare(b.teamAExternalTeamId));
  return matchups;
}

export function weeksFromEspnSchedule(schedule: EspnScheduleRowRaw[] | null | undefined): number[] {
  const weeks = new Set<number>();
  for (const row of schedule ?? []) {
    if (row.matchupPeriodId !== null && row.matchupPeriodId !== undefined) {
      weeks.add(row.matchupPeriodId);
    }
  }
  return [...weeks].toSorted((a, b) => a - b);
}

export function buildEspnSeasonImport(args: {
  espnLeagueId: string;
  league: EspnLeagueSeasonRaw;
  players?: Map<string, EspnPlayerInfo>;
  lineupsByWeek?: EspnLineupsByWeek;
  /** When true, skip drafted/decided gate (caller already verified on a fuller payload). */
  skipCompletenessCheck?: boolean;
}): EspnImportSeasonDto {
  const {
    espnLeagueId,
    league,
    players = new Map(),
    lineupsByWeek = new Map(),
    skipCompletenessCheck = false,
  } = args;
  const year = league.seasonId;
  if (year === undefined || !Number.isFinite(year)) {
    throw new Error('Invalid ESPN seasonId');
  }
  if (!skipCompletenessCheck && !isEspnSeasonComplete(league)) {
    throw new Error(`ESPN season ${year} is not complete (drafted + decided matchups required)`);
  }

  const membersById = new Map<string, EspnMemberRaw>();
  for (const member of league.members ?? []) {
    const id = normalizeEspnMemberId(member.id);
    if (id) {
      membersById.set(id, member);
    }
  }

  const teamsRaw = league.teams ?? [];
  const regularRanks = computeEspnRegularSeasonRanks(teamsRaw);

  const teams: ImportTeamDto[] = [];
  for (const team of teamsRaw) {
    const ownerRaw = team.primaryOwner ?? team.owners?.[0] ?? null;
    const ownerExternalId = normalizeEspnMemberId(ownerRaw);
    if (!ownerExternalId) {
      continue;
    }
    const member = membersById.get(ownerExternalId);
    const ownerDisplayName = memberDisplayName(member, ownerExternalId);
    const logo = team.logo?.trim() || '';
    const overall = team.record?.overall;
    const finalRank =
      typeof team.rankCalculatedFinal === 'number' && team.rankCalculatedFinal > 0
        ? team.rankCalculatedFinal
        : null;

    teams.push({
      externalTeamId: String(team.id),
      ownerDisplayName,
      ownerExternalId,
      name: team.name?.trim() || team.abbrev?.trim() || ownerDisplayName,
      logoUrl: logo,
      logoPath: logo || null,
      moves: team.transactionCounter?.acquisitions ?? null,
      trades: team.transactionCounter?.trades ?? null,
      regularSeasonRank: regularRanks.get(team.id) ?? null,
      regularSeasonWins: overall?.wins ?? null,
      regularSeasonLosses: overall?.losses ?? null,
      regularSeasonTies: overall?.ties ?? null,
      pointsFor: overall?.pointsFor ?? null,
      pointsAgainst: overall?.pointsAgainst ?? null,
      finalRank,
    });
  }

  const matchups: ImportMatchupDto[] = [];
  for (const row of league.schedule ?? []) {
    const week = row.matchupPeriodId;
    const homeId = row.home?.teamId;
    const awayId = row.away?.teamId;
    if (
      week === null ||
      week === undefined ||
      homeId === null ||
      homeId === undefined ||
      awayId === null ||
      awayId === undefined
    ) {
      continue;
    }
    const teamAExternalTeamId = String(Math.min(homeId, awayId));
    const teamBExternalTeamId = String(Math.max(homeId, awayId));
    const homeIsA = String(homeId) === teamAExternalTeamId;
    const teamAScore = (homeIsA ? row.home?.totalPoints : row.away?.totalPoints) ?? 0;
    const teamBScore = (homeIsA ? row.away?.totalPoints : row.home?.totalPoints) ?? 0;

    const weekLineups = lineupsByWeek.get(week);
    const slots = [
      ...(weekLineups?.get(teamAExternalTeamId) ?? []),
      ...(weekLineups?.get(teamBExternalTeamId) ?? []),
    ];

    matchups.push({
      week,
      phase: inferEspnMatchupPhase(row.playoffTierType),
      teamAExternalTeamId,
      teamBExternalTeamId,
      teamAScore,
      teamBScore,
      winnerExternalTeamId: winnerExternalTeamIdFromEspnRow(row),
      slots,
    });
  }
  matchups.sort(
    (a, b) => a.week - b.week || a.teamAExternalTeamId.localeCompare(b.teamAExternalTeamId)
  );

  const draftPicks: ImportDraftPickDto[] = [];
  for (const pick of league.draftDetail?.picks ?? []) {
    if (pick.teamId === null || pick.teamId === undefined || !isEspnPlayerId(pick.playerId)) {
      continue;
    }
    const playerIdNum = pick.playerId;
    const { playerName, playerPosition } = resolveEspnPlayerDisplay(
      playerIdNum,
      players,
      null,
      pick.lineupSlotId === 16 ? 16 : null
    );
    draftPicks.push({
      externalTeamId: String(pick.teamId),
      round: pick.roundId ?? 0,
      pickInRound: pick.roundPickNumber ?? pick.overallPickNumber ?? 0,
      pickOverall: pick.overallPickNumber ?? 0,
      playerId: String(playerIdNum),
      playerName,
      playerPosition: playerPosition || (pick.lineupSlotId === 16 ? 'D/ST' : ''),
    });
  }
  draftPicks.sort((a, b) => a.pickOverall - b.pickOverall);

  const status: SeasonStatus = 'complete';

  return {
    year,
    provider: 'espn',
    externalSeasonId: externalSeasonIdForEspn(espnLeagueId, year),
    status,
    teams,
    matchups,
    draftPicks,
  };
}

// Re-export DTO types for callers that only import espnImport.
export type { ImportDraftPickDto, ImportMatchupDto, ImportSeasonDto, ImportTeamDto };
