import { describe, expect, it } from 'vitest';
import {
  activeOwnerIdsFromLatestSeason,
  buildOwnerPlacementTimeline,
  buildRivalryMatrix,
  computeAllTimeStandings,
  computeCampaigns,
  computeMarginBoard,
  computeOwnerCareer,
  computePlacementStandings,
  computePlacementStandingsHistory,
  computeRivalries,
  computeTopScores,
  filterByOwnerId,
  filterMarginsByOwnerIds,
  filterRivalriesToActiveOwners,
  isCompletedMatchup,
  matchupOutcome,
  orientRivalryDominantFirst,
  ownerIdsForScope,
  ownerSeriesFromRivalries,
  pickOwnerRivalHighlights,
  placementPointsForRank,
  placementSeasonWeight,
  playoffTeamIds,
  rankBestCampaigns,
  rankLopsidedRivalries,
  rankLuckyCampaigns,
  rankUnluckyCampaigns,
  rankWorstCampaigns,
  seriesLopsidedness,
  weeklyExpectedWins,
  winPct,
  type AnalyticsMatchup,
  type AnalyticsOwner,
  type AnalyticsSeason,
  type AnalyticsTeam,
  type OwnerH2HSeries,
  type RivalryRow,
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
  it('uses Fibonacci scale for places 1–10 and 0 beyond', () => {
    expect(placementPointsForRank(1, 14)).toBe(55);
    expect(placementPointsForRank(2, 14)).toBe(34);
    expect(placementPointsForRank(5, 14)).toBe(8);
    expect(placementPointsForRank(10, 14)).toBe(1);
    expect(placementPointsForRank(11, 14)).toBe(0);
    expect(placementPointsForRank(null, 14)).toBe(0);
  });

  it('gives last place −15, even inside the top 10', () => {
    expect(placementPointsForRank(14, 14)).toBe(-15);
    expect(placementPointsForRank(10, 10)).toBe(-15);
    expect(placementPointsForRank(3, 3)).toBe(-15);
    expect(placementPointsForRank(1, 1)).toBe(55);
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
  it('sums Fibonacci points, scores last place −15 and counts Lasts', () => {
    const standings = computePlacementStandings({ owners, teams, matchups: [], seasons });
    // 2020 has 3 Teams, 2022 has 2 — so 3rd in 2020 and 2nd in 2022 are last place.
    // Raw: Bob 34 + 55 = 89; Alice 55 − 15 = 40; Cara −15.
    expect(standings.map((s) => [s.ownerId, s.rawPlacementPoints])).toEqual([
      ['o2', 89],
      ['o1', 40],
      ['o3', -15],
    ]);
    expect(standings.map((s) => s.lasts)).toEqual([0, 1, 1]);
    expect(standings.find((s) => s.ownerId === 'o1')?.seasonsPlayed).toBe(2);
  });

  it('decays each Season 5% per year before the latest Season', () => {
    expect(placementSeasonWeight(2024, 2024)).toBe(1);
    expect(placementSeasonWeight(2023, 2024)).toBeCloseTo(0.95);
    expect(placementSeasonWeight(2025, 2024)).toBe(1);
    const standings = computePlacementStandings({ owners, teams, matchups: [], seasons });
    const w2020 = 0.95 ** 2;
    expect(standings.find((s) => s.ownerId === 'o2')?.placementPoints).toBeCloseTo(34 * w2020 + 55);
    expect(standings.find((s) => s.ownerId === 'o1')?.placementPoints).toBeCloseTo(55 * w2020 - 15);
    expect(standings.find((s) => s.ownerId === 'o3')?.placementPoints).toBeCloseTo(-15 * w2020);
  });

  it('counts seasonsPlayed even when finalRank is null', () => {
    const standings = computePlacementStandings({
      owners: [{ id: 'o9', displayName: 'Danilo' }],
      matchups: [],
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

describe('playoffTeamIds', () => {
  const game = (week: number, a: number, b: number, phase: 'regular' | 'playoff' = 'playoff') => ({
    week,
    phase,
    teamAId: `r${a}`,
    teamBId: `r${b}`,
  });
  // Team ids are r<finalRank>.
  const teamsOf = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `r${i + 1}`, finalRank: i + 1 }));
  const sorted = (ids: Set<string>) => [...ids].toSorted();

  it('finds a 4-Team bracket and ignores consolation games', () => {
    const ids = playoffTeamIds(teamsOf(8), [
      game(14, 1, 4, 'regular'),
      game(15, 1, 4),
      game(15, 2, 3),
      game(15, 5, 7),
      game(15, 6, 8),
      game(16, 1, 2),
      game(16, 3, 4),
      game(16, 5, 6),
      game(16, 7, 8),
    ]);
    expect(sorted(ids)).toEqual(['r1', 'r2', 'r3', 'r4']);
  });

  it('ignores consolation games that mix in eliminated playoff Teams (WYML 2021)', () => {
    const ids = playoffTeamIds(teamsOf(14), [
      game(15, 1, 7),
      game(15, 2, 8),
      game(15, 3, 10),
      game(15, 4, 9),
      game(15, 5, 12),
      game(15, 6, 11),
      game(15, 13, 14),
      game(16, 1, 4),
      game(16, 2, 3),
      game(16, 5, 8),
      game(16, 6, 7),
      game(17, 1, 2),
      game(17, 3, 4),
      game(17, 5, 6),
      game(17, 7, 8),
    ]);
    expect(sorted(ids)).toEqual(['r1', 'r10', 'r2', 'r3', 'r4', 'r7', 'r8', 'r9']);
  });

  it('includes first-round byes', () => {
    // 6-Team bracket: 1 and 2 on bye in week 15.
    const ids = playoffTeamIds(teamsOf(10), [
      game(15, 3, 6),
      game(15, 4, 5),
      game(15, 7, 10),
      game(16, 1, 4),
      game(16, 2, 3),
      game(17, 1, 2),
    ]);
    expect(sorted(ids)).toEqual(['r1', 'r2', 'r3', 'r4', 'r5', 'r6']);
  });

  it('is empty without a champion', () => {
    const teams = teamsOf(4).map((t) => ({ ...t, finalRank: null }));
    expect(playoffTeamIds(teams, [game(16, 1, 2)]).size).toBe(0);
  });
});

describe('placement playoff bonus', () => {
  it('adds +10 per playoff appearance and counts Playoffs', () => {
    // 2020: Alice beats Bob in the final; Cara not in the bracket.
    const final = m({
      id: 'f',
      seasonId: 's2020',
      week: 16,
      phase: 'playoff',
      teamAId: 't1',
      teamBId: 't2',
      teamAScore: 110,
      teamBScore: 100,
      winnerTeamId: 't1',
    });
    const standings = computePlacementStandings({
      owners,
      teams,
      matchups: [final],
      seasons,
    });
    const byId = new Map(standings.map((s) => [s.ownerId, s]));
    expect(byId.get('o1')?.playoffs).toBe(1);
    expect(byId.get('o2')?.playoffs).toBe(1);
    expect(byId.get('o3')?.playoffs).toBe(0);
    // Raw: Alice 55 + 10 − 15 = 50; Bob 34 + 10 + 55 = 99; Cara −15.
    expect(byId.get('o1')?.rawPlacementPoints).toBe(50);
    expect(byId.get('o2')?.rawPlacementPoints).toBe(99);
    expect(byId.get('o3')?.rawPlacementPoints).toBe(-15);
  });
});

describe('computePlacementStandingsHistory', () => {
  it('snapshots ranks after each Season year with that year’s champion', () => {
    const history = computePlacementStandingsHistory(
      { owners, teams, matchups: [], seasons },
      new Set(['o1', 'o2', 'o3'])
    );
    expect(history.map((s) => s.year)).toEqual([2020, 2022]);
    expect(history[0]?.championOwnerId).toBe('o1');
    expect(history[0]?.rows).toEqual([
      { ownerId: 'o1', rank: 1, placementPoints: 55 },
      { ownerId: 'o2', rank: 2, placementPoints: 34 },
      { ownerId: 'o3', rank: 3, placementPoints: -15 },
    ]);
    expect(history[1]?.championOwnerId).toBe('o2');
    expect(history[1]?.rows.map((r) => r.ownerId)).toEqual(['o2', 'o1', 'o3']);
  });

  it('ranks only within the scoped Owners', () => {
    const history = computePlacementStandingsHistory(
      { owners, teams, matchups: [], seasons },
      new Set(['o3'])
    );
    expect(history[0]?.rows).toEqual([{ ownerId: 'o3', rank: 1, placementPoints: -15 }]);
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
    for (const row of campaigns) {
      expect(row.expectedWins).toBeGreaterThanOrEqual(0);
      expect(row.luck).toBeCloseTo(row.wins - row.expectedWins, 5);
    }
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

describe('ownerIdsForScope', () => {
  it('active = latest year; all-time = any Season', () => {
    expect([...ownerIdsForScope(teams, seasons, 'active')].toSorted()).toEqual(['o1', 'o2']);
    expect([...ownerIdsForScope(teams, seasons, 'all_time')].toSorted()).toEqual([
      'o1',
      'o2',
      'o3',
    ]);
  });

  it('filters single-Owner and pair rows by scope set', () => {
    const ownerIds = new Set(['o1']);
    expect(filterByOwnerId([{ ownerId: 'o1' }, { ownerId: 'o2' }], ownerIds)).toEqual([
      { ownerId: 'o1' },
    ]);
    expect(
      filterMarginsByOwnerIds(
        [
          {
            matchupId: 'm1',
            seasonYear: 2022,
            week: 1,
            phase: 'regular',
            winnerOwnerId: 'o1',
            winnerDisplayName: 'Alice',
            loserOwnerId: 'o2',
            loserDisplayName: 'Bob',
            margin: 10,
            winnerScore: 100,
            loserScore: 90,
          },
        ],
        ownerIds
      )
    ).toHaveLength(0);
  });
});

describe('active rivalry boards', () => {
  const baseRows: RivalryRow[] = [
    {
      ownerAId: 'o1',
      ownerADisplayName: 'Alice',
      ownerBId: 'o2',
      ownerBDisplayName: 'Bob',
      wins: 8,
      losses: 2,
      ties: 0,
      pointsFor: 800,
      pointsAgainst: 700,
      gamesPlayed: 10,
      winPct: 0.8,
    },
    {
      ownerAId: 'o1',
      ownerADisplayName: 'Alice',
      ownerBId: 'o3',
      ownerBDisplayName: 'Cara',
      wins: 9,
      losses: 1,
      ties: 0,
      pointsFor: 900,
      pointsAgainst: 600,
      gamesPlayed: 10,
      winPct: 0.9,
    },
    {
      ownerAId: 'o2',
      ownerADisplayName: 'Bob',
      ownerBId: 'o3',
      ownerBDisplayName: 'Cara',
      wins: 1,
      losses: 0,
      ties: 0,
      pointsFor: 100,
      pointsAgainst: 90,
      gamesPlayed: 1,
      winPct: 1,
    },
  ];

  it('filters pairs to active Owners only', () => {
    const active = new Set(['o1', 'o2']);
    const filtered = filterRivalriesToActiveOwners(baseRows, active);
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.ownerBId).toBe('o2');
  });

  it('ranks lopsided series by win% distance from .500 with min GP', () => {
    expect(seriesLopsidedness(0.9)).toBeCloseTo(0.4);
    const flipped: RivalryRow = {
      ownerAId: 'o2',
      ownerADisplayName: 'Bob',
      ownerBId: 'o1',
      ownerBDisplayName: 'Alice',
      wins: 1,
      losses: 9,
      ties: 0,
      pointsFor: 500,
      pointsAgainst: 900,
      gamesPlayed: 10,
      winPct: 0.1,
    };
    const oriented = orientRivalryDominantFirst(flipped);
    expect(oriented.ownerAId).toBe('o1');
    expect(oriented.winPct).toBe(0.9);

    const ranked = rankLopsidedRivalries(
      filterRivalriesToActiveOwners(baseRows, new Set(['o1', 'o2', 'o3'])),
      10,
      3
    );
    expect(ranked).toHaveLength(2);
    expect(ranked[0]?.ownerBDisplayName).toBe('Cara');
    expect(ranked[0]?.winPct).toBe(0.9);
    expect(ranked[1]?.winPct).toBe(0.8);
  });

  it('builds an active-Owner matrix with row-perspective cells', () => {
    const matrix = buildRivalryMatrix(baseRows, owners, new Set(['o1', 'o2']));
    expect(matrix.owners.map((o) => o.displayName)).toEqual(['Alice', 'Bob']);
    expect(matrix.rows).toHaveLength(2);
    expect(matrix.rows[0]?.cells[0]).toBeNull();
    expect(matrix.rows[0]?.cells[1]).toEqual({
      wins: 8,
      losses: 2,
      ties: 0,
      winPct: 0.8,
      gamesPlayed: 10,
    });
    expect(matrix.rows[1]?.cells[0]).toEqual({
      wins: 2,
      losses: 8,
      ties: 0,
      winPct: 0.2,
      gamesPlayed: 10,
    });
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
    // 55 for the 2020 title, −15 for last of 2 in 2022.
    expect(career?.career.placementPoints).toBe(40);
    expect(career?.seasons[0]?.placementPoints).toBe(-15);
    expect(career?.seasons[0]?.year).toBe(2022);
    expect(career?.seasons[0]?.teamCount).toBe(2);
    expect(career?.seasons[1]?.teamCount).toBe(3);
    expect(career?.seasons).toHaveLength(2);
    expect(career?.rivalHighlights.algoz).toBeNull();
    expect(career?.rivalHighlights.fregues).toBeNull();
    expect(career?.placementTimeline.map((point) => point.year)).toEqual([2020, 2021, 2022]);
    expect(career?.placementTimeline[1]).toEqual({
      year: 2021,
      finalRank: null,
      teamCount: 0,
      played: false,
    });
  });
});

describe('buildOwnerPlacementTimeline', () => {
  it('fills empty years between first and last participation', () => {
    const timeline = buildOwnerPlacementTimeline(
      [
        { year: 2015, finalRank: 4 },
        { year: 2018, finalRank: 2 },
      ],
      new Map([
        [2015, 10],
        [2016, 12],
        [2017, 12],
        [2018, 14],
      ])
    );
    expect(timeline).toEqual([
      { year: 2015, finalRank: 4, teamCount: 10, played: true },
      { year: 2016, finalRank: null, teamCount: 12, played: false },
      { year: 2017, finalRank: null, teamCount: 12, played: false },
      { year: 2018, finalRank: 2, teamCount: 14, played: true },
    ]);
  });
});

describe('pickOwnerRivalHighlights', () => {
  const series: OwnerH2HSeries[] = [
    {
      opponentOwnerId: 'o2',
      opponentDisplayName: 'Bob',
      wins: 1,
      losses: 4,
      ties: 0,
      gamesPlayed: 5,
      winPct: 0.2,
    },
    {
      opponentOwnerId: 'o3',
      opponentDisplayName: 'Cara',
      wins: 4,
      losses: 1,
      ties: 0,
      gamesPlayed: 5,
      winPct: 0.8,
    },
    {
      opponentOwnerId: 'o4',
      opponentDisplayName: 'Dan',
      wins: 2,
      losses: 0,
      ties: 0,
      gamesPlayed: 2,
      winPct: 1,
    },
  ];

  it('picks lowest win% as algoz and highest as freguês (min 3 GP)', () => {
    const highlights = pickOwnerRivalHighlights(series);
    expect(highlights.algoz?.opponentDisplayName).toBe('Bob');
    expect(highlights.fregues?.opponentDisplayName).toBe('Cara');
  });

  it('limits career rivals to Owners active in the latest Season', () => {
    const active = activeOwnerIdsFromLatestSeason(teams, seasons);
    expect(active.has('o1')).toBe(true);
    expect(active.has('o2')).toBe(true);
    expect(active.has('o3')).toBe(false);

    const career = computeOwnerCareer({
      ownerId: 'o1',
      owners: [...owners, { id: 'o4', displayName: 'Dan' }],
      teams: [
        ...teams,
        {
          id: 't6',
          seasonId: 's2020',
          ownerId: 'o4',
          name: 'Dan 20',
          logoPath: null,
          finalRank: 4,
          pointsFor: 70,
        },
      ],
      matchups: [
        m({
          id: 'r-active-1',
          seasonId: 's2020',
          week: 1,
          teamAId: 't1',
          teamBId: 't3',
          teamAScore: 80,
          teamBScore: 100,
          winnerTeamId: 't3',
        }),
        m({
          id: 'r-active-2',
          seasonId: 's2020',
          week: 2,
          teamAId: 't1',
          teamBId: 't3',
          teamAScore: 70,
          teamBScore: 110,
          winnerTeamId: 't3',
        }),
        m({
          id: 'r-active-3',
          seasonId: 's2020',
          week: 3,
          teamAId: 't1',
          teamBId: 't3',
          teamAScore: 90,
          teamBScore: 95,
          winnerTeamId: 't3',
        }),
        m({
          id: 'r-active-4',
          seasonId: 's2020',
          week: 4,
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: 120,
          teamBScore: 80,
          winnerTeamId: 't1',
        }),
        m({
          id: 'r-active-5',
          seasonId: 's2022',
          week: 1,
          teamAId: 't4',
          teamBId: 't5',
          teamAScore: 120,
          teamBScore: 80,
          winnerTeamId: 't4',
        }),
        m({
          id: 'r-active-6',
          seasonId: 's2022',
          week: 2,
          teamAId: 't4',
          teamBId: 't5',
          teamAScore: 110,
          teamBScore: 90,
          winnerTeamId: 't4',
        }),
        m({
          id: 'r-active-7',
          seasonId: 's2022',
          week: 3,
          teamAId: 't4',
          teamBId: 't5',
          teamAScore: 105,
          teamBScore: 100,
          winnerTeamId: 't4',
        }),
      ],
      seasons,
    });

    // Cara (o3) is Alice’s worst series but inactive in 2022 — ignored.
    expect(career?.rivalHighlights.algoz?.opponentOwnerId).toBe('o2');
    expect(career?.rivalHighlights.fregues?.opponentOwnerId).toBe('o2');
  });

  it('flips rivalry rows to the Owner’s perspective', () => {
    const rivalries = computeRivalries({
      owners,
      teams,
      matchups: [
        m({
          id: 'h1',
          seasonId: 's2020',
          week: 1,
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: 100,
          teamBScore: 90,
          winnerTeamId: 't1',
        }),
        m({
          id: 'h2',
          seasonId: 's2020',
          week: 2,
          teamAId: 't2',
          teamBId: 't1',
          teamAScore: 95,
          teamBScore: 80,
          winnerTeamId: 't2',
        }),
        m({
          id: 'h3',
          seasonId: 's2022',
          week: 1,
          teamAId: 't4',
          teamBId: 't5',
          teamAScore: 90,
          teamBScore: 100,
          winnerTeamId: 't5',
        }),
      ],
      seasons,
    });
    const alice = ownerSeriesFromRivalries(rivalries, 'o1');
    expect(alice).toHaveLength(1);
    expect(alice[0]?.opponentOwnerId).toBe('o2');
    expect(alice[0]?.wins).toBe(1);
    expect(alice[0]?.losses).toBe(2);
    expect(alice[0]?.gamesPlayed).toBe(3);
  });
});
