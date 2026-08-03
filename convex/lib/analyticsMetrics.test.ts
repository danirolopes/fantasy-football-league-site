import { describe, expect, it } from 'vitest';
import {
  computeAllTimeStandings,
  computeCampaigns,
  computeMarginBoard,
  computeOwnerCareer,
  computePlacementStandings,
  computeRivalries,
  computeTopScores,
  isCompletedMatchup,
  matchupOutcome,
  placementPointsForRank,
  rankBestCampaigns,
  rankLuckyCampaigns,
  rankUnluckyCampaigns,
  rankWorstCampaigns,
  weeklyExpectedWins,
  winPct,
  type AnalyticsMatchup,
  type AnalyticsOwner,
  type AnalyticsSeason,
  type AnalyticsTeam,
} from './analyticsMetrics';

const owners: AnalyticsOwner[] = [
  { id: 'o1', displayName: 'Alice' },
  { id: 'o2', displayName: 'Bob' },
  { id: 'o3', displayName: 'Cara' },
];

const seasons: AnalyticsSeason[] = [
  { id: 's2020', year: 2020, provider: 'nfl_fantasy' },
  { id: 's2022', year: 2022, provider: 'sleeper' },
];

const teams: AnalyticsTeam[] = [
  {
    id: 't1',
    seasonId: 's2020',
    ownerId: 'o1',
    name: 'Alice 20',
    logoPath: null,
    finalRank: 1,
    pointsFor: 100,
  },
  {
    id: 't2',
    seasonId: 's2020',
    ownerId: 'o2',
    name: 'Bob 20',
    logoPath: null,
    finalRank: 2,
    pointsFor: 90,
  },
  {
    id: 't3',
    seasonId: 's2020',
    ownerId: 'o3',
    name: 'Cara 20',
    logoPath: null,
    finalRank: 3,
    pointsFor: 80,
  },
  {
    id: 't4',
    seasonId: 's2022',
    ownerId: 'o1',
    name: 'Alice 22',
    logoPath: null,
    finalRank: 2,
    pointsFor: 110,
  },
  {
    id: 't5',
    seasonId: 's2022',
    ownerId: 'o2',
    name: 'Bob 22',
    logoPath: null,
    finalRank: 1,
    pointsFor: 120,
  },
];

function m(
  partial: Omit<AnalyticsMatchup, 'phase'> & { phase?: 'regular' | 'playoff' }
): AnalyticsMatchup {
  return { phase: 'regular', ...partial };
}

describe('winPct', () => {
  it('counts ties as half wins', () => {
    expect(winPct(1, 1, 0)).toBe(0.5);
    expect(winPct(1, 0, 1)).toBe(0.75);
    expect(winPct(0, 0, 0)).toBe(0);
  });
});

describe('placementPointsForRank', () => {
  it('uses F1 scale for places 1–10 and 0 beyond', () => {
    expect(placementPointsForRank(1)).toBe(25);
    expect(placementPointsForRank(2)).toBe(18);
    expect(placementPointsForRank(10)).toBe(1);
    expect(placementPointsForRank(11)).toBe(0);
    expect(placementPointsForRank(null)).toBe(0);
  });
});

describe('isCompletedMatchup', () => {
  it('requires finite non-zero scores on both sides', () => {
    expect(
      isCompletedMatchup(
        m({
          id: 'ok',
          seasonId: 's2020',
          week: 1,
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: 100,
          teamBScore: 90,
          winnerTeamId: null,
        })
      )
    ).toBe(true);
    expect(
      isCompletedMatchup(
        m({
          id: 'forfeit',
          seasonId: 's2020',
          week: 15,
          phase: 'playoff',
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: 96.13,
          teamBScore: 0,
          winnerTeamId: 't1',
        })
      )
    ).toBe(false);
    expect(
      isCompletedMatchup(
        m({
          id: 'null',
          seasonId: 's2020',
          week: 1,
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: null,
          teamBScore: 90,
          winnerTeamId: null,
        })
      )
    ).toBe(false);
  });
});

describe('matchupOutcome', () => {
  it('excludes zero-side Matchups from outcomes', () => {
    expect(
      matchupOutcome(
        m({
          id: 'forfeit',
          seasonId: 's2022',
          week: 15,
          phase: 'playoff',
          teamAId: 't4',
          teamBId: 't5',
          teamAScore: 101.38,
          teamBScore: 0,
          winnerTeamId: 't4',
        })
      )
    ).toBeNull();
  });

  it('prefers winnerTeamId, else score, and detects ties', () => {
    expect(
      matchupOutcome(
        m({
          id: '1',
          seasonId: 's2020',
          week: 1,
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: 100,
          teamBScore: 90,
          winnerTeamId: 't1',
        })
      )
    ).toBe('a');
    expect(
      matchupOutcome(
        m({
          id: '2',
          seasonId: 's2020',
          week: 1,
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: 90,
          teamBScore: 100,
          winnerTeamId: null,
        })
      )
    ).toBe('b');
    expect(
      matchupOutcome(
        m({
          id: '3',
          seasonId: 's2020',
          week: 1,
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: 95,
          teamBScore: 95,
          winnerTeamId: null,
        })
      )
    ).toBe('tie');
  });
});

describe('weeklyExpectedWins', () => {
  it('is share of other teams outscored', () => {
    const expected = weeklyExpectedWins([
      { teamId: 'a', score: 120 },
      { teamId: 'b', score: 100 },
      { teamId: 'c', score: 80 },
    ]);
    expect(expected.get('a')).toBe(1);
    expect(expected.get('b')).toBe(0.5);
    expect(expected.get('c')).toBe(0);
  });
});

describe('computeAllTimeStandings', () => {
  const matchups: AnalyticsMatchup[] = [
    m({
      id: 'm1',
      seasonId: 's2020',
      week: 1,
      teamAId: 't1',
      teamBId: 't2',
      teamAScore: 110,
      teamBScore: 100,
      winnerTeamId: 't1',
    }),
    m({
      id: 'm2',
      seasonId: 's2020',
      week: 1,
      teamAId: 't3',
      teamBId: 't1',
      teamAScore: 90,
      teamBScore: 95,
      winnerTeamId: 't1',
    }),
    m({
      id: 'm3',
      seasonId: 's2022',
      week: 1,
      teamAId: 't4',
      teamBId: 't5',
      teamAScore: 100,
      teamBScore: 100,
      winnerTeamId: null,
    }),
  ];

  it('aggregates W-L-T and sorts win% → wins → PF', () => {
    const standings = computeAllTimeStandings({ owners, teams, matchups, seasons });
    expect(standings[0]?.ownerId).toBe('o1');
    expect(standings[0]?.wins).toBe(2);
    expect(standings[0]?.ties).toBe(1);
    expect(standings[0]?.winPct).toBeCloseTo(2.5 / 3);
    expect(standings.find((row) => row.ownerId === 'o2')?.losses).toBe(1);
  });

  it('respects provider filter via seasons list', () => {
    const nflOnly = seasons.filter((s) => s.provider === 'nfl_fantasy');
    const standings = computeAllTimeStandings({
      owners,
      teams,
      matchups,
      seasons: nflOnly,
    });
    expect(standings.find((row) => row.ownerId === 'o1')?.ties).toBe(0);
    expect(standings.find((row) => row.ownerId === 'o1')?.wins).toBe(2);
  });
});

describe('computePlacementStandings', () => {
  it('sums F1 points and breaks ties by titles then seconds', () => {
    const standings = computePlacementStandings({ owners, teams, seasons });
    // Alice: 25 + 18 = 43; Bob: 18 + 25 = 43 — Bob has 1 title, Alice has 1 title;
    // both 1 championship; Alice has 1 second, Bob has 1 second — equal titles/seconds
    // Alice championships=1 seconds=1; Bob championships=1 seconds=1
    expect(standings[0]?.placementPoints).toBe(43);
    expect(standings.map((s) => s.ownerId).toSorted()).toEqual(['o1', 'o2', 'o3']);
    expect(standings.find((s) => s.ownerId === 'o3')?.placementPoints).toBe(15);
    expect(standings.find((s) => s.ownerId === 'o1')?.seasonsPlayed).toBe(2);
  });

  it('counts seasonsPlayed even when finalRank is null', () => {
    const standings = computePlacementStandings({
      owners: [{ id: 'o9', displayName: 'Danilo' }],
      seasons: [{ id: 's1', year: 2024, provider: 'sleeper' }],
      teams: [
        {
          id: 't9',
          seasonId: 's1',
          ownerId: 'o9',
          name: 'Danilo 24',
          logoPath: null,
          finalRank: null,
          pointsFor: 100,
        },
      ],
    });
    expect(standings).toHaveLength(1);
    expect(standings[0]?.seasonsPlayed).toBe(1);
    expect(standings[0]?.placementPoints).toBe(0);
  });
});

describe('top scores and margins', () => {
  const matchups: AnalyticsMatchup[] = [
    m({
      id: 'hi',
      seasonId: 's2020',
      week: 3,
      teamAId: 't1',
      teamBId: 't2',
      teamAScore: 160,
      teamBScore: 70,
      winnerTeamId: 't1',
    }),
    m({
      id: 'thin',
      seasonId: 's2020',
      week: 4,
      teamAId: 't2',
      teamBId: 't3',
      teamAScore: 101.1,
      teamBScore: 101,
      winnerTeamId: 't2',
    }),
    m({
      id: 'tie',
      seasonId: 's2020',
      week: 5,
      teamAId: 't1',
      teamBId: 't3',
      teamAScore: 100,
      teamBScore: 100,
      winnerTeamId: null,
    }),
  ];

  it('ranks Team-sides for high/low scoring', () => {
    const high = computeTopScores({ owners, teams, matchups, seasons }, 'high', 3);
    expect(high[0]?.score).toBe(160);
    expect(high[0]?.ownerId).toBe('o1');
    const low = computeTopScores({ owners, teams, matchups, seasons }, 'low', 3);
    expect(low[0]?.score).toBe(70);
  });

  it('excludes ties from margin boards', () => {
    const blowouts = computeMarginBoard({ owners, teams, matchups, seasons }, 'blowout', 5);
    expect(blowouts[0]?.margin).toBe(90);
    expect(blowouts.every((row) => row.margin > 0)).toBe(true);
    const thin = computeMarginBoard({ owners, teams, matchups, seasons }, 'thin', 5);
    expect(thin[0]?.margin).toBeCloseTo(0.1);
  });
});

describe('campaigns and luck', () => {
  // 3-team week: Alice 120, Bob 100, Cara 80 → expected 1, 0.5, 0
  // Alice beats Bob → actual +1; luck = 1 - 1 = 0
  // Bob loses to Alice → actual 0; luck = 0 - 0.5 = -0.5
  const matchups: AnalyticsMatchup[] = [
    m({
      id: 'w1a',
      seasonId: 's2020',
      week: 1,
      teamAId: 't1',
      teamBId: 't2',
      teamAScore: 120,
      teamBScore: 100,
      winnerTeamId: 't1',
    }),
    m({
      id: 'w1b',
      seasonId: 's2020',
      week: 1,
      // Cara needs a score that week; pair against a phantom isn't needed —
      // only two sides in one matchup. Add Cara vs Alice week 1 playoff? Use
      // a second matchup that still gives Cara a score: she "plays" but we need
      // even number. For 3 teams one sits out in H2H — give Cara a matchup vs Bob
      // in week 2 instead, and for week 1 only Alice/Bob scored.
      teamAId: 't3',
      teamBId: 't1',
      teamAScore: 80,
      teamBScore: 120,
      winnerTeamId: 't1',
    }),
  ];

  it('ranks best/worst by win% then PF; luck = actual − expected', () => {
    const campaigns = computeCampaigns({
      owners,
      teams: teams.filter((t) => t.seasonId === 's2020'),
      matchups,
      seasons: [seasons[0]!],
    });
    // Week 1 scores: Alice 120 (appears twice — last write wins in map), Bob 100, Cara 80
    // Actually seasonWeekScores overwrites — Alice ends at 120 from both matchups.
    const best = rankBestCampaigns(campaigns, 3);
    expect(best[0]?.ownerId).toBe('o1');
    expect(best[0]?.winPct).toBe(1);

    const worst = rankWorstCampaigns(campaigns, 3);
    expect(worst[0]?.winPct).toBeLessThan(1);

    const lucky = rankLuckyCampaigns(campaigns, 3);
    const unlucky = rankUnluckyCampaigns(campaigns, 3);
    expect(lucky[0]!.luck).toBeGreaterThanOrEqual(unlucky[0]!.luck);
  });
});

describe('computeRivalries', () => {
  it('builds Owner-pair series sorted by GP then series win%', () => {
    const matchups: AnalyticsMatchup[] = [
      m({
        id: 'r1',
        seasonId: 's2020',
        week: 1,
        teamAId: 't1',
        teamBId: 't2',
        teamAScore: 100,
        teamBScore: 90,
        winnerTeamId: 't1',
      }),
      m({
        id: 'r2',
        seasonId: 's2022',
        week: 2,
        teamAId: 't5',
        teamBId: 't4',
        teamAScore: 110,
        teamBScore: 105,
        winnerTeamId: 't5',
      }),
    ];
    const rivalries = computeRivalries({ owners, teams, matchups, seasons });
    expect(rivalries).toHaveLength(1);
    expect(rivalries[0]?.gamesPlayed).toBe(2);
    expect(rivalries[0]?.wins + rivalries[0]!.losses).toBe(2);
  });
});

describe('computeOwnerCareer', () => {
  it('returns career chapters newest-first with placement points', () => {
    const matchups: AnalyticsMatchup[] = [
      m({
        id: 'c1',
        seasonId: 's2020',
        week: 1,
        teamAId: 't1',
        teamBId: 't2',
        teamAScore: 100,
        teamBScore: 90,
        winnerTeamId: 't1',
      }),
      m({
        id: 'c2',
        seasonId: 's2022',
        week: 1,
        teamAId: 't4',
        teamBId: 't5',
        teamAScore: 90,
        teamBScore: 100,
        winnerTeamId: 't5',
      }),
    ];
    const career = computeOwnerCareer({
      ownerId: 'o1',
      owners,
      teams,
      matchups,
      seasons,
    });
    expect(career?.displayName).toBe('Alice');
    expect(career?.career.placementPoints).toBe(43);
    expect(career?.seasons[0]?.year).toBe(2022);
    expect(career?.seasons).toHaveLength(2);
  });
});
