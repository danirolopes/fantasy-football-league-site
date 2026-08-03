import { useMemo, useState } from 'react';
import { useMutation } from 'convex/react';
import { T } from 'gt-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '../../../../convex/_generated/api';
import type { Id } from '../../../../convex/_generated/dataModel';

type OwnerOption = {
  ownerId: Id<'owners'> | string;
  displayName: string;
  seasonsPlayed?: number;
};

export function OwnerMergePanel({
  leagueId,
  owners,
  claimedOwnerIds,
}: {
  leagueId: Id<'leagues'>;
  owners: OwnerOption[];
  claimedOwnerIds: Array<Id<'owners'> | string>;
}) {
  const mergeOwners = useMutation(api.owners.mergeOwners);
  const [survivorId, setSurvivorId] = useState('');
  const [loserId, setLoserId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);

  const claimedSet = useMemo(() => new Set(claimedOwnerIds.map(String)), [claimedOwnerIds]);

  const sorted = useMemo(
    () => [...owners].toSorted((a, b) => a.displayName.localeCompare(b.displayName)),
    [owners]
  );

  const survivor = sorted.find((o) => o.ownerId === survivorId);
  const bothClaimed =
    Boolean(survivorId) &&
    Boolean(loserId) &&
    claimedSet.has(survivorId) &&
    claimedSet.has(loserId);

  const canSubmit =
    Boolean(survivorId) && Boolean(loserId) && survivorId !== loserId && !bothClaimed && !busy;

  const onSurvivorChange = (next: string) => {
    setSurvivorId(next);
    const owner = sorted.find((o) => o.ownerId === next);
    if (owner && !displayName) {
      setDisplayName(owner.displayName);
    }
  };

  return (
    <section className="mt-12">
      <h2 className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
        <T>Merge Owners</T>
      </h2>
      <p className="mt-2 font-serif italic text-league-muted">
        <T>
          Combine two Owner records that are the same person. Teams and Provider refs move to the
          survivor. No undo.
        </T>
      </p>

      {sorted.length < 2 ? (
        <p className="mt-4 font-serif text-sm italic text-league-muted">
          <T>Need at least two Owners to merge.</T>
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          <div>
            <Label
              htmlFor="merge-survivor"
              className="font-display text-xs tracking-widest uppercase"
            >
              <T>Survivor (keep)</T>
            </Label>
            <select
              id="merge-survivor"
              className="mt-2 w-full border border-league-border bg-league-bg px-3 py-2 text-sm text-league-fg"
              value={survivorId}
              onChange={(event) => onSurvivorChange(event.target.value)}
            >
              <option value="">— choose —</option>
              {sorted.map((owner) => (
                <option key={owner.ownerId} value={owner.ownerId}>
                  {owner.displayName}
                  {claimedSet.has(String(owner.ownerId)) ? ' (claimed)' : ''}
                  {owner.seasonsPlayed !== undefined ? ` · ${owner.seasonsPlayed} seasons` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="merge-loser" className="font-display text-xs tracking-widest uppercase">
              <T>Merge away (delete)</T>
            </Label>
            <select
              id="merge-loser"
              className="mt-2 w-full border border-league-border bg-league-bg px-3 py-2 text-sm text-league-fg"
              value={loserId}
              onChange={(event) => setLoserId(event.target.value)}
            >
              <option value="">— choose —</option>
              {sorted
                .filter((owner) => owner.ownerId !== survivorId)
                .map((owner) => (
                  <option key={owner.ownerId} value={owner.ownerId}>
                    {owner.displayName}
                    {claimedSet.has(String(owner.ownerId)) ? ' (claimed)' : ''}
                    {owner.seasonsPlayed !== undefined ? ` · ${owner.seasonsPlayed} seasons` : ''}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <Label htmlFor="merge-name" className="font-display text-xs tracking-widest uppercase">
              <T>Survivor display name</T>
            </Label>
            <Input
              id="merge-name"
              className="mt-2 border-league-border bg-league-bg"
              value={displayName}
              placeholder={survivor?.displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>

          {bothClaimed ? (
            <p className="font-serif text-sm text-destructive">
              <T>Both Owners are Claimed. Remove one Claim on the Owners wall, then merge.</T>
            </p>
          ) : null}

          <Button
            type="button"
            variant="destructive"
            disabled={!canSubmit}
            onClick={() => {
              setBusy(true);
              void mergeOwners({
                leagueId,
                survivorOwnerId: survivorId as Id<'owners'>,
                loserOwnerId: loserId as Id<'owners'>,
                displayName: displayName.trim() || undefined,
              })
                .then((result) => {
                  toast.success(
                    `Merged — ${result.teamsMoved} teams moved${
                      result.claimMoved ? ', Claim kept on survivor' : ''
                    }`
                  );
                  setLoserId('');
                  setSurvivorId('');
                  setDisplayName('');
                })
                .catch((error: unknown) => {
                  toast.error(error instanceof Error ? error.message : 'Could not merge Owners');
                })
                .finally(() => setBusy(false));
            }}
          >
            <T>Merge Owners</T>
          </Button>
        </div>
      )}
    </section>
  );
}
