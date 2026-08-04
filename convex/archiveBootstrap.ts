import { v } from 'convex/values';
import { internalMutation, internalQuery } from './_generated/server';
import { bootstrapPlatformAdmin } from './lib/auth';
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

/** Resolve an existing League by slug for import scripts (internal only). */
export const getLeagueBySlug = internalQuery({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      leagueId: v.id('leagues'),
      slug: v.string(),
      name: v.string(),
      sleeperExternalLeagueId: v.union(v.string(), v.null()),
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
