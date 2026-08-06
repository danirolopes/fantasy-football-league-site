/**
 * Season Teardown Policy (ADR 0008) — keyed by Provider.
 * Orchestrators call clearUntilDone, then Archive Season Writer.
 */

import { ConvexError } from 'convex/values';
import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import {
  clearSeasonDraftPicks,
  clearSeasonMatchupChunk,
  clearSeasonTeams,
} from './clearSeasonHistory';

export type ArchiveProvider = 'nfl_fantasy' | 'sleeper' | 'espn';

/** How far to tear down a Season year before re-import. */
export type SeasonTeardownPolicy = 'replaceIncludingOrphanOwners' | 'replaceChildrenKeepOwners';

export function teardownPolicyForProvider(provider: ArchiveProvider): SeasonTeardownPolicy {
  switch (provider) {
    case 'nfl_fantasy':
      return 'replaceIncludingOrphanOwners';
    case 'sleeper':
      return 'replaceChildrenKeepOwners';
    case 'espn':
      return 'replaceChildrenKeepOwners';
    default: {
      const _exhaustive: never = provider;
      return _exhaustive;
    }
  }
}

export type ClearSeasonChunkResult = {
  done: boolean;
  deletedMatchups: number;
  existed: boolean;
};

/**
 * One chunk of Season teardown for the Provider’s policy.
 * Call until `{ done: true }` before writing.
 */
export async function clearSeasonChunkForProvider(
  ctx: MutationCtx,
  args: {
    leagueId: Id<'leagues'>;
    year: number;
    provider: ArchiveProvider;
  }
): Promise<ClearSeasonChunkResult> {
  const policy = teardownPolicyForProvider(args.provider);
  const season = await ctx.db
    .query('seasons')
    .withIndex('by_league_and_year', (q) => q.eq('leagueId', args.leagueId).eq('year', args.year))
    .unique();

  if (!season) {
    return { done: true, deletedMatchups: 0, existed: false };
  }

  if (season.provider !== args.provider) {
    throw new ConvexError(
      `Season ${args.year} is ${season.provider}; refusing ${args.provider} teardown`
    );
  }

  switch (policy) {
    case 'replaceIncludingOrphanOwners':
      return await clearReplaceIncludingOrphanOwners(ctx, season._id);
    case 'replaceChildrenKeepOwners':
      return await clearReplaceChildrenKeepOwners(ctx, season._id);
    default: {
      const _exhaustive: never = policy;
      return _exhaustive;
    }
  }
}

async function clearReplaceChildrenKeepOwners(
  ctx: MutationCtx,
  seasonId: Id<'seasons'>
): Promise<ClearSeasonChunkResult> {
  const deletedMatchups = await clearSeasonMatchupChunk(ctx, seasonId);
  if (deletedMatchups > 0) {
    return { done: false, deletedMatchups, existed: true };
  }

  await clearSeasonDraftPicks(ctx, seasonId);
  await clearSeasonTeams(ctx, seasonId);
  return { done: true, deletedMatchups: 0, existed: true };
}

async function clearReplaceIncludingOrphanOwners(
  ctx: MutationCtx,
  seasonId: Id<'seasons'>
): Promise<ClearSeasonChunkResult> {
  const deletedMatchups = await clearSeasonMatchupChunk(ctx, seasonId);
  if (deletedMatchups > 0) {
    return { done: false, deletedMatchups, existed: true };
  }

  await clearSeasonDraftPicks(ctx, seasonId);
  const ownerIds = await clearSeasonTeams(ctx, seasonId);

  for (const ownerId of ownerIds) {
    const remainingTeams = await ctx.db
      .query('teams')
      .withIndex('by_owner', (q) => q.eq('ownerId', ownerId))
      .first();
    if (remainingTeams) {
      continue;
    }
    const owner = await ctx.db.get(ownerId);
    if (!owner) {
      continue;
    }
    const refs = await ctx.db
      .query('ownerProviderRefs')
      .withIndex('by_owner', (q) => q.eq('ownerId', ownerId))
      .collect();
    for (const ref of refs) {
      await ctx.db.delete(ref._id);
    }
    const ownerClaims = await ctx.db
      .query('claims')
      .withIndex('by_league_and_owner', (q) =>
        q.eq('leagueId', owner.leagueId).eq('ownerId', ownerId)
      )
      .collect();
    for (const claim of ownerClaims) {
      await ctx.db.delete(claim._id);
    }
    await ctx.db.delete(ownerId);
  }

  await ctx.db.delete(seasonId);
  return { done: true, deletedMatchups: 0, existed: true };
}
