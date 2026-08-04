import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server';
import { isPlatformAdmin, requireUserId } from './lib/auth';
import { generateInviteToken } from './lib/inviteToken';
import { optionalAuthUserId } from './lib/leagueArchiveAccess';
import {
  addLeagueMemberFromInvite,
  isLeagueAdmin,
  requireLeagueAdminOrPlatformAdmin,
  resolveJoinRole,
} from './lib/leagueMembership';
import { markUserActive } from './lib/onboarding';
import { tenantsClient } from './lib/tenantsClient';

type DbCtx = QueryCtx | MutationCtx;

async function findLeagueByInviteToken(ctx: DbCtx, token: string): Promise<Doc<'leagues'> | null> {
  return await ctx.db
    .query('leagues')
    .withIndex('by_invite_token', (q) => q.eq('inviteToken', token))
    .unique();
}

export async function ensureLeagueInviteToken(
  ctx: MutationCtx,
  leagueId: Id<'leagues'>
): Promise<string> {
  const league = await ctx.db.get(leagueId);
  if (!league) {
    throw new ConvexError('League not found');
  }
  if (league.inviteToken) {
    return league.inviteToken;
  }
  const token = generateInviteToken();
  await ctx.db.patch(leagueId, { inviteToken: token });
  return token;
}

export const getInvitePreview = query({
  args: { token: v.string() },
  returns: v.union(
    v.object({
      leagueName: v.string(),
      leagueSlug: v.string(),
      visibility: v.union(v.literal('public'), v.literal('private')),
      motto: v.union(v.string(), v.null()),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await findLeagueByInviteToken(ctx, args.token);
    if (!league) {
      return null;
    }
    return {
      leagueName: league.name,
      leagueSlug: league.slug,
      visibility: league.visibility,
      motto: league.motto ?? null,
    };
  },
});

export const getLeagueInviteLink = query({
  args: { leagueId: v.id('leagues') },
  returns: v.union(
    v.object({
      token: v.string(),
      path: v.string(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await optionalAuthUserId(ctx);
    if (!userId) {
      return null;
    }
    const league = await ctx.db.get(args.leagueId);
    if (!league?.inviteToken) {
      return null;
    }
    if (!(await isLeagueAdmin(ctx, league.organizationId, userId))) {
      return null;
    }
    return { token: league.inviteToken, path: `/invite/${league.inviteToken}` };
  },
});

export const rotateInviteLink = mutation({
  args: { leagueId: v.id('leagues') },
  returns: v.object({ token: v.string(), path: v.string() }),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);
    const token = generateInviteToken();
    await ctx.db.patch(args.leagueId, { inviteToken: token });
    return { token, path: `/invite/${token}` };
  },
});

export const ensureInviteLink = mutation({
  args: { leagueId: v.id('leagues') },
  returns: v.object({ token: v.string(), path: v.string() }),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);
    const token = await ensureLeagueInviteToken(ctx, args.leagueId);
    return { token, path: `/invite/${token}` };
  },
});

export const redeemInviteLink = mutation({
  args: { token: v.string() },
  returns: v.object({
    leagueSlug: v.string(),
    leagueId: v.id('leagues'),
    role: v.union(v.literal('admin'), v.literal('member')),
    alreadyMember: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const league = await findLeagueByInviteToken(ctx, args.token);
    if (!league) {
      throw new ConvexError('Invalid Invite Link');
    }

    if (await isPlatformAdmin(ctx, userId)) {
      await markUserActive(ctx, userId);
      return {
        leagueSlug: league.slug,
        leagueId: league._id,
        role: 'admin' as const,
        alreadyMember: true,
      };
    }

    const existing = await tenantsClient.getMember(ctx, league.organizationId, userId);
    if (existing && (existing.status ?? 'active') === 'active') {
      await markUserActive(ctx, userId);
      return {
        leagueSlug: league.slug,
        leagueId: league._id,
        role: existing.role as 'admin' | 'member',
        alreadyMember: true,
      };
    }

    const role = await resolveJoinRole(ctx, league.organizationId);
    const result = await addLeagueMemberFromInvite(ctx, {
      organizationId: league.organizationId,
      userId,
      role,
    });
    await markUserActive(ctx, userId);

    return {
      leagueSlug: league.slug,
      leagueId: league._id,
      role: result.role,
      alreadyMember: result.alreadyMember,
    };
  },
});
