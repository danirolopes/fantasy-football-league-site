import { defineSchema, defineTable } from 'convex/server';
import { authTables } from '@convex-dev/auth/server';
import { v } from 'convex/values';

export const providerValidator = v.union(
  v.literal('nfl_fantasy'),
  v.literal('sleeper'),
  v.literal('espn')
);

export const leagueVisibilityValidator = v.union(v.literal('public'), v.literal('private'));

export const matchupPhaseValidator = v.union(v.literal('regular'), v.literal('playoff'));

export const lineupStatusValidator = v.union(v.literal('starter'), v.literal('bench'));

/** Placements (finalRank) only apply when `complete`. */
export const seasonStatusValidator = v.union(v.literal('complete'), v.literal('in_progress'));

const schema = defineSchema({
  ...authTables,

  users: defineTable({
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    image: v.optional(v.string()),
    emailVerificationTime: v.optional(v.float64()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.float64()),
    isAnonymous: v.optional(v.boolean()),
    onboardingStatus: v.optional(
      v.union(v.literal('pending'), v.literal('invited'), v.literal('active'))
    ),
    invitedAt: v.optional(v.number()),
    activatedAt: v.optional(v.number()),
  })
    .index('email', ['email'])
    .index('phone', ['phone']),

  impersonationSessions: defineTable({
    adminUserId: v.id('users'),
    targetUserId: v.id('users'),
    startedAt: v.number(),
    expiresAt: v.number(),
    endedAt: v.optional(v.number()),
  }).index('by_admin', ['adminUserId']),

  collabMarkdown: defineTable({
    organizationId: v.string(),
    documentId: v.string(),
    markdown: v.string(),
    updatedAt: v.number(),
    updatedBy: v.id('users'),
  })
    .index('by_documentId', ['documentId'])
    .index('by_org_and_document', ['organizationId', 'documentId']),

  /** League product metadata — Organization (tenants) is the tenancy boundary. */
  leagues: defineTable({
    organizationId: v.string(),
    slug: v.string(),
    name: v.string(),
    /** Tagline shown under the League name on the archive home. */
    motto: v.optional(v.string()),
    visibility: leagueVisibilityValidator,
    paletteKey: v.string(),
    /** Reusable Invite Link token; rotated by League/Platform Admin. */
    inviteToken: v.optional(v.string()),
    sleeperExternalLeagueId: v.optional(v.string()),
    sleeperSyncLastSuccessAt: v.optional(v.number()),
    sleeperSyncLastAttemptAt: v.optional(v.number()),
    sleeperSyncLastError: v.optional(v.string()),
    /** ESPN Fantasy league id after a successful history import (no sync fields). */
    espnExternalLeagueId: v.optional(v.string()),
  })
    .index('by_organization', ['organizationId'])
    .index('by_slug', ['slug'])
    .index('by_visibility', ['visibility'])
    .index('by_invite_token', ['inviteToken']),

  seasons: defineTable({
    leagueId: v.id('leagues'),
    year: v.number(),
    provider: providerValidator,
    externalSeasonId: v.string(),
    /** Absent on legacy rows — treat as complete unless inferred otherwise. */
    status: v.optional(seasonStatusValidator),
  })
    .index('by_league', ['leagueId'])
    .index('by_league_and_year', ['leagueId', 'year']),

  owners: defineTable({
    leagueId: v.id('leagues'),
    displayName: v.string(),
    /** URL segment under `/owners/:ownerSlug` and `/teams/:ownerSlug`. */
    slug: v.optional(v.string()),
  })
    .index('by_league', ['leagueId'])
    .index('by_league_and_slug', ['leagueId', 'slug']),

  ownerProviderRefs: defineTable({
    leagueId: v.id('leagues'),
    ownerId: v.id('owners'),
    provider: providerValidator,
    externalId: v.string(),
  })
    .index('by_owner', ['ownerId'])
    .index('by_league_provider_external', ['leagueId', 'provider', 'externalId']),

  teams: defineTable({
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    ownerId: v.id('owners'),
    name: v.string(),
    logoPath: v.optional(v.string()),
    externalTeamId: v.string(),
    regularSeasonRank: v.optional(v.number()),
    regularSeasonWins: v.optional(v.number()),
    regularSeasonLosses: v.optional(v.number()),
    regularSeasonTies: v.optional(v.number()),
    pointsFor: v.optional(v.number()),
    pointsAgainst: v.optional(v.number()),
    finalRank: v.optional(v.number()),
    moves: v.optional(v.number()),
    trades: v.optional(v.number()),
  })
    .index('by_season', ['seasonId'])
    .index('by_owner', ['ownerId'])
    .index('by_league', ['leagueId'])
    .index('by_season_and_external', ['seasonId', 'externalTeamId']),

  matchups: defineTable({
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    week: v.number(),
    phase: matchupPhaseValidator,
    teamAId: v.id('teams'),
    teamBId: v.id('teams'),
    teamAScore: v.number(),
    teamBScore: v.number(),
    winnerTeamId: v.optional(v.id('teams')),
  })
    .index('by_season', ['seasonId'])
    .index('by_season_and_week', ['seasonId', 'week'])
    .index('by_league', ['leagueId']),

  lineupSlots: defineTable({
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    matchupId: v.id('matchups'),
    teamId: v.id('teams'),
    slot: v.string(),
    playerId: v.string(),
    playerName: v.string(),
    playerPosition: v.string(),
    points: v.number(),
    status: lineupStatusValidator,
  })
    .index('by_matchup', ['matchupId'])
    .index('by_matchup_and_team', ['matchupId', 'teamId']),

  draftPicks: defineTable({
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    teamId: v.id('teams'),
    round: v.number(),
    pickInRound: v.number(),
    pickOverall: v.number(),
    playerId: v.string(),
    playerName: v.string(),
    playerPosition: v.string(),
  })
    .index('by_season', ['seasonId'])
    .index('by_season_and_overall', ['seasonId', 'pickOverall']),

  claims: defineTable({
    leagueId: v.id('leagues'),
    userId: v.id('users'),
    ownerId: v.id('owners'),
  })
    .index('by_league_and_user', ['leagueId', 'userId'])
    .index('by_league_and_owner', ['leagueId', 'ownerId']),

  comments: defineTable({
    leagueId: v.id('leagues'),
    authorUserId: v.id('users'),
    body: v.string(),
    createdAt: v.number(),
    targetType: v.union(v.literal('matchup'), v.literal('week')),
    matchupId: v.optional(v.id('matchups')),
    seasonId: v.optional(v.id('seasons')),
    week: v.optional(v.number()),
  })
    .index('by_matchup', ['matchupId'])
    .index('by_season_and_week', ['seasonId', 'week'])
    .index('by_league', ['leagueId']),

  reactions: defineTable({
    leagueId: v.id('leagues'),
    userId: v.id('users'),
    createdAt: v.number(),
    /** Stable key for a notable moment, e.g. `matchup:<id>` or `top_score:<matchupId>:<ownerId>`. */
    momentKey: v.string(),
    emoji: v.string(),
  })
    .index('by_league_and_moment', ['leagueId', 'momentKey'])
    .index('by_user_moment_emoji', ['userId', 'momentKey', 'emoji']),
});

export default schema;
