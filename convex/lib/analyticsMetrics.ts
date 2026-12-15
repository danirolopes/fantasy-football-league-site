/**
 * Pure analytics aggregations for Fantasy HoF record boards (ADR 0006).
 * Matchup universe: completed regular + playoff H2H — see matchupOutcome.ts.
 */

import {
  isCompletedMatchup,
  matchupOutcome,
  type MatchupOutcomeSide,
  type MatchupSides,
} from './matchupOutcome';

export { isCompletedMatchup, matchupOutcome };
export type { MatchupOutcomeSide as MatchupOutcome, MatchupSides };

export type AnalyticsProvider = 'nfl_fantasy' | 'sleeper' | 'espn';

export type AnalyticsTeam = {
  id: string;
  seasonId: string;
  ownerId: string;
  name: string;
  logoPath: string | null;
  finalRank: number | null;
  pointsFor: number | null;
};

export type AnalyticsSeason = {
  id: string;
  year: number;
  provider: AnalyticsProvider;
};

export type AnalyticsMatchup = MatchupSides & {
  id: string;
  seasonId: string;
  week: number;
  phase: 'regular' | 'playoff';
};

export type AnalyticsOwner = {
  id: string;
  displayName: string;
};

export type RecordLine = {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  gamesPlayed: number;
};

export type OwnerStanding = RecordLine & {
  ownerId: string;
  displayName: string;
  seasonsPlayed: number;
  winPct: number;
};

export type PlacementStanding = {
  ownerId: string;
  displayName: string;
  /** Decayed: 5% less per year before the latest Season. */
  placementPoints: number;
  rawPlacementPoints: number;
  championships: number;
  seconds: number;
  lasts: number;
  playoffs: number;
  seasonsPlayed: number;
};

export type ScoreRow = {
  matchupId: string;
  seasonYear: number;
  week: number;
  phase: 'regular' | 'playoff';
  ownerId: string;
  displayName: string;
  teamName: string;
  score: number;
  opponentScore: number;
};

export type MarginRow = {
  matchupId: string;
  seasonYear: number;
  week: number;
  phase: 'regular' | 'playoff';
  winnerOwnerId: string;
  winnerDisplayName: string;
  loserOwnerId: string;
  loserDisplayName: string;
  margin: number;
  winnerScore: number;
  loserScore: number;
};

export type CampaignRow = {
  ownerId: string;
  displayName: string;
  teamName: string;
  seasonYear: number;
  provider: AnalyticsProvider;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  luck: number;
  /** Sum of weekly expected wins for this Season’s completed weeks. */
  expectedWins: number;
};

export type RivalryRow = RecordLine & {
  ownerAId: string;
  ownerADisplayName: string;
  ownerBId: string;
  ownerBDisplayName: string;
  winPct: number;
};

/** One Owner’s H2H series vs a single opponent (from that Owner’s perspective). */
export type OwnerH2HSeries = {
  opponentOwnerId: string;
  opponentDisplayName: string;
  wins: number;
  losses: number;
  ties: number;
  gamesPlayed: number;
  winPct: number;
};

export type OwnerRivalHighlights = {
  /** Lowest series win% against (Biggest nemesis / Maior algoz). */
  algoz: OwnerH2HSeries | null;
  /** Highest series win% against (Biggest punching bag / Maior freguês). */
  fregues: OwnerH2HSeries | null;
};

/** Minimum completed H2H games before a series can be a career rival highlight. */
export const OWNER_RIVAL_MIN_GAMES = 3;

export type OwnerCareerSeason = {
  year: number;
  provider: AnalyticsProvider;
  teamName: string;
  logoPath: string | null;
  finalRank: number | null;
  /** Number of Teams in this Season (league size). */
  teamCount: number;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  pointsAgainst: number;
  luck: number;
  /** Sum of weekly expected wins for this Season’s completed weeks. */
  expectedWins: number;
  placementPoints: number;
};

/** One year on the placement chart, including gaps when the Owner sat out. */
export type OwnerPlacementPoint = {
  year: number;
  finalRank: number | null;
  teamCount: number;
  /** False when the Owner had no Team in this league year. */
  played: boolean;
};

export type OwnerCareer = {
  ownerId: string;
  displayName: string;
  career: RecordLine & { winPct: number; seasonsPlayed: number; placementPoints: number };
  seasons: OwnerCareerSeason[];
  /** First→last played year, with empty years filled for discontinuous careers. */
  placementTimeline: OwnerPlacementPoint[];
  rivalHighlights: OwnerRivalHighlights;
};

/** Fibonacci placement points for final ranks 1–10; else 0. */
export const FIBONACCI_PLACEMENT_POINTS = [55, 34, 21, 13, 8, 5, 3, 2, 1, 1] as const;

/** Finishing last in a Season (rank === Team count) scores this instead of the Fibonacci scale. */
export const LAST_PLACE_POINTS = -15;

export function isLastPlace(finalRank: number | null | undefined, teamCount: number): boolean {
  return finalRank !== null && finalRank !== undefined && teamCount > 1 && finalRank === teamCount;
}

/** Bonus on top of the placement scale for reaching the winners bracket. */
export const PLAYOFF_APPEARANCE_POINTS = 10;

/**
 * Teams that played in the winners bracket of one Season. Walks back from the champion's
 * last playoff game: each week, every Team still alive in the bracket adds that week's
 * opponent. Consolation games (even ones mixing eliminated playoff Teams with non-playoff
 * Teams) never reach an alive Team, so they're ignored. Empty until a champion exists.
 */
export function playoffTeamIds(
  seasonTeams: Pick<AnalyticsTeam, 'id' | 'finalRank'>[],
  seasonMatchups: Pick<AnalyticsMatchup, 'week' | 'phase' | 'teamAId' | 'teamBId'>[]
): Set<string> {
  const champion = seasonTeams.find((team) => team.finalRank === 1);
  const playoff = seasonMatchups.filter((m) => m.phase === 'playoff');
  if (!champion || playoff.length === 0) {
    return new Set();
  }
  const championWeeks = playoff
    .filter((m) => m.teamAId === champion.id || m.teamBId === champion.id)
    .map((m) => m.week);
  if (championWeeks.length === 0) {
    return new Set();
  }
  const finalWeek = Math.max(...championWeeks);
  const weeks = [...new Set(playoff.map((m) => m.week))]
    .filter((week) => week <= finalWeek)
    .toSorted((a, b) => b - a);
  const alive = new Set([champion.id]);
  for (const week of weeks) {
    const opponents: string[] = [];
    for (const m of playoff) {
      if (m.week !== week) {
        continue;
      }
      if (alive.has(m.teamAId)) {
        opponents.push(m.teamBId);
      } else if (alive.has(m.teamBId)) {
        opponents.push(m.teamAId);
      }
    }
    for (const id of opponents) {
      alive.add(id);
    }
  }
  return alive;
}

export function placementPointsForRank(
  finalRank: number | null | undefined,
  teamCount: number
): number {
  if (finalRank === null || finalRank === undefined || finalRank < 1) {
    return 0;
  }
  if (isLastPlace(finalRank, teamCount)) {
    return LAST_PLACE_POINTS;
  }
  return FIBONACCI_PLACEMENT_POINTS[finalRank - 1] ?? 0;
}

export function winPct(wins: number, losses: number, ties: number): number {
  const gp = wins + losses + ties;
  if (gp === 0) {
    return 0;
  }
  return (wins + 0.5 * ties) / gp;
}

function emptyLine(): RecordLine {
  return { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0, gamesPlayed: 0 };
}

function applyTeamSide(
  line: RecordLine,
  ownScore: number,
  oppScore: number,
  outcome: 'win' | 'loss' | 'tie'
): void {
  line.gamesPlayed += 1;
  line.pointsFor += ownScore;
  line.pointsAgainst += oppScore;
  if (outcome === 'win') {
    line.wins += 1;
  } else if (outcome === 'loss') {
    line.losses += 1;
  } else {
    line.ties += 1;
  }
}

export function filterSeasonsByProvider(
  seasons: AnalyticsSeason[],
  provider: AnalyticsProvider | 'all'
): AnalyticsSeason[] {
  if (provider === 'all') {
    return seasons;
  }
  return seasons.filter((season) => season.provider === provider);
}

function teamOwnerMap(teams: AnalyticsTeam[]): Map<string, string> {
  return new Map(teams.map((team) => [team.id, team.ownerId]));
}

function ownerNameMap(owners: AnalyticsOwner[]): Map<string, string> {
  return new Map(owners.map((owner) => [owner.id, owner.displayName]));
}

/** Weekly expected wins: share of other Teams outscored that week. */
export function weeklyExpectedWins(
  teamScores: Array<{ teamId: string; score: number }>
): Map<string, number> {
  const expected = new Map<string, number>();
  const n = teamScores.length;
  if (n <= 1) {
    for (const row of teamScores) {
      expected.set(row.teamId, 0);
    }
    return expected;
  }
  for (const row of teamScores) {
    const outscored = teamScores.filter(
      (other) => other.teamId !== row.teamId && other.score < row.score
    ).length;
    expected.set(row.teamId, outscored / (n - 1));
  }
  return expected;
}

function seasonWeekScores(
  matchups: AnalyticsMatchup[]
): Map<number, Array<{ teamId: string; score: number }>> {
  const byWeek = new Map<number, Map<string, number>>();
  for (const matchup of matchups) {
    if (!isCompletedMatchup(matchup)) {
      continue;
    }
    let weekMap = byWeek.get(matchup.week);
    if (!weekMap) {
      weekMap = new Map();
      byWeek.set(matchup.week, weekMap);
    }
    weekMap.set(matchup.teamAId, matchup.teamAScore!);
    weekMap.set(matchup.teamBId, matchup.teamBScore!);
  }
  const out = new Map<number, Array<{ teamId: string; score: number }>>();
  for (const [week, scores] of byWeek) {
    out.set(
      week,
      [...scores.entries()].map(([teamId, score]) => ({ teamId, score }))
    );
  }
  return out;
}

/**
 * Luck = actual H2H wins − expected wins.
 * Expected wins sum weekly all-play shares (Teams outscored / opponents that week).
 * Totals are for that Season’s completed week count (season-length native).
 */
export function campaignLuck(
  teamId: string,
  matchups: AnalyticsMatchup[]
): { actualWins: number; expectedWins: number; luck: number } {
  let actualWins = 0;
  let expectedWins = 0;
  const weekScores = seasonWeekScores(matchups);
  for (const [, scores] of weekScores) {
    const expected = weeklyExpectedWins(scores);
    expectedWins += expected.get(teamId) ?? 0;
  }
  for (const matchup of matchups) {
    const outcome = matchupOutcome(matchup);
    if (!outcome) {
      continue;
    }
    if (outcome === 'a' && matchup.teamAId === teamId) {
      actualWins += 1;
    } else if (outcome === 'b' && matchup.teamBId === teamId) {
      actualWins += 1;
    }
  }
  return { actualWins, expectedWins, luck: actualWins - expectedWins };
}

export function teamRecordFromMatchups(teamId: string, matchups: AnalyticsMatchup[]): RecordLine {
  const line = emptyLine();
  for (const matchup of matchups) {
    const outcome = matchupOutcome(matchup);
    if (!outcome) {
      continue;
    }
    if (matchup.teamAId === teamId) {
      const result = outcome === 'tie' ? 'tie' : outcome === 'a' ? 'win' : 'loss';
      applyTeamSide(line, matchup.teamAScore!, matchup.teamBScore!, result);
    } else if (matchup.teamBId === teamId) {
      const result = outcome === 'tie' ? 'tie' : outcome === 'b' ? 'win' : 'loss';
      applyTeamSide(line, matchup.teamBScore!, matchup.teamAScore!, result);
    }
  }
  return line;
}

/** Placement points: each Season's points lose 5% per year before the as-of year. */
export const PLACEMENT_DECAY_PER_YEAR = 0.05;

export function placementSeasonWeight(seasonYear: number, asOfYear: number): number {
  return (1 - PLACEMENT_DECAY_PER_YEAR) ** Math.max(0, asOfYear - seasonYear);
}

export function computeAllTimeStandings(input: {
  owners: AnalyticsOwner[];
  teams: AnalyticsTeam[];
  matchups: AnalyticsMatchup[];
  seasons: AnalyticsSeason[];
}): OwnerStanding[] {
  const seasonIds = new Set(input.seasons.map((s) => s.id));
  const teams = input.teams.filter((t) => seasonIds.has(t.seasonId));
  const matchups = input.matchups.filter((m) => seasonIds.has(m.seasonId));
  const teamToOwner = teamOwnerMap(teams);
  const names = ownerNameMap(input.owners);
  const byOwner = new Map<string, RecordLine & { seasonIds: Set<string> }>();

  for (const owner of input.owners) {
    byOwner.set(owner.id, { ...emptyLine(), seasonIds: new Set() });
  }

  for (const team of teams) {
    const bucket = byOwner.get(team.ownerId);
    if (bucket) {
      bucket.seasonIds.add(team.seasonId);
    }
  }

  for (const matchup of matchups) {
    const outcome = matchupOutcome(matchup);
    if (!outcome) {
      continue;
    }
    const ownerA = teamToOwner.get(matchup.teamAId);
    const ownerB = teamToOwner.get(matchup.teamBId);
    if (!ownerA || !ownerB) {
      continue;
    }
    const lineA = byOwner.get(ownerA);
    const lineB = byOwner.get(ownerB);
    if (!lineA || !lineB) {
      continue;
    }
    if (outcome === 'tie') {
      applyTeamSide(lineA, matchup.teamAScore!, matchup.teamBScore!, 'tie');
      applyTeamSide(lineB, matchup.teamBScore!, matchup.teamAScore!, 'tie');
    } else if (outcome === 'a') {
      applyTeamSide(lineA, matchup.teamAScore!, matchup.teamBScore!, 'win');
      applyTeamSide(lineB, matchup.teamBScore!, matchup.teamAScore!, 'loss');
    } else {
      applyTeamSide(lineA, matchup.teamAScore!, matchup.teamBScore!, 'loss');
      applyTeamSide(lineB, matchup.teamBScore!, matchup.teamAScore!, 'win');
    }
  }

  return [...byOwner.entries()]
    .map(([ownerId, line]) => ({
      ownerId,
      displayName: names.get(ownerId) ?? 'Unknown',
      wins: line.wins,
      losses: line.losses,
      ties: line.ties,
      pointsFor: line.pointsFor,
      pointsAgainst: line.pointsAgainst,
      gamesPlayed: line.gamesPlayed,
      seasonsPlayed: line.seasonIds.size,
      winPct: winPct(line.wins, line.losses, line.ties),
    }))
    .filter((row) => row.gamesPlayed > 0 || row.seasonsPlayed > 0)
    .toSorted((a, b) => {
      if (b.winPct !== a.winPct) {
        return b.winPct - a.winPct;
      }
      if (b.wins !== a.wins) {
        return b.wins - a.wins;
      }
      return b.pointsFor - a.pointsFor;
    });
}

export function computePlacementStandings(input: {
  owners: AnalyticsOwner[];
  teams: AnalyticsTeam[];
  matchups: AnalyticsMatchup[];
  seasons: AnalyticsSeason[];
  /** Year the decay is measured from; defaults to the latest Season year. */
  asOfYear?: number;
}): PlacementStanding[] {
  const seasonIds = new Set(input.seasons.map((s) => s.id));
  const seasonYear = new Map(input.seasons.map((s) => [s.id, s.year]));
  const asOfYear = input.asOfYear ?? Math.max(...input.seasons.map((s) => s.year));
  const teams = input.teams.filter((t) => seasonIds.has(t.seasonId));
  const names = ownerNameMap(input.owners);
  const teamCountBySeason = new Map<string, number>();
  for (const team of teams) {
    teamCountBySeason.set(team.seasonId, (teamCountBySeason.get(team.seasonId) ?? 0) + 1);
  }
  const playoffTeams = playoffTeamsBySeason(teams, input.matchups, seasonIds);
  const byOwner = new Map<
    string,
    {
      placementPoints: number;
      rawPlacementPoints: number;
      championships: number;
      seconds: number;
      lasts: number;
      playoffs: number;
      seasonsPlayed: number;
    }
  >();

  for (const owner of input.owners) {
    byOwner.set(owner.id, {
      placementPoints: 0,
      rawPlacementPoints: 0,
      championships: 0,
      seconds: 0,
      lasts: 0,
      playoffs: 0,
      seasonsPlayed: 0,
    });
  }

  for (const team of teams) {
    const bucket = byOwner.get(team.ownerId);
    if (!bucket) {
      continue;
    }
    bucket.seasonsPlayed += 1;
    if (team.finalRank === null || team.finalRank === undefined) {
      continue;
    }
    const teamCount = teamCountBySeason.get(team.seasonId) ?? 0;
    const madePlayoffs = playoffTeams.has(team.id);
    if (madePlayoffs) {
      bucket.playoffs += 1;
    }
    const points =
      placementPointsForRank(team.finalRank, teamCount) +
      (madePlayoffs ? PLAYOFF_APPEARANCE_POINTS : 0);
    bucket.rawPlacementPoints += points;
    bucket.placementPoints +=
      points * placementSeasonWeight(seasonYear.get(team.seasonId) ?? asOfYear, asOfYear);
    if (team.finalRank === 1) {
      bucket.championships += 1;
    } else if (team.finalRank === 2) {
      bucket.seconds += 1;
    }
    if (isLastPlace(team.finalRank, teamCount)) {
      bucket.lasts += 1;
    }
  }

  return [...byOwner.entries()]
    .map(([ownerId, row]) => ({
      ownerId,
      displayName: names.get(ownerId) ?? 'Unknown',
      ...row,
    }))
    .filter((row) => row.seasonsPlayed > 0)
    .toSorted((a, b) => {
      if (b.placementPoints !== a.placementPoints) {
        return b.placementPoints - a.placementPoints;
      }
      if (b.championships !== a.championships) {
        return b.championships - a.championships;
      }
      return b.seconds - a.seconds;
    });
}

function playoffTeamsBySeason(
  teams: AnalyticsTeam[],
  matchups: AnalyticsMatchup[],
  seasonIds: Set<string>
): Set<string> {
  const result = new Set<string>();
  for (const seasonId of seasonIds) {
    const ids = playoffTeamIds(
      teams.filter((t) => t.seasonId === seasonId),
      matchups.filter((m) => m.seasonId === seasonId)
    );
    for (const id of ids) {
      result.add(id);
    }
  }
  return result;
}

export type PlacementSnapshot = {
  year: number;
  championOwnerId: string | null;
  rows: Array<{ ownerId: string; rank: number; placementPoints: number }>;
};

/**
 * Placement standings as they stood after each Season year (decay measured from that year),
 * ranked within `ownerIds` — the data behind the placement rank race chart.
 */
export function computePlacementStandingsHistory(
  input: {
    owners: AnalyticsOwner[];
    teams: AnalyticsTeam[];
    matchups: AnalyticsMatchup[];
    seasons: AnalyticsSeason[];
  },
  ownerIds: Set<string>
): PlacementSnapshot[] {
  const years = [...new Set(input.seasons.map((s) => s.year))].toSorted((a, b) => a - b);
  return years.map((year) => {
    const seasons = input.seasons.filter((s) => s.year <= year);
    const seasonIdsThisYear = new Set(
      input.seasons.filter((s) => s.year === year).map((s) => s.id)
    );
    const champion = input.teams.find(
      (t) => seasonIdsThisYear.has(t.seasonId) && t.finalRank === 1
    );
    const rows = filterByOwnerId(
      computePlacementStandings({ ...input, seasons, asOfYear: year }),
      ownerIds
    ).map((row, index) => ({
      ownerId: row.ownerId,
      rank: index + 1,
      placementPoints: row.placementPoints,
    }));
    return { year, championOwnerId: champion?.ownerId ?? null, rows };
  });
}

export function computeTopScores(
  input: {
    owners: AnalyticsOwner[];
    teams: AnalyticsTeam[];
    matchups: AnalyticsMatchup[];
    seasons: AnalyticsSeason[];
  },
  direction: 'high' | 'low',
  limit = 10
): ScoreRow[] {
  const seasonById = new Map(input.seasons.map((s) => [s.id, s]));
  const teamById = new Map(input.teams.map((t) => [t.id, t]));
  const names = ownerNameMap(input.owners);
  const rows: ScoreRow[] = [];

  for (const matchup of input.matchups) {
    if (!seasonById.has(matchup.seasonId) || !isCompletedMatchup(matchup)) {
      continue;
    }
    const season = seasonById.get(matchup.seasonId)!;
    const teamA = teamById.get(matchup.teamAId);
    const teamB = teamById.get(matchup.teamBId);
    if (!teamA || !teamB) {
      continue;
    }
    rows.push({
      matchupId: matchup.id,
      seasonYear: season.year,
      week: matchup.week,
      phase: matchup.phase,
      ownerId: teamA.ownerId,
      displayName: names.get(teamA.ownerId) ?? 'Unknown',
      teamName: teamA.name,
      score: matchup.teamAScore!,
      opponentScore: matchup.teamBScore!,
    });
    rows.push({
      matchupId: matchup.id,
      seasonYear: season.year,
      week: matchup.week,
      phase: matchup.phase,
      ownerId: teamB.ownerId,
      displayName: names.get(teamB.ownerId) ?? 'Unknown',
      teamName: teamB.name,
      score: matchup.teamBScore!,
      opponentScore: matchup.teamAScore!,
    });
  }

  rows.sort((a, b) => (direction === 'high' ? b.score - a.score : a.score - b.score));
  return rows.slice(0, limit);
}

export function computeMarginBoard(
  input: {
    owners: AnalyticsOwner[];
    teams: AnalyticsTeam[];
    matchups: AnalyticsMatchup[];
    seasons: AnalyticsSeason[];
  },
  direction: 'blowout' | 'thin',
  limit = 10
): MarginRow[] {
  const seasonById = new Map(input.seasons.map((s) => [s.id, s]));
  const teamById = new Map(input.teams.map((t) => [t.id, t]));
  const names = ownerNameMap(input.owners);
  const rows: MarginRow[] = [];

  for (const matchup of input.matchups) {
    if (!seasonById.has(matchup.seasonId) || !isCompletedMatchup(matchup)) {
      continue;
    }
    const outcome = matchupOutcome(matchup);
    if (!outcome || outcome === 'tie') {
      continue;
    }
    const season = seasonById.get(matchup.seasonId)!;
    const winnerId = outcome === 'a' ? matchup.teamAId : matchup.teamBId;
    const loserId = outcome === 'a' ? matchup.teamBId : matchup.teamAId;
    const winnerScore = outcome === 'a' ? matchup.teamAScore! : matchup.teamBScore!;
    const loserScore = outcome === 'a' ? matchup.teamBScore! : matchup.teamAScore!;
    const winner = teamById.get(winnerId);
    const loser = teamById.get(loserId);
    if (!winner || !loser) {
      continue;
    }
    rows.push({
      matchupId: matchup.id,
      seasonYear: season.year,
      week: matchup.week,
      phase: matchup.phase,
      winnerOwnerId: winner.ownerId,
      winnerDisplayName: names.get(winner.ownerId) ?? 'Unknown',
      loserOwnerId: loser.ownerId,
      loserDisplayName: names.get(loser.ownerId) ?? 'Unknown',
      margin: Math.abs(winnerScore - loserScore),
      winnerScore,
      loserScore,
    });
  }

  rows.sort((a, b) => (direction === 'blowout' ? b.margin - a.margin : a.margin - b.margin));
  return rows.slice(0, limit);
}

export function computeCampaigns(input: {
  owners: AnalyticsOwner[];
  teams: AnalyticsTeam[];
  matchups: AnalyticsMatchup[];
  seasons: AnalyticsSeason[];
}): CampaignRow[] {
  const seasonById = new Map(input.seasons.map((s) => [s.id, s]));
  const names = ownerNameMap(input.owners);
  const matchupsBySeason = new Map<string, AnalyticsMatchup[]>();
  for (const matchup of input.matchups) {
    if (!seasonById.has(matchup.seasonId)) {
      continue;
    }
    const list = matchupsBySeason.get(matchup.seasonId) ?? [];
    list.push(matchup);
    matchupsBySeason.set(matchup.seasonId, list);
  }

  const rows: CampaignRow[] = [];
  for (const team of input.teams) {
    const season = seasonById.get(team.seasonId);
    if (!season) {
      continue;
    }
    const seasonMatchups = matchupsBySeason.get(team.seasonId) ?? [];
    const record = teamRecordFromMatchups(team.id, seasonMatchups);
    if (record.gamesPlayed === 0) {
      continue;
    }
    const { luck, expectedWins } = campaignLuck(team.id, seasonMatchups);
    rows.push({
      ownerId: team.ownerId,
      displayName: names.get(team.ownerId) ?? 'Unknown',
      teamName: team.name,
      seasonYear: season.year,
      provider: season.provider,
      wins: record.wins,
      losses: record.losses,
      ties: record.ties,
      winPct: winPct(record.wins, record.losses, record.ties),
      pointsFor: record.pointsFor,
      luck,
      expectedWins,
    });
  }
  return rows;
}

export function rankBestCampaigns(campaigns: CampaignRow[], limit = 10): CampaignRow[] {
  return [...campaigns]
    .toSorted((a, b) => {
      if (b.winPct !== a.winPct) {
        return b.winPct - a.winPct;
      }
      return b.pointsFor - a.pointsFor;
    })
    .slice(0, limit);
}

export function rankWorstCampaigns(campaigns: CampaignRow[], limit = 10): CampaignRow[] {
  return [...campaigns]
    .toSorted((a, b) => {
      if (a.winPct !== b.winPct) {
        return a.winPct - b.winPct;
      }
      return a.pointsFor - b.pointsFor;
    })
    .slice(0, limit);
}

export function rankLuckyCampaigns(campaigns: CampaignRow[], limit = 10): CampaignRow[] {
  return [...campaigns].toSorted((a, b) => b.luck - a.luck).slice(0, limit);
}

export function rankUnluckyCampaigns(campaigns: CampaignRow[], limit = 10): CampaignRow[] {
  return [...campaigns].toSorted((a, b) => a.luck - b.luck).slice(0, limit);
}

function rivalryKey(ownerA: string, ownerB: string): string {
  return ownerA < ownerB ? `${ownerA}|${ownerB}` : `${ownerB}|${ownerA}`;
}

export function computeRivalries(input: {
  owners: AnalyticsOwner[];
  teams: AnalyticsTeam[];
  matchups: AnalyticsMatchup[];
  seasons: AnalyticsSeason[];
}): RivalryRow[] {
  const seasonIds = new Set(input.seasons.map((s) => s.id));
  const teamToOwner = teamOwnerMap(input.teams.filter((t) => seasonIds.has(t.seasonId)));
  const names = ownerNameMap(input.owners);
  const pairs = new Map<
    string,
    {
      ownerAId: string;
      ownerBId: string;
      aWins: number;
      bWins: number;
      ties: number;
      aPf: number;
      aPa: number;
      bPf: number;
      bPa: number;
      gamesPlayed: number;
    }
  >();

  for (const matchup of input.matchups) {
    if (!seasonIds.has(matchup.seasonId)) {
      continue;
    }
    const outcome = matchupOutcome(matchup);
    if (!outcome) {
      continue;
    }
    const ownerA = teamToOwner.get(matchup.teamAId);
    const ownerB = teamToOwner.get(matchup.teamBId);
    if (!ownerA || !ownerB || ownerA === ownerB) {
      continue;
    }
    const key = rivalryKey(ownerA, ownerB);
    const [first, second] = ownerA < ownerB ? [ownerA, ownerB] : [ownerB, ownerA];
    let pair = pairs.get(key);
    if (!pair) {
      pair = {
        ownerAId: first,
        ownerBId: second,
        aWins: 0,
        bWins: 0,
        ties: 0,
        aPf: 0,
        aPa: 0,
        bPf: 0,
        bPa: 0,
        gamesPlayed: 0,
      };
      pairs.set(key, pair);
    }
    pair.gamesPlayed += 1;

    const firstIsTeamA = ownerA === first;
    const firstScore = firstIsTeamA ? matchup.teamAScore! : matchup.teamBScore!;
    const secondScore = firstIsTeamA ? matchup.teamBScore! : matchup.teamAScore!;
    pair.aPf += firstScore;
    pair.aPa += secondScore;
    pair.bPf += secondScore;
    pair.bPa += firstScore;

    if (outcome === 'tie') {
      pair.ties += 1;
    } else {
      const winnerOwner = outcome === 'a' ? ownerA : ownerB;
      if (winnerOwner === first) {
        pair.aWins += 1;
      } else {
        pair.bWins += 1;
      }
    }
  }

  return [...pairs.values()]
    .map((pair) => {
      const wins = pair.aWins;
      const losses = pair.bWins;
      const ties = pair.ties;
      return {
        ownerAId: pair.ownerAId,
        ownerADisplayName: names.get(pair.ownerAId) ?? 'Unknown',
        ownerBId: pair.ownerBId,
        ownerBDisplayName: names.get(pair.ownerBId) ?? 'Unknown',
        wins,
        losses,
        ties,
        pointsFor: pair.aPf,
        pointsAgainst: pair.aPa,
        gamesPlayed: pair.gamesPlayed,
        winPct: winPct(wins, losses, ties),
      };
    })
    .toSorted((a, b) => {
      if (b.gamesPlayed !== a.gamesPlayed) {
        return b.gamesPlayed - a.gamesPlayed;
      }
      return b.winPct - a.winPct;
    });
}

/** Project league rivalries into one Owner’s win% against each opponent. */
export function ownerSeriesFromRivalries(
  rivalries: RivalryRow[],
  ownerId: string
): OwnerH2HSeries[] {
  const series: OwnerH2HSeries[] = [];
  for (const row of rivalries) {
    if (row.ownerAId === ownerId) {
      series.push({
        opponentOwnerId: row.ownerBId,
        opponentDisplayName: row.ownerBDisplayName,
        wins: row.wins,
        losses: row.losses,
        ties: row.ties,
        gamesPlayed: row.gamesPlayed,
        winPct: row.winPct,
      });
      continue;
    }
    if (row.ownerBId === ownerId) {
      const wins = row.losses;
      const losses = row.wins;
      series.push({
        opponentOwnerId: row.ownerAId,
        opponentDisplayName: row.ownerADisplayName,
        wins,
        losses,
        ties: row.ties,
        gamesPlayed: row.gamesPlayed,
        winPct: winPct(wins, losses, row.ties),
      });
    }
  }
  return series;
}

/** Owners with a Team in the latest Season year (active league participants). */
export function activeOwnerIdsFromLatestSeason(
  teams: AnalyticsTeam[],
  seasons: AnalyticsSeason[]
): Set<string> {
  if (seasons.length === 0) {
    return new Set();
  }
  const latestYear = Math.max(...seasons.map((season) => season.year));
  const latestSeasonIds = new Set(
    seasons.filter((season) => season.year === latestYear).map((season) => season.id)
  );
  const active = new Set<string>();
  for (const team of teams) {
    if (latestSeasonIds.has(team.seasonId)) {
      active.add(team.ownerId);
    }
  }
  return active;
}

/** Owners with a Team in any of the given Seasons (all-time archive participants). */
export function ownerIdsFromSeasons(
  teams: AnalyticsTeam[],
  seasons: AnalyticsSeason[]
): Set<string> {
  const seasonIds = new Set(seasons.map((season) => season.id));
  const ids = new Set<string>();
  for (const team of teams) {
    if (seasonIds.has(team.seasonId)) {
      ids.add(team.ownerId);
    }
  }
  return ids;
}

export type AnalyticsOwnerScope = 'active' | 'all_time';

/** Active = latest Season year; all-time = any Season in the (provider-filtered) set. */
export function ownerIdsForScope(
  teams: AnalyticsTeam[],
  seasons: AnalyticsSeason[],
  scope: AnalyticsOwnerScope
): Set<string> {
  return scope === 'active'
    ? activeOwnerIdsFromLatestSeason(teams, seasons)
    : ownerIdsFromSeasons(teams, seasons);
}

export function filterByOwnerId<T extends { ownerId: string }>(
  rows: T[],
  ownerIds: Set<string>
): T[] {
  return rows.filter((row) => ownerIds.has(row.ownerId));
}

export function filterMarginsByOwnerIds(rows: MarginRow[], ownerIds: Set<string>): MarginRow[] {
  return rows.filter((row) => ownerIds.has(row.winnerOwnerId) && ownerIds.has(row.loserOwnerId));
}

/** Keep only series where both Owners are active. */
export function filterRivalriesToActiveOwners(
  rivalries: RivalryRow[],
  activeOwnerIds: Set<string>
): RivalryRow[] {
  return rivalries.filter(
    (row) => activeOwnerIds.has(row.ownerAId) && activeOwnerIds.has(row.ownerBId)
  );
}

/** Distance from a .500 series — 0 is even, 0.5 is a sweep. */
export function seriesLopsidedness(seriesWinPct: number): number {
  return Math.abs(seriesWinPct - 0.5);
}

/** Orient a pair so the higher series win% Owner is first (dominant side). */
export function orientRivalryDominantFirst(row: RivalryRow): RivalryRow {
  if (row.winPct >= 0.5) {
    return row;
  }
  const wins = row.losses;
  const losses = row.wins;
  return {
    ownerAId: row.ownerBId,
    ownerADisplayName: row.ownerBDisplayName,
    ownerBId: row.ownerAId,
    ownerBDisplayName: row.ownerADisplayName,
    wins,
    losses,
    ties: row.ties,
    pointsFor: row.pointsAgainst,
    pointsAgainst: row.pointsFor,
    gamesPlayed: row.gamesPlayed,
    winPct: winPct(wins, losses, row.ties),
  };
}

/**
 * Top most-lopsided active Owner-pair series by win% distance from .500.
 * Requires min games; ties → more GP, then dominant display name.
 */
export function rankLopsidedRivalries(
  rivalries: RivalryRow[],
  limit = 10,
  minGames = OWNER_RIVAL_MIN_GAMES
): RivalryRow[] {
  return rivalries
    .filter((row) => row.gamesPlayed >= minGames)
    .map(orientRivalryDominantFirst)
    .toSorted((a, b) => {
      const lopA = seriesLopsidedness(a.winPct);
      const lopB = seriesLopsidedness(b.winPct);
      if (lopB !== lopA) {
        return lopB - lopA;
      }
      if (b.gamesPlayed !== a.gamesPlayed) {
        return b.gamesPlayed - a.gamesPlayed;
      }
      return a.ownerADisplayName.localeCompare(b.ownerADisplayName);
    })
    .slice(0, limit);
}

export type RivalryMatrixOwner = {
  ownerId: string;
  displayName: string;
};

export type RivalryMatrixCell = {
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  gamesPlayed: number;
};

export type RivalryMatrix = {
  owners: RivalryMatrixOwner[];
  /** rows[i].cells[j] = owners[i] vs owners[j] (null on diagonal / no series). */
  rows: Array<{
    ownerId: string;
    displayName: string;
    cells: Array<RivalryMatrixCell | null>;
  }>;
};

/** N×N H2H matrix for active Owners (display-name order); cell from row Owner’s view. */
export function buildRivalryMatrix(
  rivalries: RivalryRow[],
  owners: AnalyticsOwner[],
  activeOwnerIds: Set<string>
): RivalryMatrix {
  const activeOwners = owners
    .filter((owner) => activeOwnerIds.has(owner.id))
    .toSorted((a, b) => a.displayName.localeCompare(b.displayName));

  const seriesByPair = new Map<string, RivalryRow>();
  for (const row of rivalries) {
    if (!activeOwnerIds.has(row.ownerAId) || !activeOwnerIds.has(row.ownerBId)) {
      continue;
    }
    seriesByPair.set(rivalryKey(row.ownerAId, row.ownerBId), row);
  }

  const matrixOwners: RivalryMatrixOwner[] = activeOwners.map((owner) => ({
    ownerId: owner.id,
    displayName: owner.displayName,
  }));

  const rows = activeOwners.map((rowOwner) => {
    const cells: Array<RivalryMatrixCell | null> = activeOwners.map((colOwner) => {
      if (rowOwner.id === colOwner.id) {
        return null;
      }
      const pair = seriesByPair.get(rivalryKey(rowOwner.id, colOwner.id));
      if (!pair) {
        return null;
      }
      if (pair.ownerAId === rowOwner.id) {
        return {
          wins: pair.wins,
          losses: pair.losses,
          ties: pair.ties,
          winPct: pair.winPct,
          gamesPlayed: pair.gamesPlayed,
        };
      }
      const wins = pair.losses;
      const losses = pair.wins;
      return {
        wins,
        losses,
        ties: pair.ties,
        winPct: winPct(wins, losses, pair.ties),
        gamesPlayed: pair.gamesPlayed,
      };
    });
    return {
      ownerId: rowOwner.id,
      displayName: rowOwner.displayName,
      cells,
    };
  });

  return { owners: matrixOwners, rows };
}

/**
 * Biggest nemesis (algoz) = lowest series win% against;
 * Biggest punching bag (freguês) = highest.
 * Ties: more games played, then opponent display name.
 */
export function pickOwnerRivalHighlights(
  series: OwnerH2HSeries[],
  minGames = OWNER_RIVAL_MIN_GAMES
): OwnerRivalHighlights {
  const qualified = series.filter((entry) => entry.gamesPlayed >= minGames);
  if (qualified.length === 0) {
    return { algoz: null, fregues: null };
  }

  const byLowestWinPct = [...qualified].toSorted((a, b) => {
    if (a.winPct !== b.winPct) {
      return a.winPct - b.winPct;
    }
    if (b.gamesPlayed !== a.gamesPlayed) {
      return b.gamesPlayed - a.gamesPlayed;
    }
    return a.opponentDisplayName.localeCompare(b.opponentDisplayName);
  });
  const byHighestWinPct = [...qualified].toSorted((a, b) => {
    if (b.winPct !== a.winPct) {
      return b.winPct - a.winPct;
    }
    if (b.gamesPlayed !== a.gamesPlayed) {
      return b.gamesPlayed - a.gamesPlayed;
    }
    return a.opponentDisplayName.localeCompare(b.opponentDisplayName);
  });

  return {
    algoz: byLowestWinPct[0] ?? null,
    fregues: byHighestWinPct[0] ?? null,
  };
}

export function computeOwnerCareer(input: {
  ownerId: string;
  owners: AnalyticsOwner[];
  teams: AnalyticsTeam[];
  matchups: AnalyticsMatchup[];
  seasons: AnalyticsSeason[];
}): OwnerCareer | null {
  const owner = input.owners.find((o) => o.id === input.ownerId);
  if (!owner) {
    return null;
  }
  const seasonById = new Map(input.seasons.map((s) => [s.id, s]));
  const ownerTeams = input.teams
    .filter((t) => t.ownerId === input.ownerId && seasonById.has(t.seasonId))
    .toSorted((a, b) => {
      const ya = seasonById.get(a.seasonId)!.year;
      const yb = seasonById.get(b.seasonId)!.year;
      return yb - ya;
    });

  const matchupsBySeason = new Map<string, AnalyticsMatchup[]>();
  for (const matchup of input.matchups) {
    if (!seasonById.has(matchup.seasonId)) {
      continue;
    }
    const list = matchupsBySeason.get(matchup.seasonId) ?? [];
    list.push(matchup);
    matchupsBySeason.set(matchup.seasonId, list);
  }

  const teamCountBySeason = new Map<string, number>();
  for (const team of input.teams) {
    if (!seasonById.has(team.seasonId)) {
      continue;
    }
    teamCountBySeason.set(team.seasonId, (teamCountBySeason.get(team.seasonId) ?? 0) + 1);
  }

  const seasons: OwnerCareerSeason[] = [];
  const career = emptyLine();
  let placementPoints = 0;

  for (const team of ownerTeams) {
    const season = seasonById.get(team.seasonId)!;
    const seasonMatchups = matchupsBySeason.get(team.seasonId) ?? [];
    const record = teamRecordFromMatchups(team.id, seasonMatchups);
    const { luck, expectedWins } = campaignLuck(team.id, seasonMatchups);
    const madePlayoffs = playoffTeamIds(
      input.teams.filter((t) => t.seasonId === team.seasonId),
      seasonMatchups
    ).has(team.id);
    const pts =
      placementPointsForRank(team.finalRank, teamCountBySeason.get(team.seasonId) ?? 0) +
      (madePlayoffs ? PLAYOFF_APPEARANCE_POINTS : 0);
    placementPoints += pts;
    career.wins += record.wins;
    career.losses += record.losses;
    career.ties += record.ties;
    career.pointsFor += record.pointsFor;
    career.pointsAgainst += record.pointsAgainst;
    career.gamesPlayed += record.gamesPlayed;
    seasons.push({
      year: season.year,
      provider: season.provider,
      teamName: team.name,
      logoPath: team.logoPath,
      finalRank: team.finalRank,
      teamCount: teamCountBySeason.get(team.seasonId) ?? 0,
      wins: record.wins,
      losses: record.losses,
      ties: record.ties,
      winPct: winPct(record.wins, record.losses, record.ties),
      pointsFor: record.pointsFor,
      pointsAgainst: record.pointsAgainst,
      luck,
      expectedWins,
      placementPoints: pts,
    });
  }

  const activeOwnerIds = activeOwnerIdsFromLatestSeason(input.teams, input.seasons);
  const rivalHighlights = pickOwnerRivalHighlights(
    ownerSeriesFromRivalries(computeRivalries(input), input.ownerId).filter((series) =>
      activeOwnerIds.has(series.opponentOwnerId)
    )
  );

  const teamCountByYear = new Map<number, number>();
  for (const season of input.seasons) {
    teamCountByYear.set(season.year, teamCountBySeason.get(season.id) ?? 0);
  }

  return {
    ownerId: owner.id,
    displayName: owner.displayName,
    career: {
      ...career,
      winPct: winPct(career.wins, career.losses, career.ties),
      seasonsPlayed: seasons.length,
      placementPoints,
    },
    seasons,
    placementTimeline: buildOwnerPlacementTimeline(seasons, teamCountByYear),
    rivalHighlights,
  };
}

/**
 * Fill every calendar year from first to last participation so discontinuous
 * careers show empty years on the placement chart.
 */
export function buildOwnerPlacementTimeline(
  playedSeasons: Array<{ year: number; finalRank: number | null }>,
  teamCountByYear: Map<number, number>
): OwnerPlacementPoint[] {
  if (playedSeasons.length === 0) {
    return [];
  }
  const byYear = new Map(playedSeasons.map((season) => [season.year, season]));
  const years = [...byYear.keys()];
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const timeline: OwnerPlacementPoint[] = [];
  for (let year = minYear; year <= maxYear; year += 1) {
    const played = byYear.get(year);
    timeline.push({
      year,
      finalRank: played?.finalRank ?? null,
      teamCount: teamCountByYear.get(year) ?? 0,
      played: played !== undefined,
    });
  }
  return timeline;
}
