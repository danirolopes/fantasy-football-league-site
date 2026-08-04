import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { slugifyOrganizationName } from './forms';

export function slugifyOwnerName(name: string): string {
  return slugifyOrganizationName(name) || 'owner';
}

/** Stable public slug for URLs; falls back to a name-derived slug before backfill. */
export function ownerPublicSlug(owner: Pick<Doc<'owners'>, 'displayName' | 'slug'>): string {
  return owner.slug ?? slugifyOwnerName(owner.displayName);
}

export async function allocateOwnerSlug(
  ctx: Pick<MutationCtx, 'db'>,
  leagueId: Id<'leagues'>,
  displayName: string,
  excludeOwnerId?: Id<'owners'>
): Promise<string> {
  const base = slugifyOwnerName(displayName);
  let candidate = base;
  let suffix = 2;

  for (;;) {
    const existing = await ctx.db
      .query('owners')
      .withIndex('by_league_and_slug', (q) => q.eq('leagueId', leagueId).eq('slug', candidate))
      .unique();
    if (!existing || (excludeOwnerId !== undefined && existing._id === excludeOwnerId)) {
      return candidate;
    }
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function findOwnerBySlug(
  ctx: Pick<QueryCtx, 'db'>,
  leagueId: Id<'leagues'>,
  ownerSlug: string
): Promise<Doc<'owners'> | null> {
  const indexed = await ctx.db
    .query('owners')
    .withIndex('by_league_and_slug', (q) => q.eq('leagueId', leagueId).eq('slug', ownerSlug))
    .unique();
  if (indexed) {
    return indexed;
  }

  // Pre-backfill rows may lack `slug`; match the derived name slug once.
  const owners = await ctx.db
    .query('owners')
    .withIndex('by_league', (q) => q.eq('leagueId', leagueId))
    .collect();
  const matches = owners.filter((owner) => ownerPublicSlug(owner) === ownerSlug);
  return matches[0] ?? null;
}
