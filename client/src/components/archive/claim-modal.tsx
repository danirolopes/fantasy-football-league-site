import { useState } from 'react';
import { useMutation } from 'convex/react';
import { T } from 'gt-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { skipClaimForSession } from '@/lib/claim-skip';
import { api } from '../../../../convex/_generated/api';
import type { Id } from '../../../../convex/_generated/dataModel';

export function ClaimModal({
  open,
  leagueSlug,
  leagueId,
  unclaimedOwners,
  onClaimed,
  onSkip,
}: {
  open: boolean;
  leagueSlug: string;
  leagueId: Id<'leagues'>;
  unclaimedOwners: Array<{ ownerId: Id<'owners'>; displayName: string }>;
  onClaimed: () => void;
  onSkip: () => void;
}) {
  const claimOwner = useMutation(api.claims.claimOwner);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleSkip = () => {
    skipClaimForSession(leagueSlug);
    onSkip();
  };

  const handleClaim = async (ownerId: Id<'owners'>) => {
    setBusyId(ownerId);
    try {
      await claimOwner({ leagueId, ownerId });
      toast.success('Owner claimed');
      onClaimed();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not claim Owner');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className="max-h-[85vh] overflow-y-auto border-league-border bg-league-surface text-league-fg sm:max-w-lg [&>button]:hidden"
        onPointerDownOutside={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          handleSkip();
        }}
        data-testid="claim-modal"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase tracking-wide">
            <T>Claim your Owner</T>
          </DialogTitle>
          <DialogDescription className="font-serif text-base italic text-league-muted">
            <T>
              Mark which Owner is yours for highlights. You can skip and claim later from the Owners
              wall.
            </T>
          </DialogDescription>
        </DialogHeader>

        <ul className="mt-4 max-h-64 space-y-2 overflow-y-auto">
          {unclaimedOwners.length === 0 ? (
            <li className="font-serif text-sm italic text-league-muted">
              <T>No unclaimed Owners right now.</T>
            </li>
          ) : (
            unclaimedOwners.map((owner) => (
              <li key={owner.ownerId}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between border border-league-border px-3 py-2 text-left font-display hover:border-league-accent disabled:opacity-50"
                  disabled={busyId !== null}
                  onClick={() => void handleClaim(owner.ownerId)}
                  data-testid={`claim-owner-${owner.ownerId}`}
                >
                  <span>{owner.displayName}</span>
                  <span className="text-xs tracking-widest text-league-accent uppercase">
                    {busyId === owner.ownerId ? <T>Claiming…</T> : <T>Claim</T>}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="mt-6 flex justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={handleSkip}
            data-testid="claim-skip"
            className="font-display text-xs tracking-[0.2em] uppercase"
          >
            <T>Skip for now</T>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
