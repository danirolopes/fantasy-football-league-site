import { getAuthUserId } from '@convex-dev/auth/server';
import type { Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';
import { isPlatformAdmin } from './auth';
import { tenantsClient } from './tenantsClient';

export async function canBrowseLeagueArchive(
  ctx: QueryCtx,
  league: { visibility: 'public' | 'private'; organizationId: string },
  userId: Id<'users'> | null
): Promise<boolean> {
  if (league.visibility === 'public') {
    return true;
  }
  if (!userId) {
    return false;
  }
  if (await isPlatformAdmin(ctx, userId)) {
    return true;
  }
  const member = await tenantsClient.getMember(ctx, league.organizationId, userId);
  return Boolean(member);
}

export async function optionalAuthUserId(ctx: QueryCtx): Promise<Id<'users'> | null> {
  return await getAuthUserId(ctx);
}
