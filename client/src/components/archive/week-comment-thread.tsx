import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery } from 'convex/react';
import { T, t } from 'gt-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '../../../../convex/_generated/api';
import type { Id } from '../../../../convex/_generated/dataModel';

export function WeekCommentThread({
  leagueSlug,
  leagueId,
  seasonId,
  week,
}: {
  leagueSlug: string;
  leagueId: Id<'leagues'>;
  seasonId: Id<'seasons'>;
  week: number;
}) {
  const data = useQuery(api.social.listWeekComments, { slug: leagueSlug, seasonId, week });
  const postComment = useMutation(api.social.postWeekComment);
  const deleteComment = useMutation(api.social.deleteComment);
  const [body, setBody] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (data === undefined) {
    return (
      <p className="mt-3 text-xs text-league-muted">
        <T>Loading comments…</T>
      </p>
    );
  }
  if (data === null || data.access === 'gated') {
    return null;
  }

  return (
    <div className="mt-3 border-t border-league-border/40 pt-3">
      <button
        type="button"
        className="font-display text-[10px] tracking-widest text-league-muted uppercase hover:text-league-accent"
        onClick={() => setOpen((value) => !value)}
      >
        <T>Week comments</T> ({data.comments.length})
      </button>
      {open ? (
        <div className="mt-3 space-y-3">
          <ul className="space-y-3">
            {data.comments.length === 0 ? (
              <li className="font-serif text-sm italic text-league-muted">
                <T>No comments yet.</T>
              </li>
            ) : (
              data.comments.map((comment) => (
                <li key={comment._id}>
                  <div className="flex justify-between gap-2">
                    <Link
                      to="/league/$leagueSlug/members/$userId"
                      params={{ leagueSlug, userId: comment.authorUserId }}
                      className="font-display text-xs text-league-accent"
                    >
                      {comment.authorClaimedOwnerName ?? comment.authorName ?? <T>Member</T>}
                    </Link>
                    {comment.canDelete ? (
                      <button
                        type="button"
                        className="font-display text-[10px] tracking-widest text-league-muted uppercase"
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
                  <p className="font-serif text-sm">{comment.body}</p>
                </li>
              ))
            )}
          </ul>
          {data.canComment ? (
            <div className="space-y-2">
              <label className="block">
                <span className="sr-only">
                  <T>Add a comment</T>
                </span>
                <textarea
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  rows={2}
                  className="w-full border border-league-border bg-league-bg px-2 py-1 font-serif text-sm"
                  placeholder={t('Add a comment…')}
                />
              </label>
              <Button
                size="sm"
                disabled={busy || !body.trim()}
                onClick={() => {
                  setBusy(true);
                  void postComment({ leagueId, seasonId, week, body })
                    .then(() => setBody(''))
                    .catch((error: unknown) => {
                      toast.error(error instanceof Error ? error.message : 'Could not post');
                    })
                    .finally(() => setBusy(false));
                }}
              >
                <T>Post</T>
              </Button>
            </div>
          ) : (
            <p className="font-serif text-xs italic text-league-muted">
              <T>Members can comment after joining with an Invite Link.</T>
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
