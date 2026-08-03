import { v } from 'convex/values';
import { internalMutation } from './_generated/server';
import { bootstrapPlatformAdmin } from './lib/auth';
import { generateInviteToken } from './lib/inviteToken';
import { ensureUserByEmail } from './lib/users';
import { tenantsClient } from './lib/tenantsClient';

const PLATFORM_ADMIN_EMAIL = 'platform@example.com';

const WYML = {
  name: 'Watch Your Mouth',
  slug: 'watch-your-mouth',
  paletteKey: 'wyml',
} as const;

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
      PLATFORM_ADMIN_EMAIL,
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
