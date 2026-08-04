import { useMutation, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '../../../../convex/_generated/api';
import type { Id } from '../../../../convex/_generated/dataModel';

export function LeagueMembersPanel({ leagueId }: { leagueId: Id<'leagues'> }) {
  const members = useQuery(api.leagueMembers.listLeagueMembers, { leagueId });
  const clearMemberClaim = useMutation(api.leagueMembers.clearMemberClaim);
  const setLeagueMemberRole = useMutation(api.leagueMembers.setLeagueMemberRole);
  const removeLeagueMember = useMutation(api.leagueMembers.removeLeagueMember);

  if (members === undefined) {
    return (
      <section className="mt-12">
        <h2 className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
          <T>Members</T>
        </h2>
        <p className="mt-2 font-serif italic text-league-muted">
          <T>Loading members…</T>
        </p>
      </section>
    );
  }

  if (members === null) {
    return null;
  }

  return (
    <section className="mt-12">
      <h2 className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
        <T>Members</T>
      </h2>
      <p className="mt-2 font-serif italic text-league-muted">
        <T>Manage roles, clear Claims, or remove Members from this League.</T>
      </p>

      {members.length === 0 ? (
        <p className="mt-4 font-serif italic text-league-muted">
          <T>No Members yet.</T>
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {members.map((member) => {
            const displayName = member.name?.trim() || member.email || member.userId;
            const isAdmin = member.role === 'admin';
            return (
              <li
                key={member.userId}
                className="border border-league-border bg-league-surface/40 px-4 py-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-display text-lg">{displayName}</p>
                    {member.email ? (
                      <p className="truncate text-sm text-league-muted">{member.email}</p>
                    ) : null}
                    <p className="mt-1 font-display text-[10px] tracking-widest text-league-accent uppercase">
                      {isAdmin ? <T>League Admin</T> : <T>Member</T>}
                    </p>
                    <p className="mt-2 font-serif text-sm italic text-league-muted">
                      {member.claimedOwnerName ? (
                        <>
                          <T>Claimed</T>: {member.claimedOwnerName}
                        </>
                      ) : (
                        <T>No Claim</T>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        void setLeagueMemberRole({
                          leagueId,
                          userId: member.userId,
                          role: isAdmin ? 'member' : 'admin',
                        })
                          .then(() =>
                            toast.success(
                              isAdmin ? 'Demoted to Member' : 'Promoted to League Admin'
                            )
                          )
                          .catch((error: unknown) => {
                            toast.error(
                              error instanceof Error ? error.message : 'Could not update role'
                            );
                          });
                      }}
                    >
                      {isAdmin ? <T>Demote</T> : <T>Make League Admin</T>}
                    </Button>
                    {member.claimedOwnerId ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void clearMemberClaim({ leagueId, userId: member.userId })
                            .then(() => toast.success('Claim cleared'))
                            .catch((error: unknown) => {
                              toast.error(
                                error instanceof Error ? error.message : 'Could not clear Claim'
                              );
                            });
                        }}
                      >
                        <T>Clear Claim</T>
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        void removeLeagueMember({ leagueId, userId: member.userId })
                          .then(() => toast.success('Member removed'))
                          .catch((error: unknown) => {
                            toast.error(
                              error instanceof Error ? error.message : 'Could not remove Member'
                            );
                          });
                      }}
                    >
                      <T>Remove</T>
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
