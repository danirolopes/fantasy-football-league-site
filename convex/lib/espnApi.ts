/**
 * Cookie-authenticated ESPN Fantasy football API (lm-api-reads).
 * Cookies are caller-supplied — never stored in Convex.
 */

import {
  positionLabelFromEspnDefaultId,
  type EspnCookies,
  type EspnLeagueSeasonRaw,
  type EspnPlayerInfo,
  type EspnScheduleRowRaw,
} from './espnImport';

export const ESPN_API_BASE = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl';

const DEFAULT_PROBE_START_YEAR = 2015;

export type EspnAuth = EspnCookies;

function cookieHeader(auth: EspnAuth): string {
  return `SWID=${auth.swid}; espn_s2=${auth.espnS2}`;
}

async function espnGetJson<T>(
  path: string,
  auth: EspnAuth,
  init?: { headers?: Record<string, string> }
): Promise<{ ok: true; status: number; body: T } | { ok: false; status: number }> {
  const response = await fetch(`${ESPN_API_BASE}${path}`, {
    headers: {
      Cookie: cookieHeader(auth),
      Accept: 'application/json',
      ...init?.headers,
    },
  });
  if (!response.ok) {
    return { ok: false, status: response.status };
  }
  const body = (await response.json()) as T;
  return { ok: true, status: response.status, body };
}

/** Season document with teams, schedule scores, draft. */
export async function fetchEspnSeasonBundle(
  espnLeagueId: string,
  year: number,
  auth: EspnAuth
): Promise<EspnLeagueSeasonRaw | null> {
  const path =
    `/seasons/${year}/segments/0/leagues/${espnLeagueId}` +
    `?view=mSettings&view=mTeam&view=mMatchupScore&view=mDraftDetail`;
  const result = await espnGetJson<EspnLeagueSeasonRaw>(path, auth);
  if (!result.ok) {
    if (result.status === 404) {
      return null;
    }
    throw new Error(`ESPN season ${year} fetch failed: HTTP ${result.status}`);
  }
  return result.body;
}

/**
 * Lightweight payload for completeness classification only
 * (`drafted` + decided schedule rows) — avoids mTeam logos/members.
 */
export async function fetchEspnSeasonCompleteness(
  espnLeagueId: string,
  year: number,
  auth: EspnAuth
): Promise<EspnLeagueSeasonRaw | null> {
  const path = `/seasons/${year}/segments/0/leagues/${espnLeagueId}?view=mDraftDetail&view=mMatchupScore`;
  const result = await espnGetJson<EspnLeagueSeasonRaw>(path, auth);
  if (!result.ok) {
    if (result.status === 404) {
      return null;
    }
    throw new Error(`ESPN season ${year} completeness fetch failed: HTTP ${result.status}`);
  }
  return result.body;
}

/**
 * Week schedule with lineup rosters (`rosterForCurrentScoringPeriod`).
 * Prefer over score-only views when importing lineups.
 */
export async function fetchEspnWeekMatchups(
  espnLeagueId: string,
  year: number,
  scoringPeriodId: number,
  auth: EspnAuth
): Promise<EspnScheduleRowRaw[]> {
  const path =
    `/seasons/${year}/segments/0/leagues/${espnLeagueId}` +
    `?view=mMatchup&scoringPeriodId=${scoringPeriodId}`;
  const result = await espnGetJson<{ schedule?: EspnScheduleRowRaw[] | null }>(path, auth);
  if (!result.ok) {
    if (result.status === 404) {
      return [];
    }
    throw new Error(`ESPN week ${scoringPeriodId} (${year}) fetch failed: HTTP ${result.status}`);
  }
  return result.body.schedule ?? [];
}

/** Probe years that return HTTP 200 for this league id. */
export async function discoverEspnSeasonYears(
  espnLeagueId: string,
  auth: EspnAuth,
  range?: { startYear?: number; endYear?: number }
): Promise<number[]> {
  const start = range?.startYear ?? DEFAULT_PROBE_START_YEAR;
  const end = range?.endYear ?? new Date().getUTCFullYear() + 1;
  const years: number[] = [];
  for (let year = start; year <= end; year += 1) {
    const path = `/seasons/${year}/segments/0/leagues/${espnLeagueId}?view=mSettings`;
    const result = await espnGetJson<unknown>(path, auth);
    if (result.ok) {
      years.push(year);
    }
  }
  return years;
}

/**
 * Discover reachable years via newest mSettings anchor + `status.previousSeasons`
 * (avoids probing every year from 2015 when the chain is present).
 * Falls back to a full probe if the anchor has no previousSeasons.
 */
export async function discoverEspnSeasonYearsFromAnchor(
  espnLeagueId: string,
  auth: EspnAuth,
  range?: { startYear?: number; endYear?: number }
): Promise<number[]> {
  const start = range?.startYear ?? DEFAULT_PROBE_START_YEAR;
  const end = range?.endYear ?? new Date().getUTCFullYear() + 1;

  let anchorYear: number | null = null;
  let previousSeasons: number[] = [];
  for (let year = end; year >= start; year -= 1) {
    const path = `/seasons/${year}/segments/0/leagues/${espnLeagueId}?view=mSettings`;
    const result = await espnGetJson<{
      status?: { previousSeasons?: number[] | null } | null;
    }>(path, auth);
    if (!result.ok) {
      continue;
    }
    anchorYear = year;
    previousSeasons = result.body.status?.previousSeasons ?? [];
    break;
  }

  if (anchorYear === null) {
    return [];
  }

  if (previousSeasons.length === 0) {
    return discoverEspnSeasonYears(espnLeagueId, auth, { startYear: start, endYear: end });
  }

  const years = new Set<number>([anchorYear, ...previousSeasons]);
  return [...years].filter((year) => year >= start && year <= end).toSorted((a, b) => a - b);
}

/**
 * Resolve draft player display names via kona_player_info filter.
 * Small batches only — avoid requesting the full player universe.
 */
export async function fetchEspnPlayerInfo(
  year: number,
  playerIds: number[],
  auth: EspnAuth
): Promise<Map<string, EspnPlayerInfo>> {
  const unique = [...new Set(playerIds.filter((id) => id > 0))];
  const out = new Map<string, EspnPlayerInfo>();
  const BATCH = 40;

  for (let i = 0; i < unique.length; i += BATCH) {
    const batch = unique.slice(i, i + BATCH);
    const filter = JSON.stringify({
      players: {
        filterIds: { value: batch },
        limit: batch.length,
        offset: 0,
      },
    });
    const path = `/seasons/${year}/players?scoringPeriodId=0&view=kona_player_info`;
    const result = await espnGetJson<{
      players?: Array<{
        id?: number;
        player?: {
          id?: number;
          fullName?: string | null;
          defaultPositionId?: number | null;
        } | null;
      }>;
    }>(path, auth, { headers: { 'x-fantasy-filter': filter } });

    if (!result.ok) {
      continue;
    }
    for (const entry of result.body.players ?? []) {
      const id = entry.player?.id ?? entry.id;
      if (id === null || id === undefined) {
        continue;
      }
      const fullName = entry.player?.fullName?.trim() || `Player ${id}`;
      out.set(String(id), {
        playerId: String(id),
        fullName,
        defaultPosition: positionLabelFromEspnDefaultId(entry.player?.defaultPositionId),
      });
    }
  }

  return out;
}

export { positionLabelFromEspnDefaultId };
