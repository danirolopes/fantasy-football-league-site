import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';

/**
 * Matchups (+ lineup slots) per clear chunk — stay under Convex 4096-read limit.
 * ~48 matchups × ~45 slots ≈ 2.2k ops (headroom under 4096).
 */
export const CLEAR_MATCHUP_CHUNK = 48;

/**
 * Delete a batch of matchups (and their lineup slots) for a Season.
 * Returns how many matchups were removed.
 */
export async function clearSeasonMatchupChunk(
  ctx: MutationCtx,
  seasonId: Id<'seasons'>,
  limit = CLEAR_MATCHUP_CHUNK
): Promise<number> {
  const matchups = await ctx.db
    .query('matchups')
    .withIndex('by_season', (q) => q.eq('seasonId', seasonId))
    .take(limit);

  for (const matchup of matchups) {
    const slots = await ctx.db
      .query('lineupSlots')
      .withIndex('by_matchup', (q) => q.eq('matchupId', matchup._id))
      .collect();
    for (const slot of slots) {
      await ctx.db.delete(slot._id);
    }
    await ctx.db.delete(matchup._id);
  }

  return matchups.length;
}

/** Delete all draft picks for a Season. */
export async function clearSeasonDraftPicks(
  ctx: MutationCtx,
  seasonId: Id<'seasons'>
): Promise<void> {
  const draftPicks = await ctx.db
    .query('draftPicks')
    .withIndex('by_season', (q) => q.eq('seasonId', seasonId))
    .collect();
  for (const pick of draftPicks) {
    await ctx.db.delete(pick._id);
  }
}

/** Delete all Teams for a Season (Owners are left for the caller). */
export async function clearSeasonTeams(
  ctx: MutationCtx,
  seasonId: Id<'seasons'>
): Promise<Id<'owners'>[]> {
  const teams = await ctx.db
    .query('teams')
    .withIndex('by_season', (q) => q.eq('seasonId', seasonId))
    .collect();
  const ownerIds = [...new Set(teams.map((team) => team.ownerId))];
  for (const team of teams) {
    await ctx.db.delete(team._id);
  }
  return ownerIds;
}
