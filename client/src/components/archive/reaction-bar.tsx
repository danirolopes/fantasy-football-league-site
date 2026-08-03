import { useMutation, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { toast } from 'sonner';
import { api } from '../../../../convex/_generated/api';
import type { Id } from '../../../../convex/_generated/dataModel';

export function ReactionBar({
  leagueSlug,
  leagueId,
  momentKey,
}: {
  leagueSlug: string;
  leagueId: Id<'leagues'>;
  momentKey: string;
}) {
  const data = useQuery(api.social.listReactions, { slug: leagueSlug, momentKey });
  const toggle = useMutation(api.social.toggleReaction);

  if (data === undefined) {
    return (
      <div className="h-8 min-w-[6rem] animate-pulse rounded-sm bg-league-border/40" aria-busy>
        <span className="sr-only">
          <T>Loading…</T>
        </span>
      </div>
    );
  }
  if (data === null || data.access === 'gated') {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2" data-testid="reaction-bar">
      {data.counts.map((entry) => (
        <button
          key={entry.emoji}
          type="button"
          disabled={!data.canReact}
          aria-pressed={entry.reactedByMe}
          aria-label={
            entry.reactedByMe
              ? `${entry.emoji}, ${entry.count}. Remove reaction`
              : `${entry.emoji}, ${entry.count}. Add reaction`
          }
          title={data.canReact ? undefined : 'Members can react'}
          className={
            entry.reactedByMe
              ? 'inline-flex min-h-10 min-w-10 items-center gap-1 border border-league-accent bg-league-accent/15 px-2 py-1 font-display text-sm'
              : 'inline-flex min-h-10 min-w-10 items-center gap-1 border border-league-border px-2 py-1 font-display text-sm transition-colors hover:border-league-accent disabled:opacity-40'
          }
          onClick={() => {
            void toggle({ leagueId, momentKey, emoji: entry.emoji }).catch((error: unknown) => {
              toast.error(error instanceof Error ? error.message : 'Could not react');
            });
          }}
        >
          <span aria-hidden>{entry.emoji}</span>
          <span className="text-league-muted" aria-hidden>
            {entry.count}
          </span>
        </button>
      ))}
    </div>
  );
}
