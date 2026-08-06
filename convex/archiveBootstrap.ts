import { v } from 'convex/values';
import { internalMutation, internalQuery } from './_generated/server';
import { bootstrapPlatformAdmin } from './lib/auth';
import {
  clearSeasonDraftPicks,
  clearSeasonMatchupChunk,
  clearSeasonTeams,
} from './lib/clearSeasonHistory';
import { generateInviteToken } from './lib/inviteToken';
import { ensureUserByEmail, normalizeEmail } from './lib/users';
import { tenantsClient } from './lib/tenantsClient';

const FALLBACK_PLATFORM_ADMIN_EMAIL = 'platform@example.com';

/** First allowlisted email so bootstrapPlatformAdmin can grant platform_admin on prod. */
function bootstrapActorEmail(): string {
  const raw = process.env.PLATFORM_ADMIN_EMAILS ?? FALLBACK_PLATFORM_ADMIN_EMAIL;
  const first = raw
    .split(',')
    .map((email) => email.trim())
    .find(Boolean);
  return first ? normalizeEmail(first) : FALLBACK_PLATFORM_ADMIN_EMAIL;
}

const WYML = {
  name: 'Watch Your Mouth',
  slug: 'wyml',
  paletteKey: 'wyml',
} as const;

/** Acceptance League for ESPN history import (provision once; importer does not bootstrap). */
const ESPORTES_AMERICANOS = {
  name: 'Esportes Americanos',
  slug: 'esportes-americanos',
  paletteKey: 'wyml',
} as const;

/** Resolve an existing League by slug for import scripts (internal only). */
export const getLeagueBySlug = internalQuery({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      leagueId: v.id('leagues'),
      slug: v.string(),
      name: v.string(),
      sleeperExternalLeagueId: v.union(v.string(), v.null()),
      espnExternalLeagueId: v.union(v.string(), v.null()),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }
    return {
      leagueId: league._id,
      slug: league.slug,
      name: league.name,
      sleeperExternalLeagueId: league.sleeperExternalLeagueId ?? null,
      espnExternalLeagueId: league.espnExternalLeagueId ?? null,
    };
  },
});

/**
 * Idempotent: ensure Organization + public League for Watch Your Mouth.
 * For local bootstrap / import scripts (internal only).
 */
export const ensureWatchYourMouthLeague = internalMutation({
  args: {},
  returns: v.object({
    organizationId: v.string(),
    leagueId: v.id('leagues'),
    slug: v.string(),
    created: v.boolean(),
  }),
  handler: async (ctx) => {
    const { user: platformUser } = await ensureUserByEmail(
      ctx,
      bootstrapActorEmail(),
      'Platform Admin'
    );
    await bootstrapPlatformAdmin(ctx, platformUser._id);

    const existingLeague = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', WYML.slug))
      .unique();
    if (existingLeague) {
      if (!existingLeague.inviteToken) {
        await ctx.db.patch(existingLeague._id, { inviteToken: generateInviteToken() });
      }
      return {
        organizationId: existingLeague.organizationId,
        leagueId: existingLeague._id,
        slug: existingLeague.slug,
        created: false,
      };
    }

    const existingOrg = await tenantsClient.getOrganizationBySlug(ctx, WYML.slug);
    const organizationId =
      existingOrg?._id ??
      (await tenantsClient.createOrganization(ctx, platformUser._id, WYML.name, {
        slug: WYML.slug,
      }));

    const leagueId = await ctx.db.insert('leagues', {
      organizationId,
      slug: WYML.slug,
      name: WYML.name,
      visibility: 'public',
      paletteKey: WYML.paletteKey,
      inviteToken: generateInviteToken(),
    });

    return {
      organizationId,
      leagueId,
      slug: WYML.slug,
      created: true,
    };
  },
});

/**
 * Chunked wipe of Esportes Americanos archive + League row (local acceptance).
 * Call until `{ done: true }`, then `ensureEsportesAmericanosLeague` + import.
 * Leaves the tenants Organization in place so ensure can reuse its slug.
 */
export const wipeEsportesAmericanosLeagueChunk = internalMutation({
  args: {},
  returns: v.object({
    done: v.boolean(),
    phase: v.string(),
    deleted: v.number(),
  }),
  handler: async (ctx) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', ESPORTES_AMERICANOS.slug))
      .unique();
    if (!league) {
      return { done: true, phase: 'absent', deleted: 0 };
    }

    const season = await ctx.db
      .query('seasons')
      .withIndex('by_league', (q) => q.eq('leagueId', league._id))
      .first();
    if (season) {
      const deletedMatchups = await clearSeasonMatchupChunk(ctx, season._id);
      if (deletedMatchups > 0) {
        return { done: false, phase: 'matchups', deleted: deletedMatchups };
      }
      await clearSeasonDraftPicks(ctx, season._id);
      await clearSeasonTeams(ctx, season._id);
      await ctx.db.delete(season._id);
      return { done: false, phase: 'season', deleted: 1 };
    }

    const OWNER_CHUNK = 40;
    const owners = await ctx.db
      .query('owners')
      .withIndex('by_league', (q) => q.eq('leagueId', league._id))
      .take(OWNER_CHUNK);
    if (owners.length > 0) {
      let deleted = 0;
      for (const owner of owners) {
        const refs = await ctx.db
          .query('ownerProviderRefs')
          .withIndex('by_owner', (q) => q.eq('ownerId', owner._id))
          .collect();
        for (const ref of refs) {
          await ctx.db.delete(ref._id);
          deleted += 1;
        }
        const ownerClaims = await ctx.db
          .query('claims')
          .withIndex('by_league_and_owner', (q) =>
            q.eq('leagueId', league._id).eq('ownerId', owner._id)
          )
          .collect();
        for (const claim of ownerClaims) {
          await ctx.db.delete(claim._id);
          deleted += 1;
        }
        await ctx.db.delete(owner._id);
        deleted += 1;
      }
      return { done: false, phase: 'owners', deleted };
    }

    // Residual league-scoped rows (comments/reactions) if any.
    const comments = await ctx.db
      .query('comments')
      .withIndex('by_league', (q) => q.eq('leagueId', league._id))
      .take(50);
    if (comments.length > 0) {
      for (const comment of comments) {
        await ctx.db.delete(comment._id);
      }
      return { done: false, phase: 'comments', deleted: comments.length };
    }

    const reactions = await ctx.db
      .query('reactions')
      .withIndex('by_league_and_moment', (q) => q.eq('leagueId', league._id))
      .take(50);
    if (reactions.length > 0) {
      for (const reaction of reactions) {
        await ctx.db.delete(reaction._id);
      }
      return { done: false, phase: 'reactions', deleted: reactions.length };
    }

    await ctx.db.delete(league._id);
    return { done: true, phase: 'league', deleted: 1 };
  },
});

/**
 * Idempotent: ensure Organization + public League for Esportes Americanos.
 * Platform-style bootstrap for the ESPN import acceptance target (not called by import:espn).
 */
export const ensureEsportesAmericanosLeague = internalMutation({
  args: {},
  returns: v.object({
    organizationId: v.string(),
    leagueId: v.id('leagues'),
    slug: v.string(),
    created: v.boolean(),
  }),
  handler: async (ctx) => {
    const { user: platformUser } = await ensureUserByEmail(
      ctx,
      bootstrapActorEmail(),
      'Platform Admin'
    );
    await bootstrapPlatformAdmin(ctx, platformUser._id);

    const existingLeague = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', ESPORTES_AMERICANOS.slug))
      .unique();
    if (existingLeague) {
      if (!existingLeague.inviteToken) {
        await ctx.db.patch(existingLeague._id, { inviteToken: generateInviteToken() });
      }
      return {
        organizationId: existingLeague.organizationId,
        leagueId: existingLeague._id,
        slug: existingLeague.slug,
        created: false,
      };
    }

    const existingOrg = await tenantsClient.getOrganizationBySlug(ctx, ESPORTES_AMERICANOS.slug);
    const organizationId =
      existingOrg?._id ??
      (await tenantsClient.createOrganization(ctx, platformUser._id, ESPORTES_AMERICANOS.name, {
        slug: ESPORTES_AMERICANOS.slug,
      }));

    const leagueId = await ctx.db.insert('leagues', {
      organizationId,
      slug: ESPORTES_AMERICANOS.slug,
      name: ESPORTES_AMERICANOS.name,
      visibility: 'public',
      paletteKey: ESPORTES_AMERICANOS.paletteKey,
      inviteToken: generateInviteToken(),
    });

    return {
      organizationId,
      leagueId,
      slug: ESPORTES_AMERICANOS.slug,
      created: true,
    };
  },
});
