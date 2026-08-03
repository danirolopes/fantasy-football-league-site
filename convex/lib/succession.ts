import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';

type SuccessionHandler = {
  reassign: (
    ctx: MutationCtx,
    organizationId: string,
    fromUserId: Id<'users'>,
    toUserId: Id<'users'>
  ) => Promise<void>;
};

/** Register org-scoped resource reassignment handlers as League domain tables land. */
const SUCCESSION_HANDLERS: readonly SuccessionHandler[] = [];

export async function reassignAllOrgResources(
  ctx: MutationCtx,
  organizationId: string,
  fromUserId: Id<'users'>,
  toUserId: Id<'users'>
) {
  for (const handler of SUCCESSION_HANDLERS) {
    await handler.reassign(ctx, organizationId, fromUserId, toUserId);
  }
}
