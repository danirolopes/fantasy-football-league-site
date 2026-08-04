import { describe, expect, it } from 'vitest';
import {
  buildSleeperSeasonImport,
  combineFpts,
  computeRegularSeasonRanks,
  finalRanksFromWinnersBracket,
  inferMatchupPhase,
  EMPTY_LINEUP_PLAYER_NAME,
  pairMatchupRows,
  resolveSleeperPlayerDisplay,
  sleeperAvatarUrl,
  sleeperRosterMatchupPoints,
  starterSlotLabels,
  type SleeperBracketRowRaw,
  type SleeperLeagueRaw,
  type SleeperMatchupRowRaw,
  type SleeperPlayersMap,
  type SleeperRosterRaw,
  type SleeperUserRaw,
} from './sleeperImport';

describe('sleeperAvatarUrl', () => {
  it('builds CDN thumb URL from avatar id', () => {
    expect(sleeperAvatarUrl('abc123')).toBe('https://sleepercdn.com/avatars/thumbs/abc123');
  });

  it('passes through absolute URLs', () => {
    expect(sleeperAvatarUrl('https://cdn.example/a.jpg')).toBe('https://cdn.example/a.jpg');
  });

  it('returns null when missing', () => {
    expect(sleeperAvatarUrl(null)).toBeNull();
    expect(sleeperAvatarUrl(undefined)).toBeNull();
  });
});

describe('combineFpts', () => {
  it('combines whole + decimal hundredths', () => {
    expect(combineFpts(1787, 40)).toBe(1787.4);
    expect(combineFpts(100, 0)).toBe(100);
  });

  it('returns null when whole missing', () => {
    expect(combineFpts(undefined, 40)).toBeNull();
  });
});

describe('inferMatchupPhase', () => {
  it('uses playoff_week_start when present', () => {
    expect(inferMatchupPhase(15, 16)).toBe('regular');
    expect(inferMatchupPhase(16, 16)).toBe('playoff');
  });

  it('falls back to week 15+', () => {
    expect(inferMatchupPhase(14, undefined)).toBe('regular');
    expect(inferMatchupPhase(15, undefined)).toBe('playoff');
  });
});

describe('finalRanksFromWinnersBracket', () => {
  it('maps championship bracket placements', () => {
    const bracket: SleeperBracketRowRaw[] = [
      { m: 3, r: 2, p: 1, w: 9, l: 12, t1: 9, t2: 12 },
      { m: 4, r: 2, p: 3, w: 6, l: 4, t1: 6, t2: 4 },
    ];
    expect(Object.fromEntries(finalRanksFromWinnersBracket(bracket))).toEqual({
      9: 1,
      12: 2,
      6: 3,
      4: 4,
    });
  });
});

describe('computeRegularSeasonRanks', () => {
  it('ranks by wins then points for', () => {
    const rosters: SleeperRosterRaw[] = [
      {
        roster_id: 1,
        owner_id: 'a',
        settings: { wins: 8, losses: 6, ties: 0, fpts: 100, fpts_decimal: 0 },
      },
      {
        roster_id: 2,
        owner_id: 'b',
        settings: { wins: 10, losses: 4, ties: 0, fpts: 90, fpts_decimal: 0 },
      },
      {
        roster_id: 3,
        owner_id: 'c',
        settings: { wins: 8, losses: 6, ties: 0, fpts: 120, fpts_decimal: 0 },
      },
    ];
    expect(Object.fromEntries(computeRegularSeasonRanks(rosters))).toEqual({
      2: 1,
      3: 2,
      1: 3,
    });
  });
});

describe('starterSlotLabels', () => {
  it('drops bench/IR/taxi slots', () => {
    expect(starterSlotLabels(['QB', 'RB', 'BN', 'IR', 'TAXI', 'FLEX'])).toEqual([
      'QB',
      'RB',
      'FLEX',
    ]);
  });
});

describe('resolveSleeperPlayerDisplay', () => {
  it('uses first/last name and position from the players map', () => {
    const players: SleeperPlayersMap = {
      '4034': { first_name: 'Christian', last_name: 'McCaffrey', position: 'RB' },
      TB: { first_name: 'Tampa Bay', last_name: 'Buccaneers', position: 'DEF' },
    };
    expect(resolveSleeperPlayerDisplay('4034', players)).toEqual({
      playerName: 'Christian McCaffrey',
      playerPosition: 'RB',
    });
    expect(resolveSleeperPlayerDisplay('TB', players)).toEqual({
      playerName: 'Tampa Bay Buccaneers',
      playerPosition: 'DEF',
    });
  });

  it('falls back to player id when missing from the map', () => {
    expect(resolveSleeperPlayerDisplay('999', {})).toEqual({
      playerName: '999',
      playerPosition: '',
    });
  });
});

describe('sleeperRosterMatchupPoints', () => {
  it('uses points when custom_points is null', () => {
    expect(sleeperRosterMatchupPoints({ points: 114.13, custom_points: null })).toBe(114.13);
  });

  it('ignores custom_points: 0 when points are non-zero (Sleeper quirk)', () => {
    // WYML 2025 week 16 roster 14 (Piti23): points 131.2, custom_points 0
    expect(sleeperRosterMatchupPoints({ points: 131.2, custom_points: 0 })).toBe(131.2);
  });

  it('honors a non-zero custom_points override', () => {
    expect(sleeperRosterMatchupPoints({ points: 100, custom_points: 105.5 })).toBe(105.5);
  });

  it('falls back to 0 when both are missing', () => {
    expect(sleeperRosterMatchupPoints({})).toBe(0);
  });
});

describe('pairMatchupRows', () => {
  it('maps Sleeper empty starter ids to --none-- and keeps roster players on bench', () => {
    const rows: SleeperMatchupRowRaw[] = [
      {
        roster_id: 1,
        matchup_id: 1,
        points: 90,
        starters: ['10'],
        players: ['10'],
        starters_points: [90],
        players_points: { '10': 90 },
      },
      {
        roster_id: 2,
        matchup_id: 1,
        points: 0,
        starters: ['0', '0'],
        players: ['20', '21'],
        starters_points: [0, 0],
        players_points: { '20': 12, '21': 8 },
      },
    ];
    const players: SleeperPlayersMap = {
      '10': { first_name: 'Starter', last_name: 'One', position: 'QB' },
      '20': { first_name: 'Bench', last_name: 'A', position: 'RB' },
      '21': { first_name: 'Bench', last_name: 'B', position: 'WR' },
    };
    const matchups = pairMatchupRows(rows, 15, 15, players, ['QB', 'RB', 'BN']);
    expect(matchups).toHaveLength(1);
    const matchup = matchups[0];
    expect(matchup).toBeDefined();
    if (!matchup) {
      throw new Error('expected matchup');
    }
    const emptyStarters = matchup.slots.filter(
      (s) => s.externalTeamId === '2' && s.status === 'starter'
    );
    expect(emptyStarters).toEqual([
      expect.objectContaining({
        slot: 'QB',
        playerId: '0',
        playerName: EMPTY_LINEUP_PLAYER_NAME,
        points: 0,
      }),
      expect.objectContaining({
        slot: 'RB',
        playerId: '0',
        playerName: EMPTY_LINEUP_PLAYER_NAME,
        points: 0,
      }),
    ]);
    const bench = matchup.slots.filter((s) => s.externalTeamId === '2' && s.status === 'bench');
    expect(bench).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ playerName: 'Bench A', points: 12 }),
        expect.objectContaining({ playerName: 'Bench B', points: 8 }),
      ])
    );
  });

  it('does not zero a roster when Sleeper sends custom_points: 0 with real points', () => {
    const rows: SleeperMatchupRowRaw[] = [
      {
        roster_id: 8,
        matchup_id: 7,
        points: 114.13,
        custom_points: null,
        starters: [],
        players: [],
      },
      {
        roster_id: 14,
        matchup_id: 7,
        points: 131.2,
        custom_points: 0,
        starters: [],
        players: [],
      },
    ];
    const matchups = pairMatchupRows(rows, 16, 15);
    expect(matchups).toHaveLength(1);
    expect(matchups[0]).toMatchObject({
      teamAExternalTeamId: '8',
      teamBExternalTeamId: '14',
      teamAScore: 114.13,
      teamBScore: 131.2,
      winnerExternalTeamId: '14',
    });
  });

  it('pairs rows by matchup_id and records ties without a winner', () => {
    const rows: SleeperMatchupRowRaw[] = [
      {
        roster_id: 2,
        matchup_id: 1,
        points: 100,
        starters: ['10'],
        players: ['10', '11'],
        starters_points: [20],
        players_points: { '10': 20, '11': 5 },
      },
      {
        roster_id: 1,
        matchup_id: 1,
        points: 100,
        starters: ['20'],
        players: ['20'],
        starters_points: [18],
        players_points: { '20': 18 },
      },
      { roster_id: 3, matchup_id: null, points: 50, starters: [], players: [] },
    ];

    const players: SleeperPlayersMap = {
      '10': { first_name: 'Alpha', last_name: 'One', position: 'QB' },
      '11': { first_name: 'Bench', last_name: 'Guy', position: 'WR' },
      '20': { first_name: 'Beta', last_name: 'Two', position: 'RB' },
    };
    const matchups = pairMatchupRows(rows, 1, 15, players, ['QB', 'BN']);
    expect(matchups).toHaveLength(1);
    const matchup = matchups[0];
    expect(matchup).toBeDefined();
    if (!matchup) {
      throw new Error('expected matchup');
    }
    expect(matchup).toMatchObject({
      week: 1,
      phase: 'regular',
      teamAExternalTeamId: '1',
      teamBExternalTeamId: '2',
      teamAScore: 100,
      teamBScore: 100,
      winnerExternalTeamId: null,
    });
    const bench = matchup.slots.find((s) => s.status === 'bench' && s.playerId === '11');
    expect(bench).toMatchObject({
      playerName: 'Bench Guy',
      playerPosition: 'WR',
      slot: 'BN',
    });
    const starter = matchup.slots.find((s) => s.playerId === '10');
    expect(starter).toMatchObject({
      playerName: 'Alpha One',
      playerPosition: 'QB',
      slot: 'QB',
    });
  });
});

describe('buildSleeperSeasonImport', () => {
  it('builds season DTO keyed by user_id Owners and roster_id Teams', () => {
    const league: SleeperLeagueRaw = {
      league_id: '867530973087174656',
      season: '2022',
      status: 'complete',
      previous_league_id: null,
      roster_positions: ['QB', 'RB', 'BN'],
      settings: { start_week: 1, playoff_week_start: 16, last_scored_leg: 17 },
    };
    const users: SleeperUserRaw[] = [
      {
        user_id: 'user-a',
        display_name: 'Alice',
        avatar: 'ava1',
        metadata: { team_name: 'Alpha FC' },
      },
      {
        user_id: 'user-b',
        display_name: 'Bob',
        metadata: { team_name: 'Beta FC', avatar: 'https://cdn.example/bob.jpg' },
      },
    ];
    const rosters: SleeperRosterRaw[] = [
      {
        roster_id: 9,
        owner_id: 'user-a',
        settings: {
          wins: 11,
          losses: 3,
          ties: 0,
          fpts: 1500,
          fpts_decimal: 10,
          fpts_against: 1400,
          fpts_against_decimal: 0,
        },
      },
      {
        roster_id: 12,
        owner_id: 'user-b',
        settings: {
          wins: 10,
          losses: 4,
          ties: 0,
          fpts: 1400,
          fpts_decimal: 0,
          fpts_against: 1450,
          fpts_against_decimal: 50,
        },
      },
    ];

    const season = buildSleeperSeasonImport({
      league,
      users,
      rosters,
      matchupsByWeek: {
        1: [
          {
            roster_id: 9,
            matchup_id: 1,
            points: 120,
            starters: ['1'],
            players: ['1'],
            starters_points: [12],
            players_points: { '1': 12 },
          },
          {
            roster_id: 12,
            matchup_id: 1,
            points: 110,
            starters: ['2'],
            players: ['2'],
            starters_points: [11],
            players_points: { '2': 11 },
          },
        ],
      },
      winnersBracket: [{ m: 1, r: 1, p: 1, w: 9, l: 12, t1: 9, t2: 12 }],
      draftPicks: [
        {
          roster_id: 9,
          round: 1,
          pick_no: 1,
          draft_slot: 1,
          player_id: '6813',
          metadata: { first_name: 'Jonathan', last_name: 'Taylor', position: 'RB' },
        },
      ],
      players: {
        '1': { first_name: 'Pat', last_name: 'Mahomes', position: 'QB' },
        '2': { first_name: 'Josh', last_name: 'Allen', position: 'QB' },
      },
    });

    expect(season.year).toBe(2022);
    expect(season.provider).toBe('sleeper');
    expect(season.status).toBe('complete');
    expect(season.externalSeasonId).toBe('867530973087174656');
    expect(season.teams).toHaveLength(2);
    expect(season.teams.find((t) => t.externalTeamId === '9')).toMatchObject({
      ownerExternalId: 'user-a',
      ownerDisplayName: 'Alice',
      name: 'Alpha FC',
      finalRank: 1,
      regularSeasonRank: 1,
      pointsFor: 1500.1,
      logoPath: 'https://sleepercdn.com/avatars/thumbs/ava1',
    });
    expect(season.teams.find((t) => t.externalTeamId === '12')).toMatchObject({
      finalRank: 2,
      logoPath: 'https://cdn.example/bob.jpg',
    });
    expect(season.matchups).toHaveLength(1);
    expect(season.matchups[0]?.winnerExternalTeamId).toBe('9');
    expect(season.matchups[0]?.slots.find((s) => s.playerId === '1')).toMatchObject({
      playerName: 'Pat Mahomes',
      playerPosition: 'QB',
      slot: 'QB',
    });
    expect(season.draftPicks).toEqual([
      {
        externalTeamId: '9',
        round: 1,
        pickInRound: 1,
        pickOverall: 1,
        playerId: '6813',
        playerName: 'Jonathan Taylor',
        playerPosition: 'RB',
      },
    ]);
  });

  it('does not assign finalRank before the Season is complete', () => {
    const season = buildSleeperSeasonImport({
      league: {
        league_id: '2026pre',
        season: '2026',
        status: 'pre_draft',
        previous_league_id: null,
      },
      users: [
        { user_id: 'a', display_name: 'A' },
        { user_id: 'b', display_name: 'B' },
      ],
      rosters: [
        {
          roster_id: 1,
          owner_id: 'a',
          settings: { wins: 0, losses: 0, ties: 0, fpts: 0, fpts_decimal: 0 },
        },
        {
          roster_id: 2,
          owner_id: 'b',
          settings: { wins: 0, losses: 0, ties: 0, fpts: 0, fpts_decimal: 0 },
        },
      ],
      matchupsByWeek: {},
      winnersBracket: [],
      draftPicks: [],
    });

    expect(season.status).toBe('in_progress');
    expect(season.teams.every((t) => t.finalRank === null)).toBe(true);
    expect(season.teams.find((t) => t.externalTeamId === '1')?.regularSeasonRank).toBe(1);
  });

  it('fills non-playoff finalRank after bracket places by regular season', () => {
    const season = buildSleeperSeasonImport({
      league: {
        league_id: '1',
        season: '2023',
        status: 'complete',
        previous_league_id: null,
      },
      users: [
        { user_id: 'a', display_name: 'A' },
        { user_id: 'b', display_name: 'B' },
        { user_id: 'c', display_name: 'C' },
      ],
      rosters: [
        {
          roster_id: 1,
          owner_id: 'a',
          settings: { wins: 7, losses: 7, ties: 0, fpts: 1000, fpts_decimal: 0 },
        },
        {
          roster_id: 2,
          owner_id: 'b',
          settings: { wins: 11, losses: 3, ties: 0, fpts: 1400, fpts_decimal: 0 },
        },
        {
          roster_id: 3,
          owner_id: 'c',
          settings: { wins: 9, losses: 5, ties: 0, fpts: 1200, fpts_decimal: 0 },
        },
      ],
      matchupsByWeek: {},
      winnersBracket: [{ m: 1, r: 1, p: 1, w: 1, l: 3, t1: 1, t2: 3 }],
      draftPicks: [],
    });

    expect(season.teams.find((t) => t.externalTeamId === '1')?.finalRank).toBe(1);
    expect(season.teams.find((t) => t.externalTeamId === '3')?.finalRank).toBe(2);
    // Regular-season leader (roster 2) missed playoffs → place 3, not 1
    expect(season.teams.find((t) => t.externalTeamId === '2')?.finalRank).toBe(3);
    expect(season.teams.find((t) => t.externalTeamId === '2')?.regularSeasonRank).toBe(1);
  });
});
