import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery } from 'convex/react';
import { T, t } from 'gt-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '../../../../convex/_generated/api';
import type { Id } from '../../../../convex/_generated/dataModel';

export function MatchupCommentThread({
  leagueSlug,
  leagueId,
  matchupId,
}: {
  leagueSlug: string;
  leagueId: Id<'leagues'>;
  matchupId: Id<'matchups'>;
}) {
  const data = useQuery(api.social.listMatchupComments, { slug: leagueSlug, matchupId });
  const postComment = useMutation(api.social.postMatchupComment);
  const deleteComment = useMutation(api.social.deleteComment);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  if (data === undefined) {
    return (
      <p className="text-league-muted">
        <T>Loading comments…</T>
      </p>
    );
  }
  if (data === null || data.access === 'gated') {
    return (
      <p className="mt-12 font-serif italic text-league-muted">
        <T>Comments are unavailable here.</T>
      </p>
    );
  }

  const handlePost = async () => {
    setBusy(true);
    try {
      await postComment({ leagueId, matchupId, body });
      setBody('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not post comment');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-12 border-t border-league-border pt-10" data-testid="comment-thread">
      <h2 className="font-display text-2xl tracking-wide uppercase">
        <T>Comments</T>
      </h2>
      <ul className="mt-6 space-y-5">
        {data.comments.length === 0 ? (
          <li className="font-serif italic text-league-muted">
            <T>No comments yet.</T>
          </li>
        ) : (
          data.comments.map((comment) => (
            <li key={comment._id} className="border-b border-league-border/50 pb-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  to="/league/$leagueSlug/members/$userId"
                  params={{ leagueSlug, userId: comment.authorUserId }}
                  className="font-display text-sm tracking-wide text-league-accent hover:underline"
                >
                  {comment.authorClaimedOwnerName ?? comment.authorName ?? <T>Member</T>}
                </Link>
                {comment.canDelete ? (
                  <button
                    type="button"
                    className="font-display text-[10px] tracking-widest text-league-muted uppercase hover:text-league-fg"
                    onClick={() => {
                      void deleteComment({ commentId: comment._id }).catch((error: unknown) => {
                        toast.error(
                          error instanceof Error ? error.message : 'Could not delete comment'
                        );
                      });
                    }}
                  >
                    <T>Delete</T>
                  </button>
                ) : null}
              </div>
              <p className="mt-2 font-serif text-base">{comment.body}</p>
            </li>
          ))
        )}
      </ul>

      {data.canComment ? (
        <div className="mt-6 space-y-3">
          <label className="block">
            <span className="sr-only">
              <T>Add a comment</T>
            </span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={3}
              className="w-full border border-league-border bg-league-bg px-3 py-2 font-serif text-base text-league-fg"
              placeholder={t('Add a comment…')}
              data-testid="comment-input"
            />
          </label>
          <Button
            type="button"
            disabled={busy || !body.trim()}
            onClick={() => void handlePost()}
            data-testid="comment-submit"
          >
            <T>Post comment</T>
          </Button>
        </div>
      ) : (
        <p className="mt-6 font-serif text-sm italic text-league-muted">
          <T>Members can comment after joining with an Invite Link.</T>
        </p>
      )}
    </section>
  );
}
