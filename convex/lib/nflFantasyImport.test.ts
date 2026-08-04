import { describe, expect, it } from 'vitest';
import {
  buildSeasonImport,
  inferMatchupPhase,
  parseRecord,
  resolveLogoPath,
  type LogoManifest,
  type NflMatchupRaw,
  type NflOwnerRaw,
} from './nflFantasyImport';

describe('parseRecord', () => {
  it('parses W-L-T', () => {
    expect(parseRecord('11-3-0')).toEqual({ wins: 11, losses: 3, ties: 0 });
    expect(parseRecord('8-5-1')).toEqual({ wins: 8, losses: 5, ties: 1 });
  });

  it('rejects malformed records', () => {
    expect(() => parseRecord('11-3')).toThrow(/Invalid record/);
  });
});

describe('resolveLogoPath', () => {
  const manifest: LogoManifest = {
    'https://cdn.example/DEF.png': { file: 'assets/logos/DEF.png' },
    'https://cdn.example/missing.png': { file: null, error: 'HTTP 404' },
  };

  it('maps manifest file to public prefix basename', () => {
    expect(resolveLogoPath('https://cdn.example/DEF.png', manifest)).toBe(
      '/archive/wyml/logos/DEF.png'
    );
  });

  it('returns null when file is missing', () => {
    expect(resolveLogoPath('https://cdn.example/missing.png', manifest)).toBeNull();
    expect(resolveLogoPath('https://cdn.example/unknown.png', manifest)).toBeNull();
  });
});

describe('inferMatchupPhase', () => {
  it('treats week 15+ as playoff', () => {
    expect(inferMatchupPhase(14)).toBe('regular');
    expect(inferMatchupPhase(15)).toBe('playoff');
  });
});

describe('buildSeasonImport', () => {
  const owners: Record<string, NflOwnerRaw> = {
    '1': {
      id: '1',
      ownerName: 'Lucas',
      teamName: 'Australopithecus FC',
      teamLogo: 'https://cdn.example/DEF.png',
      moves: '17',
      trades: '0',
    },
    '2': {
      id: '2',
      ownerName: 'Victor',
      teamName: 'Lauar Team',
      teamLogo: 'https://cdn.example/missing.png',
      moves: '8',
      trades: '1',
    },
  };

  const matchups: NflMatchupRaw[] = [
    {
      week: 1,
      teamWinner: {
        teamId: '2',
        points: 100,
        starters: [
          {
            teamPosition: 'QB',
            playerPosition: 'QB',
            playerName: 'A. Rodgers',
            playerId: '1',
            points: 20,
          },
        ],
        bench: [
          {
            teamPosition: 'BN',
            playerPosition: 'WR',
            playerName: 'Bench Guy',
            playerId: '2',
            points: 5,
          },
        ],
      },
      teamLoser: {
        teamId: '1',
        points: 90,
        starters: [
          {
            teamPosition: 'QB',
            playerPosition: 'QB',
            playerName: 'T. Brady',
            playerId: '3',
            points: 18,
          },
        ],
        bench: [],
      },
    },
  ];

  it('creates one Owner slot per team and attaches standings + champion rank', () => {
    const season = buildSeasonImport({
      year: 2015,
      owners,
      regularSeason: [
        {
          teamId: '2',
          rank: '1',
          record: '11-3-0',
          pointsFor: 1514.26,
          pointsAgainst: 1272.72,
        },
        {
          teamId: '1',
          rank: '4',
          record: '8-6-0',
          pointsFor: 1491.34,
          pointsAgainst: 1439.36,
        },
      ],
      playoffs: [
        { teamId: '2', rank: '1' },
        { teamId: '1', rank: '3' },
      ],
      draft: {
        '1': {
          '1': {
            pickOverall: 1,
            pickRound: 1,
            playerId: '2533031',
            playerName: 'Andrew Luck',
            playerPosition: 'QB',
            round: 1,
            teamId: '1',
          },
        },
      },
      matchups,
      logoManifest: {
        'https://cdn.example/DEF.png': { file: 'assets/logos/DEF.png' },
        'https://cdn.example/missing.png': { file: null },
      },
    });

    expect(season.year).toBe(2015);
    expect(season.provider).toBe('nfl_fantasy');
    expect(season.teams).toHaveLength(2);

    const champ = season.teams.find((t) => t.externalTeamId === '2');
    expect(champ).toMatchObject({
      ownerDisplayName: 'Victor',
      ownerExternalId: '2015:2',
      finalRank: 1,
      regularSeasonWins: 11,
      logoPath: null,
    });

    const lucas = season.teams.find((t) => t.externalTeamId === '1');
    expect(lucas?.logoPath).toBe('/archive/wyml/logos/DEF.png');
    expect(lucas?.finalRank).toBe(3);

    expect(season.matchups).toHaveLength(1);
    expect(season.matchups[0]).toMatchObject({
      teamAExternalTeamId: '2',
      teamBExternalTeamId: '1',
      teamAScore: 100,
      teamBScore: 90,
      winnerExternalTeamId: '2',
    });
    expect(season.matchups[0]?.slots).toHaveLength(3);
    expect(season.draftPicks).toEqual([
      expect.objectContaining({ pickOverall: 1, externalTeamId: '1', playerName: 'Andrew Luck' }),
    ]);
  });

  it('fills missing playoff finalRank from regular season after playoff places', () => {
    const season = buildSeasonImport({
      year: 2016,
      owners: {
        '1': {
          id: '1',
          ownerName: 'A',
          teamName: 'A',
          teamLogo: 'https://cdn.example/a.png',
        },
        '2': {
          id: '2',
          ownerName: 'B',
          teamName: 'B',
          teamLogo: 'https://cdn.example/b.png',
        },
        '3': {
          id: '3',
          ownerName: 'C',
          teamName: 'C',
          teamLogo: 'https://cdn.example/c.png',
        },
      },
      regularSeason: [
        { teamId: '1', rank: '2', record: '9-5-0', pointsFor: 100, pointsAgainst: 90 },
        { teamId: '2', rank: '1', record: '11-3-0', pointsFor: 120, pointsAgainst: 80 },
        { teamId: '3', rank: '3', record: '7-7-0', pointsFor: 90, pointsAgainst: 100 },
      ],
      playoffs: [
        { teamId: '1', rank: '1' },
        { teamId: '3', rank: '2' },
      ],
      draft: {},
      matchups: [],
      logoManifest: {},
    });

    expect(season.teams.find((t) => t.externalTeamId === '1')?.finalRank).toBe(1);
    expect(season.teams.find((t) => t.externalTeamId === '3')?.finalRank).toBe(2);
    expect(season.teams.find((t) => t.externalTeamId === '2')?.finalRank).toBe(3);
  });
});
