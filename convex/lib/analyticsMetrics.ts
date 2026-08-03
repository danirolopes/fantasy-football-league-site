/**
 * Pure analytics aggregations for Fantasy HoF record boards (ADR 0006).
 * Matchup universe: completed regular + playoff H2H; incomplete or zero-side
 * scores excluded (intentional empty-lineup forfeits are not analytics-worthy).
 */

export type AnalyticsProvider = 'nfl_fantasy' | 'sleeper';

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

export type AnalyticsMatchup = {
  id: string;
  seasonId: string;
  week: number;
  phase: 'regular' | 'playoff';
  teamAId: string;
  teamBId: string;
  teamAScore: number | null;
  teamBScore: number | null;
  winnerTeamId: string | null;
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
  placementPoints: number;
  championships: number;
  seconds: number;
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
};

export type RivalryRow = RecordLine & {
  ownerAId: string;
  ownerADisplayName: string;
  ownerBId: string;
  ownerBDisplayName: string;
  winPct: number;
};

export type OwnerCareerSeason = {
  year: number;
  provider: AnalyticsProvider;
  teamName: string;
  logoPath: string | null;
  finalRank: number | null;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  pointsAgainst: number;
  luck: number;
  placementPoints: number;
};

export type OwnerCareer = {
  ownerId: string;
  displayName: string;
  career: RecordLine & { winPct: number; seasonsPlayed: number; placementPoints: number };
  seasons: OwnerCareerSeason[];
};

/** F1-style placement points for final ranks 1–10; else 0. */
export const F1_PLACEMENT_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] as const;

export function placementPointsForRank(finalRank: number | null | undefined): number {
  if (finalRank === null || finalRank === undefined || finalRank < 1) {
    return 0;
  }
  return F1_PLACEMENT_POINTS[finalRank - 1] ?? 0;
}

export function winPct(wins: number, losses: number, ties: number): number {
  const gp = wins + losses + ties;
  if (gp === 0) {
    return 0;
  }
  return (wins + 0.5 * ties) / gp;
}

export function isCompletedMatchup(matchup: AnalyticsMatchup): boolean {
  const a = matchup.teamAScore;
  const b = matchup.teamBScore;
  // Zero on either side is treated as incomplete: e.g. WYML consolation teams
  // forced empty lineups because Sleeper cannot run a 6-team consolation bracket.
  return a !== null && b !== null && Number.isFinite(a) && Number.isFinite(b) && a !== 0 && b !== 0;
}

export type MatchupOutcome = 'a' | 'b' | 'tie';

export function matchupOutcome(matchup: AnalyticsMatchup): MatchupOutcome | null {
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

function campaignLuck(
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

function teamRecordFromMatchups(teamId: string, matchups: AnalyticsMatchup[]): RecordLine {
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
  seasons: AnalyticsSeason[];
}): PlacementStanding[] {
  const seasonIds = new Set(input.seasons.map((s) => s.id));
  const teams = input.teams.filter((t) => seasonIds.has(t.seasonId));
  const names = ownerNameMap(input.owners);
  const byOwner = new Map<
    string,
    { placementPoints: number; championships: number; seconds: number; seasonsPlayed: number }
  >();

  for (const owner of input.owners) {
    byOwner.set(owner.id, {
      placementPoints: 0,
      championships: 0,
      seconds: 0,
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
    const pts = placementPointsForRank(team.finalRank);
    bucket.placementPoints += pts;
    if (team.finalRank === 1) {
      bucket.championships += 1;
    } else if (team.finalRank === 2) {
      bucket.seconds += 1;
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
    const { luck } = campaignLuck(team.id, seasonMatchups);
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

  const seasons: OwnerCareerSeason[] = [];
  const career = emptyLine();
  let placementPoints = 0;

  for (const team of ownerTeams) {
    const season = seasonById.get(team.seasonId)!;
    const seasonMatchups = matchupsBySeason.get(team.seasonId) ?? [];
    const record = teamRecordFromMatchups(team.id, seasonMatchups);
    const { luck } = campaignLuck(team.id, seasonMatchups);
    const pts = placementPointsForRank(team.finalRank);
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
      wins: record.wins,
      losses: record.losses,
      ties: record.ties,
      winPct: winPct(record.wins, record.losses, record.ties),
      pointsFor: record.pointsFor,
      pointsAgainst: record.pointsAgainst,
      luck,
      placementPoints: pts,
    });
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
  };
}
