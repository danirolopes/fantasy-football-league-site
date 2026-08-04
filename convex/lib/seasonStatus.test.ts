import { describe, expect, it } from 'vitest';
import { inferSeasonStatus, isSeasonComplete, seasonStatusFromSleeper } from './seasonStatus';

describe('seasonStatusFromSleeper', () => {
  it('maps complete only', () => {
    expect(seasonStatusFromSleeper('complete')).toBe('complete');
    expect(seasonStatusFromSleeper('pre_draft')).toBe('in_progress');
    expect(seasonStatusFromSleeper('drafting')).toBe('in_progress');
    expect(seasonStatusFromSleeper('in_season')).toBe('in_progress');
  });
});

describe('isSeasonComplete', () => {
  it('treats missing status as complete (legacy)', () => {
    expect(isSeasonComplete({})).toBe(true);
    expect(isSeasonComplete({ status: null })).toBe(true);
  });

  it('respects explicit status', () => {
    expect(isSeasonComplete({ status: 'complete' })).toBe(true);
    expect(isSeasonComplete({ status: 'in_progress' })).toBe(false);
  });
});

describe('inferSeasonStatus', () => {
  it('prefers stored status', () => {
    expect(
      inferSeasonStatus({
        provider: 'sleeper',
        status: 'in_progress',
        teams: [{ regularSeasonWins: 10, regularSeasonLosses: 4, regularSeasonTies: 0 }],
      })
    ).toBe('in_progress');
  });

  it('marks NFL legacy as complete', () => {
    expect(inferSeasonStatus({ provider: 'nfl_fantasy', teams: [] })).toBe('complete');
  });

  it('marks Sleeper with no games as in progress', () => {
    expect(
      inferSeasonStatus({
        provider: 'sleeper',
        teams: [
          { regularSeasonWins: 0, regularSeasonLosses: 0, regularSeasonTies: 0 },
          { regularSeasonWins: null, regularSeasonLosses: null, regularSeasonTies: null },
        ],
      })
    ).toBe('in_progress');
  });

  it('marks Sleeper with games as complete when status missing', () => {
    expect(
      inferSeasonStatus({
        provider: 'sleeper',
        teams: [{ regularSeasonWins: 8, regularSeasonLosses: 6, regularSeasonTies: 0 }],
      })
    ).toBe('complete');
  });
});
