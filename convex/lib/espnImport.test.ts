import { describe, expect, it } from 'vitest';
import {
  buildEspnSeasonImport,
  computeEspnRegularSeasonRanks,
  espnDstDisplayName,
  espnLineupSlotLabel,
  externalSeasonIdForEspn,
  inferEspnMatchupPhase,
  isEspnSeasonComplete,
  memberDisplayName,
  normalizeEspnMemberId,
  positionLabelFromEspnDefaultId,
  resolveEspnStoredSlotLabel,
  slotsFromEspnRosterSide,
  winnerExternalTeamIdFromEspnRow,
  type EspnLeagueSeasonRaw,
  type EspnLineupsByWeek,
  type EspnTeamRaw,
} from './espnImport';

describe('normalizeEspnMemberId', () => {
  it('strips braces and lowercases', () => {
    expect(normalizeEspnMemberId('{ABC-DEF}')).toBe('abc-def');
    expect(normalizeEspnMemberId('Already-Lower')).toBe('already-lower');
  });

  it('returns null for empty', () => {
    expect(normalizeEspnMemberId(null)).toBeNull();
    expect(normalizeEspnMemberId('  ')).toBeNull();
  });
});

describe('memberDisplayName', () => {
  it('prefers displayName then first/last', () => {
    expect(memberDisplayName({ id: '1', displayName: 'Ace' }, '1')).toBe('Ace');
    expect(memberDisplayName({ id: '1', firstName: 'A', lastName: 'B' }, '1')).toBe('A B');
    expect(memberDisplayName(undefined, 'fallback')).toBe('fallback');
  });
});

describe('isEspnSeasonComplete', () => {
  it('requires drafted and all matchups decided', () => {
    const incomplete: EspnLeagueSeasonRaw = {
      seasonId: 2024,
      draftDetail: { drafted: false, picks: [] },
      schedule: [{ winner: 'UNDECIDED', home: { teamId: 1 }, away: { teamId: 2 } }],
    };
    expect(isEspnSeasonComplete(incomplete)).toBe(false);

    const complete: EspnLeagueSeasonRaw = {
      seasonId: 2023,
      draftDetail: { drafted: true, picks: [{ teamId: 1, playerId: 9, overallPickNumber: 1 }] },
      schedule: [
        {
          winner: 'HOME',
          home: { teamId: 1, totalPoints: 100 },
          away: { teamId: 2, totalPoints: 90 },
        },
        {
          winner: 'AWAY',
          home: { teamId: 3, totalPoints: 80 },
          away: { teamId: 4, totalPoints: 95 },
        },
      ],
    };
    expect(isEspnSeasonComplete(complete)).toBe(true);
  });
});

describe('inferEspnMatchupPhase', () => {
  it('maps playoffTierType', () => {
    expect(inferEspnMatchupPhase('NONE')).toBe('regular');
    expect(inferEspnMatchupPhase(undefined)).toBe('regular');
    expect(inferEspnMatchupPhase('WINNERS_BRACKET')).toBe('playoff');
  });
});

describe('winnerExternalTeamIdFromEspnRow', () => {
  it('maps HOME/AWAY to team ids', () => {
    expect(
      winnerExternalTeamIdFromEspnRow({
        winner: 'HOME',
        home: { teamId: 7 },
        away: { teamId: 3 },
      })
    ).toBe('7');
    expect(
      winnerExternalTeamIdFromEspnRow({
        winner: 'AWAY',
        home: { teamId: 7 },
        away: { teamId: 3 },
      })
    ).toBe('3');
    expect(winnerExternalTeamIdFromEspnRow({ winner: 'TIE' })).toBeNull();
  });
});

describe('computeEspnRegularSeasonRanks', () => {
  it('ranks by wins then points for', () => {
    const teams: EspnTeamRaw[] = [
      { id: 1, record: { overall: { wins: 8, losses: 6, pointsFor: 100 } } },
      { id: 2, record: { overall: { wins: 10, losses: 4, pointsFor: 90 } } },
      { id: 3, record: { overall: { wins: 8, losses: 6, pointsFor: 120 } } },
    ];
    expect(Object.fromEntries(computeEspnRegularSeasonRanks(teams))).toEqual({
      2: 1,
      3: 2,
      1: 3,
    });
  });
});

describe('buildEspnSeasonImport', () => {
  const memberId = '{11111111-1111-1111-1111-111111111111}';
  const league: EspnLeagueSeasonRaw = {
    id: 143823,
    seasonId: 2023,
    members: [{ id: memberId, displayName: 'Dani' }],
    draftDetail: {
      drafted: true,
      picks: [
        {
          teamId: 1,
          playerId: 4242,
          overallPickNumber: 1,
          roundId: 1,
          roundPickNumber: 1,
        },
      ],
    },
    teams: [
      {
        id: 1,
        name: 'Gridiron',
        logo: 'https://example.com/logo.png',
        primaryOwner: memberId,
        rankCalculatedFinal: 1,
        record: { overall: { wins: 11, losses: 3, ties: 0, pointsFor: 1500, pointsAgainst: 1200 } },
        transactionCounter: { acquisitions: 20, trades: 2 },
      },
      {
        id: 2,
        name: 'Rival',
        primaryOwner: '{22222222-2222-2222-2222-222222222222}',
        rankCalculatedFinal: 2,
        record: { overall: { wins: 10, losses: 4, ties: 0, pointsFor: 1400, pointsAgainst: 1300 } },
      },
    ],
    schedule: [
      {
        matchupPeriodId: 1,
        playoffTierType: 'NONE',
        winner: 'HOME',
        home: { teamId: 1, totalPoints: 110 },
        away: { teamId: 2, totalPoints: 95 },
      },
      {
        matchupPeriodId: 15,
        playoffTierType: 'WINNERS_BRACKET',
        winner: 'AWAY',
        home: { teamId: 2, totalPoints: 88 },
        away: { teamId: 1, totalPoints: 102 },
      },
    ],
  };

  it('maps Owners, Teams, Matchups, Draft, and season id', () => {
    const season = buildEspnSeasonImport({
      espnLeagueId: '143823',
      league,
      players: new Map([
        ['4242', { playerId: '4242', fullName: 'Justin Jefferson', defaultPosition: 'WR' }],
      ]),
    });

    expect(season.provider).toBe('espn');
    expect(season.year).toBe(2023);
    expect(season.status).toBe('complete');
    expect(season.externalSeasonId).toBe(externalSeasonIdForEspn('143823', 2023));
    expect(season.teams).toHaveLength(2);
    expect(season.teams[0]).toMatchObject({
      externalTeamId: '1',
      ownerDisplayName: 'Dani',
      ownerExternalId: '11111111-1111-1111-1111-111111111111',
      name: 'Gridiron',
      finalRank: 1,
      regularSeasonWins: 11,
      moves: 20,
      trades: 2,
    });
    expect(season.matchups).toHaveLength(2);
    expect(season.matchups[0]).toMatchObject({
      week: 1,
      phase: 'regular',
      teamAExternalTeamId: '1',
      teamBExternalTeamId: '2',
      winnerExternalTeamId: '1',
    });
    expect(season.matchups[1]?.phase).toBe('playoff');
    expect(season.draftPicks).toEqual([
      {
        externalTeamId: '1',
        round: 1,
        pickInRound: 1,
        pickOverall: 1,
        playerId: '4242',
        playerName: 'Justin Jefferson',
        playerPosition: 'WR',
      },
    ]);
  });

  it('throws when season is incomplete', () => {
    expect(() =>
      buildEspnSeasonImport({
        espnLeagueId: '143823',
        league: { ...league, draftDetail: { drafted: false, picks: [] } },
      })
    ).toThrow(/not complete/);
  });

  it('attaches lineup slots from lineupsByWeek', () => {
    const lineupsByWeek: EspnLineupsByWeek = new Map([
      [
        1,
        new Map([
          [
            '1',
            [
              {
                externalTeamId: '1',
                slot: 'QB',
                playerId: '1',
                playerName: 'Patrick Mahomes',
                playerPosition: 'QB',
                points: 22,
                status: 'starter',
              },
            ],
          ],
          [
            '2',
            [
              {
                externalTeamId: '2',
                slot: 'BN',
                playerId: '2',
                playerName: 'Bench Guy',
                playerPosition: 'WR',
                points: 0,
                status: 'bench',
              },
            ],
          ],
        ]),
      ],
    ]);
    const season = buildEspnSeasonImport({ espnLeagueId: '143823', league, lineupsByWeek });
    expect(season.matchups[0]?.slots).toHaveLength(2);
    expect(season.matchups[0]?.slots[0]?.playerName).toBe('Patrick Mahomes');
  });
});

describe('espnDstDisplayName', () => {
  it('maps negative ESPN D/ST ids via proTeamId', () => {
    expect(espnDstDisplayName(-16016)).toBe('MIN D/ST');
    expect(espnDstDisplayName(-16025)).toBe('SF D/ST');
    expect(espnDstDisplayName(4262921)).toBeNull();
  });
});

describe('buildEspnSeasonImport D/ST draft picks', () => {
  it('keeps negative playerId D/ST picks', () => {
    const season = buildEspnSeasonImport({
      espnLeagueId: '143823',
      league: {
        seasonId: 2023,
        members: [{ id: '{11111111-1111-1111-1111-111111111111}', displayName: 'Dani' }],
        draftDetail: {
          drafted: true,
          picks: [
            {
              teamId: 1,
              playerId: -16025,
              overallPickNumber: 129,
              roundId: 10,
              roundPickNumber: 3,
              lineupSlotId: 16,
            },
          ],
        },
        teams: [
          {
            id: 1,
            name: 'Gridiron',
            primaryOwner: '{11111111-1111-1111-1111-111111111111}',
            rankCalculatedFinal: 1,
            record: { overall: { wins: 1, losses: 0 } },
          },
        ],
        schedule: [
          {
            matchupPeriodId: 1,
            winner: 'HOME',
            home: { teamId: 1, totalPoints: 1 },
            away: { teamId: 1, totalPoints: 0 },
          },
        ],
      },
    });
    expect(season.draftPicks).toEqual([
      {
        externalTeamId: '1',
        round: 10,
        pickInRound: 3,
        pickOverall: 129,
        playerId: '-16025',
        playerName: 'SF D/ST',
        playerPosition: 'D/ST',
      },
    ]);
  });
});

describe('espnLineupSlotLabel / slotsFromEspnRosterSide', () => {
  it('maps common slot ids', () => {
    expect(espnLineupSlotLabel(0)).toBe('QB');
    expect(espnLineupSlotLabel(23)).toBe('FLEX');
    expect(espnLineupSlotLabel(20)).toBe('BN');
  });

  it('maps IDP lineup slot ids', () => {
    expect(espnLineupSlotLabel(10)).toBe('LB');
    expect(espnLineupSlotLabel(11)).toBe('DL');
    expect(espnLineupSlotLabel(14)).toBe('DB');
    expect(espnLineupSlotLabel(15)).toBe('DP');
  });

  it('maps IDP defaultPositionIds', () => {
    expect(positionLabelFromEspnDefaultId(11)).toBe('LB');
    expect(positionLabelFromEspnDefaultId(10)).toBe('DE');
    expect(positionLabelFromEspnDefaultId(12)).toBe('CB');
  });

  it('resolves legacy S{n} stored slot labels', () => {
    expect(resolveEspnStoredSlotLabel('S10')).toBe('LB');
    expect(resolveEspnStoredSlotLabel('S11')).toBe('DL');
    expect(resolveEspnStoredSlotLabel('S14')).toBe('DB');
    expect(resolveEspnStoredSlotLabel('LB')).toBe('LB');
    expect(resolveEspnStoredSlotLabel('S99')).toBe('S99');
  });

  it('builds IDP lineup DTOs with real slot labels', () => {
    const slots = slotsFromEspnRosterSide('7', {
      teamId: 7,
      rosterForCurrentScoringPeriod: {
        entries: [
          {
            lineupSlotId: 10,
            playerPoolEntry: {
              appliedStatTotal: 1.8,
              player: {
                id: 1,
                fullName: 'Cory Littleton',
                defaultPositionId: 11,
              },
            },
          },
          {
            lineupSlotId: 11,
            playerPoolEntry: {
              appliedStatTotal: 2.55,
              player: {
                id: 2,
                fullName: 'DeForest Buckner',
                defaultPositionId: 10,
              },
            },
          },
        ],
      },
    });
    expect(slots).toEqual([
      {
        externalTeamId: '7',
        slot: 'LB',
        playerId: '1',
        playerName: 'Cory Littleton',
        playerPosition: 'LB',
        points: 1.8,
        status: 'starter',
      },
      {
        externalTeamId: '7',
        slot: 'DL',
        playerId: '2',
        playerName: 'DeForest Buckner',
        playerPosition: 'DE',
        points: 2.55,
        status: 'starter',
      },
    ]);
  });

  it('builds lineup DTOs from rosterForCurrentScoringPeriod', () => {
    const slots = slotsFromEspnRosterSide('7', {
      teamId: 7,
      rosterForCurrentScoringPeriod: {
        entries: [
          {
            lineupSlotId: 0,
            playerPoolEntry: {
              appliedStatTotal: 18.5,
              player: { id: 313, fullName: 'Josh Allen', defaultPositionId: 1 },
            },
          },
          {
            lineupSlotId: 20,
            playerPoolEntry: {
              appliedStatTotal: 1,
              player: { id: 999, fullName: 'Bench WR', defaultPositionId: 3 },
            },
          },
        ],
      },
    });
    expect(slots).toEqual([
      {
        externalTeamId: '7',
        slot: 'QB',
        playerId: '313',
        playerName: 'Josh Allen',
        playerPosition: 'QB',
        points: 18.5,
        status: 'starter',
      },
      {
        externalTeamId: '7',
        slot: 'BN',
        playerId: '999',
        playerName: 'Bench WR',
        playerPosition: 'WR',
        points: 1,
        status: 'bench',
      },
    ]);
  });
});
