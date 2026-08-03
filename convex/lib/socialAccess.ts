import type { Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';
import { getLeagueMember } from './leagueMembership';

/** Comments/reactions: League Members only (not Platform Admin bypass). */
export async function canInteractInLeague(
  ctx: QueryCtx,
  organizationId: string,
  userId: Id<'users'> | null
): Promise<boolean> {
  if (!userId) {
    return false;
  }
  const member = await getLeagueMember(ctx, organizationId, userId);
  return Boolean(member && (member.status ?? 'active') === 'active');
}
