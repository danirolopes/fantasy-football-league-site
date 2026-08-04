import { v } from 'convex/values';

export const importTeamValidator = v.object({
  externalTeamId: v.string(),
  ownerDisplayName: v.string(),
  ownerExternalId: v.string(),
  name: v.string(),
  logoUrl: v.string(),
  logoPath: v.union(v.string(), v.null()),
  moves: v.union(v.number(), v.null()),
  trades: v.union(v.number(), v.null()),
  regularSeasonRank: v.union(v.number(), v.null()),
  regularSeasonWins: v.union(v.number(), v.null()),
  regularSeasonLosses: v.union(v.number(), v.null()),
  regularSeasonTies: v.union(v.number(), v.null()),
  pointsFor: v.union(v.number(), v.null()),
  pointsAgainst: v.union(v.number(), v.null()),
  finalRank: v.union(v.number(), v.null()),
});

export const importLineupSlotValidator = v.object({
  externalTeamId: v.string(),
  slot: v.string(),
  playerId: v.string(),
  playerName: v.string(),
  playerPosition: v.string(),
  points: v.number(),
  status: v.union(v.literal('starter'), v.literal('bench')),
});

/** Neutral A/B Import Matchup (ADR 0008). Winner may be null (tie / incomplete). */
export const importMatchupValidator = v.object({
  week: v.number(),
  phase: v.union(v.literal('regular'), v.literal('playoff')),
  teamAExternalTeamId: v.string(),
  teamBExternalTeamId: v.string(),
  teamAScore: v.number(),
  teamBScore: v.number(),
  winnerExternalTeamId: v.union(v.string(), v.null()),
  slots: v.array(importLineupSlotValidator),
});

export const importDraftPickValidator = v.object({
  externalTeamId: v.string(),
  round: v.number(),
  pickInRound: v.number(),
  pickOverall: v.number(),
  playerId: v.string(),
  playerName: v.string(),
  playerPosition: v.string(),
});

export const importSeasonValidator = v.object({
  year: v.number(),
  provider: v.literal('nfl_fantasy'),
  externalSeasonId: v.string(),
  teams: v.array(importTeamValidator),
  matchups: v.array(importMatchupValidator),
  draftPicks: v.array(importDraftPickValidator),
});
