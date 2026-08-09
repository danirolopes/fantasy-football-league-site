import { useEffect, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { parseLeagueSlugFromHostname, usesLeagueHosts } from '@/lib/league-host';
import { inviteUrl, leagueUrl, loginUrl } from '@/lib/league-urls';
import {
  buildInviteDescription,
  buildOgImagePath,
  getDefaultOgImagePath,
  usePageMeta,
} from '@/lib/page-meta';
import { api } from '../../../../convex/_generated/api';

export const Route = createFileRoute('/invite/$token')({
  component: InviteRedeemPage,
});

function InviteRedeemPage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const preview = useQuery(api.inviteLinks.getInvitePreview, { token });
  const redeem = useMutation(api.inviteLinks.redeemInviteLink);
  const [redeeming, setRedeeming] = useState(false);

  const leagueName = preview?.leagueName;
  usePageMeta({
    title: leagueName,
    description: leagueName ? buildInviteDescription(leagueName, preview?.motto) : undefined,
    image: leagueName ? buildOgImagePath(leagueName) : getDefaultOgImagePath(),
    path: preview ? inviteUrl(preview.leagueSlug, token) : `/invite/${token}`,
    enabled: preview !== undefined,
  });

  // Soft-correct wrong-host Invites to the canonical League host (token stays the capability).
  useEffect(() => {
    if (!preview || !usesLeagueHosts()) {
      return;
    }
    const hostSlug = parseLeagueSlugFromHostname(window.location.hostname);
    if (hostSlug === preview.leagueSlug) {
      return;
    }
    window.location.replace(inviteUrl(preview.leagueSlug, token));
  }, [preview, token]);

  useEffect(() => {
    if (!isAuthenticated || isLoading || preview === undefined || preview === null) {
      return;
    }
    if (usesLeagueHosts()) {
      const hostSlug = parseLeagueSlugFromHostname(window.location.hostname);
      if (hostSlug !== preview.leagueSlug) {
        return;
      }
    }
    let cancelled = false;
    setRedeeming(true);
    void redeem({ token })
      .then((result) => {
        if (cancelled) {
          return;
        }
        toast.success(result.alreadyMember ? 'Welcome back' : 'You joined the League');
        if (usesLeagueHosts()) {
          window.location.assign(leagueUrl(result.leagueSlug));
          return;
        }
        void navigate({
          to: '/league/$leagueSlug',
          params: { leagueSlug: result.leagueSlug },
        });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : 'Could not redeem Invite Link');
          setRedeeming(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isLoading, preview, redeem, token, navigate]);

  if (preview === undefined || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <T>Loading invite…</T>
      </div>
    );
  }

  if (preview === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-foreground">
        <h1 className="font-display text-3xl uppercase">
          <T>Invite Link invalid</T>
        </h1>
        <p className="font-serif italic text-muted-foreground">
          <T>Ask a League Admin for a fresh Invite Link.</T>
        </p>
        <Link to="/" className="font-display text-sm tracking-widest text-brand uppercase">
          <T>Home</T>
        </Link>
      </div>
    );
  }

  if (!isAuthenticated) {
    const returnTo = inviteUrl(preview.leagueSlug, token);
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-foreground">
        <div className="max-w-md text-center">
          <p className="font-display text-xs tracking-[0.3em] text-brand uppercase">
            <T>Invite Link</T>
          </p>
          <h1 className="mt-3 font-display-heavy text-4xl uppercase">{preview.leagueName}</h1>
          <p className="mt-4 font-serif text-lg italic text-muted-foreground">
            <T>Continue with Google to join this League.</T>
          </p>
        </div>
        <Button asChild>
          <a href={loginUrl(returnTo)} data-testid="invite-signin">
            <T>Continue with Google</T>
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
      {redeeming ? <T>Joining League…</T> : <T>Almost there…</T>}
    </div>
  );
}
