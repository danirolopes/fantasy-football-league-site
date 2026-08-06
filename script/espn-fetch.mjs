/**
 * ESPN Fantasy HTTP helpers for the Node import CLI (not used by Convex actions).
 */

export const ESPN_API_BASE = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl';

function cookieHeader(auth) {
  return `SWID=${auth.swid}; espn_s2=${auth.espnS2}`;
}

async function espnGetJson(path, auth, init) {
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
  return { ok: true, status: response.status, body: await response.json() };
}

export async function fetchEspnSeasonBundle(espnLeagueId, year, auth) {
  const path =
    `/seasons/${year}/segments/0/leagues/${espnLeagueId}` +
    `?view=mSettings&view=mTeam&view=mMatchupScore&view=mDraftDetail`;
  const result = await espnGetJson(path, auth);
  if (!result.ok) {
    if (result.status === 404) {
      return null;
    }
    throw new Error(`ESPN season ${year} fetch failed: HTTP ${result.status}`);
  }
  return result.body;
}

export async function fetchEspnWeekMatchups(espnLeagueId, year, scoringPeriodId, auth) {
  const path =
    `/seasons/${year}/segments/0/leagues/${espnLeagueId}` +
    `?view=mMatchup&scoringPeriodId=${scoringPeriodId}`;
  const result = await espnGetJson(path, auth);
  if (!result.ok) {
    if (result.status === 404) {
      return [];
    }
    throw new Error(`ESPN week ${scoringPeriodId} (${year}) fetch failed: HTTP ${result.status}`);
  }
  return result.body.schedule ?? [];
}

function positionLabelFromEspnDefaultId(id) {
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
    case 16:
      return 'D/ST';
    default:
      return '';
  }
}

/** Small-batch kona_player_info for draft name backfill. */
export async function fetchEspnPlayerInfo(year, playerIds, auth) {
  const unique = [...new Set(playerIds.filter((id) => id > 0))];
  const out = new Map();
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
    const result = await espnGetJson(path, auth, { headers: { 'x-fantasy-filter': filter } });
    if (!result.ok) {
      continue;
    }
    for (const entry of result.body.players ?? []) {
      const id = entry.player?.id ?? entry.id;
      if (id === null || id === undefined) {
        continue;
      }
      out.set(String(id), {
        playerId: String(id),
        fullName: entry.player?.fullName?.trim() || `Player ${id}`,
        defaultPosition: positionLabelFromEspnDefaultId(entry.player?.defaultPositionId),
      });
    }
  }
  return out;
}
