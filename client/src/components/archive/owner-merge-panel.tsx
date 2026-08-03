import { useMemo, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '../../../../convex/_generated/api';
import type { Id } from '../../../../convex/_generated/dataModel';

type OwnerRow = {
  ownerId: Id<'owners'>;
  displayName: string;
  sampleTeamName: string | null;
  sampleTeamYear: number | null;
  seasonsPlayed: number;
  claimed: boolean;
};

function ownerLabel(owner: OwnerRow) {
  const teamHint =
    owner.sampleTeamName && owner.sampleTeamYear !== null
      ? `${owner.sampleTeamName} · ${owner.sampleTeamYear}`
      : owner.sampleTeamName;
  return teamHint ? `${owner.displayName} (${teamHint})` : owner.displayName;
}

export function OwnerMergePanel({ leagueId }: { leagueId: Id<'leagues'> }) {
  const ownersData = useQuery(api.owners.listOwnersForMerge, { leagueId });
  const mergeOwners = useMutation(api.owners.mergeOwners);

  const [keeperOwnerId, setKeeperOwnerId] = useState('');
  const [mergeOwnerIds, setMergeOwnerIds] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState('');
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState(false);

  const owners = useMemo(() => ownersData?.owners ?? [], [ownersData?.owners]);
  const keeper = owners.find((owner) => owner.ownerId === keeperOwnerId);

  const mergeCandidates = useMemo(() => {
    if (!keeper) {
      return [];
    }
    const needle = filter.trim().toLowerCase();
    return owners.filter((owner) => {
      if (owner.ownerId === keeper.ownerId) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        owner.displayName.toLowerCase().includes(needle) ||
        (owner.sampleTeamName?.toLowerCase().includes(needle) ?? false) ||
        (owner.sampleTeamYear !== null && String(owner.sampleTeamYear).includes(needle))
      );
    });
  }, [filter, keeper, owners]);

  const claimedInMerge = useMemo(() => {
    if (!keeper) {
      return [];
    }
    return [keeper, ...owners.filter((owner) => mergeOwnerIds.includes(owner.ownerId))]
      .filter((owner) => owner.claimed)
      .map((owner) => owner.displayName);
  }, [keeper, mergeOwnerIds, owners]);

  const tooManyClaims = claimedInMerge.length > 1;
  const canSubmit =
    Boolean(keeper) && mergeOwnerIds.length > 0 && !tooManyClaims && !busy && ownersData !== null;

  const onKeeperChange = (next: string) => {
    setKeeperOwnerId(next);
    setMergeOwnerIds((current) => current.filter((id) => id !== next));
    const owner = owners.find((row) => row.ownerId === next);
    if (owner && !displayName) {
      setDisplayName(owner.displayName);
    }
  };

  const toggleMergeOwner = (ownerId: string, checked: boolean) => {
    setMergeOwnerIds((current) =>
      checked ? [...current, ownerId] : current.filter((id) => id !== ownerId)
    );
  };

  if (ownersData === undefined) {
    return (
      <section className="mt-12">
        <h2 className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
          <T>Merge Owners</T>
        </h2>
        <p className="mt-4 font-serif text-sm italic text-league-muted">
          <T>Loading Owners…</T>
        </p>
      </section>
    );
  }

  if (ownersData === null) {
    return null;
  }

  return (
    <section className="mt-12">
      <h2 className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
        <T>Merge Owners</T>
      </h2>
      <p className="mt-2 font-serif italic text-league-muted">
        <T>
          Pick the Owner to keep, then the duplicate Owners to merge into them. Team name and year
          help tell people with the same name apart. No undo.
        </T>
      </p>

      {owners.length < 2 ? (
        <p className="mt-4 font-serif text-sm italic text-league-muted">
          <T>Need at least two Owners to merge.</T>
        </p>
      ) : (
        <div className="mt-6 space-y-5">
          <div>
            <Label
              htmlFor="merge-keeper"
              className="font-display text-xs tracking-widest uppercase"
            >
              <T>Keeper Owner</T>
            </Label>
            <select
              id="merge-keeper"
              className="mt-2 w-full border border-league-border bg-league-bg px-3 py-2 text-sm text-league-fg"
              value={keeperOwnerId}
              onChange={(event) => onKeeperChange(event.target.value)}
            >
              <option value="">— choose —</option>
              {owners.map((owner) => (
                <option key={owner.ownerId} value={owner.ownerId}>
                  {ownerLabel(owner)}
                  {owner.claimed ? ' (claimed)' : ''}
                  {owner.seasonsPlayed > 0 ? ` · ${owner.seasonsPlayed} seasons` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label
              htmlFor="merge-filter"
              className="font-display text-xs tracking-widest uppercase"
            >
              <T>Owners to merge</T>
            </Label>
            {!keeper ? (
              <p className="mt-2 font-serif text-sm italic text-league-muted">
                <T>Choose a keeper Owner first.</T>
              </p>
            ) : (
              <>
                <Input
                  id="merge-filter"
                  className="mt-2 border-league-border bg-league-bg"
                  value={filter}
                  placeholder="Filter by Owner, team, or year"
                  onChange={(event) => setFilter(event.target.value)}
                />
                <div className="mt-3 max-h-72 space-y-1 overflow-y-auto border border-league-border p-2">
                  {mergeCandidates.length === 0 ? (
                    <p className="px-2 py-3 font-serif text-sm italic text-league-muted">
                      <T>No other Owners match.</T>
                    </p>
                  ) : (
                    mergeCandidates.map((owner) => {
                      const checked = mergeOwnerIds.includes(owner.ownerId);
                      const checkboxId = `merge-owner-${owner.ownerId}`;
                      return (
                        <label
                          key={owner.ownerId}
                          htmlFor={checkboxId}
                          className="flex cursor-pointer items-start gap-3 px-2 py-2 hover:bg-league-fg/5"
                        >
                          <Checkbox
                            id={checkboxId}
                            checked={checked}
                            className="mt-0.5"
                            onCheckedChange={(value) =>
                              toggleMergeOwner(owner.ownerId, value === true)
                            }
                          />
                          <span className="min-w-0 text-sm text-league-fg">
                            <span className="font-medium">{owner.displayName}</span>
                            {owner.sampleTeamName && owner.sampleTeamYear !== null ? (
                              <span className="mt-0.5 block text-league-muted">
                                {owner.sampleTeamName} · {owner.sampleTeamYear}
                                {owner.claimed ? ' · claimed' : ''}
                                {owner.seasonsPlayed > 1 ? ` · ${owner.seasonsPlayed} seasons` : ''}
                              </span>
                            ) : (
                              <span className="mt-0.5 block text-league-muted">
                                {owner.claimed ? 'claimed' : 'no team sample'}
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
                {mergeOwnerIds.length > 0 ? (
                  <p className="mt-2 font-serif text-sm text-league-muted">
                    {mergeOwnerIds.length} Owner{mergeOwnerIds.length === 1 ? '' : 's'} selected
                  </p>
                ) : null}
              </>
            )}
          </div>

          <div>
            <Label htmlFor="merge-name" className="font-display text-xs tracking-widest uppercase">
              <T>Owner display name after merge</T>
            </Label>
            <Input
              id="merge-name"
              className="mt-2 border-league-border bg-league-bg"
              value={displayName}
              placeholder={keeper?.displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>

          {tooManyClaims ? (
            <p className="font-serif text-sm text-destructive">
              <T>
                More than one Claimed Owner in this selection. Remove Claims on the Owners wall
                until only one remains, then merge.
              </T>
            </p>
          ) : null}

          <Button
            type="button"
            variant="destructive"
            disabled={!canSubmit}
            onClick={() => {
              if (!keeper) {
                return;
              }
              setBusy(true);
              void mergeOwners({
                leagueId,
                survivorOwnerId: keeper.ownerId,
                loserOwnerIds: mergeOwnerIds as Id<'owners'>[],
                displayName: displayName.trim() || undefined,
              })
                .then((result) => {
                  toast.success(
                    `Merged ${result.ownersMerged} Owner${result.ownersMerged === 1 ? '' : 's'} — ${result.teamsMoved} teams moved${
                      result.claimMoved ? ', Claim kept on survivor' : ''
                    }`
                  );
                  setKeeperOwnerId('');
                  setMergeOwnerIds([]);
                  setDisplayName('');
                  setFilter('');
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
