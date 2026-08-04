import { ConvexError } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { isPlatformAdmin } from './auth';
import { canChangeLeagueAdminRole, canRemoveLeagueMember } from './leagueAdminRules';
import { tenantsClient } from './tenantsClient';

type DbCtx = QueryCtx | MutationCtx;

type ListedMember = {
  userId: string;
  role: string;
  status?: string | null;
};

export async function listActiveOrganizationMembers(
  ctx: DbCtx,
  organizationId: string
): Promise<ListedMember[]> {
  const listed = await tenantsClient.listMembers(ctx, organizationId, { status: 'active' });
  if (Array.isArray(listed)) {
    return listed;
  }

  const all = [...listed.page];
  let cursor = listed.continueCursor;
  let isDone = listed.isDone;
  while (!isDone) {
    const next = await tenantsClient.listMembers(ctx, organizationId, {
      status: 'active',
      paginationOpts: { numItems: 100, cursor },
    });
    if (Array.isArray(next)) {
      all.push(...next);
      break;
    }
    all.push(...next.page);
    cursor = next.continueCursor;
    isDone = next.isDone;
  }
  return all;
}

export function activeLeagueAdminUserIds(members: readonly ListedMember[]): string[] {
  return members
    .filter((member) => member.role === 'admin' && (member.status ?? 'active') === 'active')
    .map((member) => member.userId);
}

export async function clearClaimForUser(
  ctx: MutationCtx,
  leagueId: Id<'leagues'>,
  userId: Id<'users'>
): Promise<boolean> {
  const claim = await ctx.db
    .query('claims')
    .withIndex('by_league_and_user', (q) => q.eq('leagueId', leagueId).eq('userId', userId))
    .unique();
  if (!claim) {
    return false;
  }
  await ctx.db.delete(claim._id);
  return true;
}

export async function assertCanSetMemberRole(
  ctx: DbCtx,
  args: {
    organizationId: string;
    actorId: Id<'users'>;
    targetUserId: Id<'users'>;
    nextRole: 'admin' | 'member';
  }
) {
  const members = await listActiveOrganizationMembers(ctx, args.organizationId);
  const target = members.find((member) => member.userId === args.targetUserId);
  if (!target) {
    throw new ConvexError('Member not found in this League');
  }

  const check = canChangeLeagueAdminRole({
    activeAdminUserIds: activeLeagueAdminUserIds(members),
    targetUserId: args.targetUserId,
    targetIsAdmin: target.role === 'admin',
    nextRole: args.nextRole,
    actorIsPlatformAdmin: await isPlatformAdmin(ctx, args.actorId),
  });
  if (!check.ok) {
    throw new ConvexError('Cannot demote the last League Admin');
  }
}

export async function assertCanRemoveMember(
  ctx: DbCtx,
  args: {
    organizationId: string;
    actorId: Id<'users'>;
    targetUserId: Id<'users'>;
  }
) {
  const members = await listActiveOrganizationMembers(ctx, args.organizationId);
  const target = members.find((member) => member.userId === args.targetUserId);
  if (!target) {
    throw new ConvexError('Member not found in this League');
  }

  const check = canRemoveLeagueMember({
    activeAdminUserIds: activeLeagueAdminUserIds(members),
    targetUserId: args.targetUserId,
    targetIsAdmin: target.role === 'admin',
    actorIsPlatformAdmin: await isPlatformAdmin(ctx, args.actorId),
  });
  if (!check.ok) {
    throw new ConvexError('Cannot remove the last League Admin');
  }
}

export async function getLeagueOrThrow(
  ctx: DbCtx,
  leagueId: Id<'leagues'>
): Promise<Doc<'leagues'>> {
  const league = await ctx.db.get(leagueId);
  if (!league) {
    throw new ConvexError('League not found');
  }
  return league;
}
