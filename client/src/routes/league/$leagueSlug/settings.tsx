import { useEffect, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { toast } from 'sonner';
import { LeagueMembersPanel } from '@/components/archive/league-members-panel';
import { OwnerMergePanel } from '@/components/archive/owner-merge-panel';
import { applyServerErrors, getSubmitErrorMessage, useAppForm } from '@/components/form';
import { Button } from '@/components/ui/button';
import { api } from '../../../../../convex/_generated/api';
import type { Id } from '../../../../../convex/_generated/dataModel';
import {
  updateLeagueProfileSchema,
  type UpdateLeagueProfileValues,
} from '../../../../../convex/lib/forms';

export const Route = createFileRoute('/league/$leagueSlug/settings')({
  component: LeagueSettingsPage,
});

function LeagueIdentityForm({
  leagueId,
  initialName,
  initialMotto,
}: {
  leagueId: Id<'leagues'>;
  initialName: string;
  initialMotto: string;
}) {
  const updateProfile = useMutation(api.leagues.updateLeagueProfile);

  const form = useAppForm<UpdateLeagueProfileValues>({
    defaultValues: {
      name: initialName,
      motto: initialMotto,
    },
    onSubmit: async ({ value }) => {
      try {
        await updateProfile({ leagueId, name: value.name, motto: value.motto });
        toast.success('League updated');
      } catch (error) {
        if (!applyServerErrors(form, error)) {
          toast.error(getSubmitErrorMessage(error, 'Failed to update League'));
        }
      }
    },
  });

  const { fields } = form;

  return (
    <form.FormShell className="mt-4 gap-3">
      <fields.Text
        name="name"
        label="League name"
        validation={updateLeagueProfileSchema.shape.name}
        data-testid="input-league-name"
      />
      <fields.Text
        name="motto"
        label="Motto"
        description="Shown under the League name on the archive home. Leave empty for the default."
        placeholder="The chronicle of champions — each title a chapter."
        validation={updateLeagueProfileSchema.shape.motto}
        data-testid="input-league-motto"
      />
      <div>
        <form.SubmitButton data-testid="button-save-league-profile">Save</form.SubmitButton>
      </div>
    </form.FormShell>
  );
}

function LeagueSettingsPage() {
  const { leagueSlug } = Route.useParams();
  const league = useQuery(api.leagues.getBySlug, { slug: leagueSlug });
  const claimState = useQuery(api.claims.getClaimPromptState, { slug: leagueSlug });
  const ensureInvite = useMutation(api.inviteLinks.ensureInviteLink);
  const rotateInvite = useMutation(api.inviteLinks.rotateInviteLink);
  const setVisibility = useMutation(api.leagues.setLeagueVisibility);
  const [path, setPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const leagueId = league?.access === 'full' ? league.league._id : null;
  const invite = useQuery(api.inviteLinks.getLeagueInviteLink, leagueId ? { leagueId } : 'skip');

  useEffect(() => {
    if (invite?.path) {
      setPath(invite.path);
    }
  }, [invite?.path]);

  if (league === undefined || claimState === undefined) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading…</T>
      </div>
    );
  }

  if (league === null || league.access === 'gated') {
    return (
      <div className="px-6 py-20 font-serif italic text-league-muted">
        <T>This archive is unavailable.</T>
      </div>
    );
  }

  const isAdmin = Boolean(claimState?.isLeagueAdmin || claimState?.isPlatformAdmin);
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16">
        <h1 className="font-display-heavy text-4xl uppercase">
          <T>League settings</T>
        </h1>
        <p className="mt-4 font-serif italic text-league-muted">
          <T>
            Only League Admins can manage League identity, Members, Invite Link, visibility, and
            Owner merges.
          </T>
        </p>
      </div>
    );
  }

  const absolute =
    typeof window !== 'undefined' && path ? `${window.location.origin}${path}` : path;
  const visibility = league.league.visibility;

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="font-display-heavy text-4xl uppercase">
        <T>League settings</T>
      </h1>

      <section className="mt-10">
        <h2 className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
          <T>League identity</T>
        </h2>
        <p className="mt-2 font-serif italic text-league-muted">
          <T>
            The name and Motto shown across the archive. Links keep working — the slug never
            changes.
          </T>
        </p>
        <LeagueIdentityForm
          leagueId={league.league._id}
          initialName={league.league.name}
          initialMotto={league.league.motto ?? ''}
        />
      </section>

      <section className="mt-12">
        <h2 className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
          <T>Visibility</T>
        </h2>
        <p className="mt-2 font-serif italic text-league-muted">
          <T>Public Leagues appear in the directory. Private history is Members-only.</T>
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            variant={visibility === 'public' ? 'default' : 'outline'}
            disabled={busy || visibility === 'public'}
            onClick={() => {
              setBusy(true);
              void setVisibility({ leagueId: league.league._id, visibility: 'public' })
                .then(() => toast.success('League is public'))
                .catch((error: unknown) => {
                  toast.error(error instanceof Error ? error.message : 'Could not update');
                })
                .finally(() => setBusy(false));
            }}
          >
            <T>Public</T>
          </Button>
          <Button
            type="button"
            variant={visibility === 'private' ? 'default' : 'outline'}
            disabled={busy || visibility === 'private'}
            onClick={() => {
              setBusy(true);
              void setVisibility({ leagueId: league.league._id, visibility: 'private' })
                .then(() => toast.success('League is private'))
                .catch((error: unknown) => {
                  toast.error(error instanceof Error ? error.message : 'Could not update');
                })
                .finally(() => setBusy(false));
            }}
          >
            <T>Private</T>
          </Button>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
          <T>Invite Link</T>
        </h2>
        <p className="mt-2 font-serif italic text-league-muted">
          <T>Reusable link — rotate anytime to invalidate the old one.</T>
        </p>
        {path || invite?.path ? (
          <>
            <code className="mt-4 block break-all border border-league-border bg-league-bg px-3 py-3 text-sm">
              {absolute ?? path}
            </code>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (absolute) {
                    void navigator.clipboard.writeText(absolute);
                    toast.success('Copied');
                  }
                }}
              >
                <T>Copy</T>
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  void rotateInvite({ leagueId: league.league._id })
                    .then((result) => {
                      setPath(result.path);
                      toast.success('Invite Link rotated');
                    })
                    .catch((error: unknown) => {
                      toast.error(error instanceof Error ? error.message : 'Could not rotate');
                    })
                    .finally(() => setBusy(false));
                }}
              >
                <T>Rotate</T>
              </Button>
            </div>
          </>
        ) : (
          <Button
            className="mt-4"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void ensureInvite({ leagueId: league.league._id })
                .then((result) => setPath(result.path))
                .catch((error: unknown) => {
                  toast.error(error instanceof Error ? error.message : 'Not allowed');
                })
                .finally(() => setBusy(false));
            }}
          >
            <T>Show Invite Link</T>
          </Button>
        )}
      </section>

      <LeagueMembersPanel leagueId={league.league._id} />

      <OwnerMergePanel leagueId={league.league._id} />

      <p className="mt-10 font-serif text-sm italic text-league-muted">
        <T>If both Owners are Claimed, clear a Claim in Members above before merging.</T>
      </p>
    </div>
  );
}
