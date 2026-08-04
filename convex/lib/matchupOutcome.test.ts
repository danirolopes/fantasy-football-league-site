import { describe, expect, it } from 'vitest';
import {
  isCompletedMatchup,
  matchupOutcome,
  teamMatchupResult,
  type MatchupSides,
} from './matchupOutcome';

function sides(partial: MatchupSides): MatchupSides {
  return partial;
}

describe('isCompletedMatchup', () => {
  it('requires finite non-zero scores on both sides', () => {
    expect(
      isCompletedMatchup(
        sides({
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
        sides({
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
        sides({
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
        sides({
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
        sides({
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
        sides({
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
        sides({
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

describe('teamMatchupResult', () => {
  it('maps outcome to the Team’s perspective and marks incomplete', () => {
    const completed = sides({
      teamAId: 't1',
      teamBId: 't2',
      teamAScore: 110,
      teamBScore: 100,
      winnerTeamId: 't1',
    });
    expect(teamMatchupResult('t1', completed)).toBe('win');
    expect(teamMatchupResult('t2', completed)).toBe('loss');
    expect(
      teamMatchupResult(
        't1',
        sides({
          teamAId: 't1',
          teamBId: 't2',
          teamAScore: 80,
          teamBScore: 0,
          winnerTeamId: 't1',
        })
      )
    ).toBe('incomplete');
  });
});
