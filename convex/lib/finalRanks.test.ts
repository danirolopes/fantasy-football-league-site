import { describe, expect, it } from 'vitest';
import { resolveFinalRanks } from './finalRanks';

describe('resolveFinalRanks', () => {
  it('uses regularSeasonRank when no playoff places exist', () => {
    const ranks = resolveFinalRanks([
      { teamId: 'a', regularSeasonRank: 2 },
      { teamId: 'b', regularSeasonRank: 1 },
      { teamId: 'c', regularSeasonRank: 3 },
    ]);
    expect(Object.fromEntries(ranks)).toEqual({ a: 2, b: 1, c: 3 });
  });

  it('keeps playoff places and appends remainder by regular season', () => {
    const ranks = resolveFinalRanks([
      { teamId: '1', playoffRank: 1, regularSeasonRank: 5 },
      { teamId: '2', playoffRank: 2, regularSeasonRank: 3 },
      { teamId: '3', playoffRank: 3, regularSeasonRank: 1 },
      { teamId: '4', playoffRank: 4, regularSeasonRank: 2 },
      { teamId: '5', regularSeasonRank: 4 },
      { teamId: '6', regularSeasonRank: 6 },
    ]);
    expect(Object.fromEntries(ranks)).toEqual({
      '1': 1,
      '2': 2,
      '3': 3,
      '4': 4,
      '5': 5,
      '6': 6,
    });
  });

  it('does not collide regular-season leaders with playoff places', () => {
    const ranks = resolveFinalRanks([
      { teamId: 'champ', playoffRank: 1, regularSeasonRank: 4 },
      { teamId: 'second', playoffRank: 2, regularSeasonRank: 2 },
      { teamId: 'regLeader', regularSeasonRank: 1 },
      { teamId: 'other', regularSeasonRank: 3 },
    ]);
    expect(ranks.get('champ')).toBe(1);
    expect(ranks.get('second')).toBe(2);
    expect(ranks.get('regLeader')).toBe(3);
    expect(ranks.get('other')).toBe(4);
    expect(new Set(ranks.values()).size).toBe(4);
  });

  it('leaves non-playoff teams without regularSeasonRank unset', () => {
    const ranks = resolveFinalRanks([
      { teamId: '1', playoffRank: 1, regularSeasonRank: 1 },
      { teamId: '2', playoffRank: 2, regularSeasonRank: 2 },
      { teamId: 'ghost' },
    ]);
    expect(Object.fromEntries(ranks)).toEqual({ '1': 1, '2': 2 });
    expect(ranks.has('ghost')).toBe(false);
  });

  it('ties regular-season order by stable teamId', () => {
    const ranks = resolveFinalRanks([
      { teamId: 'b', playoffRank: 1, regularSeasonRank: 1 },
      { teamId: 'z', regularSeasonRank: 5 },
      { teamId: 'a', regularSeasonRank: 5 },
    ]);
    expect(ranks.get('a')).toBe(2);
    expect(ranks.get('z')).toBe(3);
  });
});
