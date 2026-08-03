import { useEffect } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { LocaleSelector } from '@/components/locale-selector';
import { getLastVisitedLeagueSlug } from '@/lib/last-visited-league';
import { api } from '../../../convex/_generated/api';

export function ProductHome({ showDirectory = false }: { showDirectory?: boolean }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useAuthActions();
  const navigate = useNavigate();
  const publicLeagues = useQuery(api.leagues.listPublicLeagues, {});
  const myLeagues = useQuery(api.leagues.listMyLeagues, isAuthenticated ? {} : 'skip');
  const isPlatformAdmin = useQuery(
    api.platform.isCurrentUserPlatformAdmin,
    isAuthenticated ? {} : 'skip'
  );

  useEffect(() => {
    if (showDirectory || isLoading || !isAuthenticated) {
      return;
    }
    if (myLeagues === undefined || myLeagues.length === 0) {
      return;
    }
    const last = getLastVisitedLeagueSlug();
    const target =
      (last && myLeagues.find((league) => league.slug === last)?.slug) ?? myLeagues[0]?.slug;
    if (target) {
      void navigate({ to: '/league/$leagueSlug', params: { leagueSlug: target } });
    }
  }, [showDirectory, isLoading, isAuthenticated, myLeagues, navigate]);

  const waitingRedirect =
    !showDirectory && isAuthenticated && myLeagues !== undefined && myLeagues.length > 0;

  return (
    <div className="min-h-screen bg-hof-paper text-hof-ink" data-testid="product-home">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-5 md:px-10">
        <p className="font-display text-sm tracking-[0.25em] text-hof-accent uppercase">
          Fantasy HoF
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <LocaleSelector className="border-hof-ink/15 bg-transparent" />
          {isPlatformAdmin ? (
            <Link
              to="/admin"
              className="font-display text-xs tracking-[0.2em] text-hof-ink/60 uppercase hover:text-hof-accent"
            >
              <T>Admin</T>
            </Link>
          ) : null}
          {isAuthenticated ? (
            <button
              type="button"
              data-testid="button-sign-out"
              className="font-display text-xs tracking-[0.2em] text-hof-ink/60 uppercase hover:text-hof-accent"
              onClick={() => void signOut()}
            >
              <T>Sign out</T>
            </button>
          ) : (
            <Link
              to="/login"
              search={{ redirect: showDirectory ? '/?directory=1' : '/' }}
              className="font-display text-xs tracking-[0.2em] text-hof-accent uppercase"
            >
              <T>Sign in</T>
            </Link>
          )}
        </div>
      </header>

      <main className="relative overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 50% at 80% 20%, hsl(var(--hof-accent) / 0.22) 0%, transparent 55%), linear-gradient(165deg, hsl(var(--hof-paper)) 0%, hsl(40 15% 93%) 55%, hsl(var(--hof-accent) / 0.12) 100%)',
          }}
        />
        <div className="relative mx-auto flex min-h-[70svh] max-w-5xl flex-col justify-end px-6 pb-16 pt-10 md:px-10 md:pb-24">
          <h1 className="font-display-heavy text-[clamp(3.5rem,12vw,7rem)] leading-[0.9] tracking-tight uppercase">
            Fantasy HoF
          </h1>
          <p className="mt-5 max-w-md font-serif text-2xl italic text-hof-ink/70">
            <T>Hall of Fame do seu Fantasy</T>
          </p>
          {!isAuthenticated ? (
            <Link
              to="/login"
              search={{ redirect: '/' }}
              className="mt-10 inline-flex w-fit border border-hof-ink bg-hof-ink px-5 py-3 font-display text-xs tracking-[0.25em] text-hof-paper uppercase"
            >
              <T>Sign in with Google</T>
            </Link>
          ) : null}
        </div>
      </main>

      <section
        id="directory"
        className="relative border-t border-hof-ink/10 bg-hof-paper px-6 py-16 md:px-10"
      >
        <div className="mx-auto max-w-5xl">
          <h2 className="font-display text-3xl tracking-wide uppercase">
            <T>Public Leagues</T>
          </h2>
          <p className="mt-2 font-serif italic text-hof-ink/60">
            <T>Browse archives open to everyone.</T>
          </p>
          {waitingRedirect || publicLeagues === undefined ? (
            <p className="mt-10 font-serif italic text-hof-ink/50">
              <T>Loading…</T>
            </p>
          ) : publicLeagues.length === 0 ? (
            <p className="mt-10 font-serif italic text-hof-ink/50">
              <T>No public Leagues yet.</T>
            </p>
          ) : (
            <ul className="mt-10 grid gap-3 sm:grid-cols-2">
              {publicLeagues.map((league) => (
                <li key={league._id}>
                  <Link
                    to="/league/$leagueSlug"
                    params={{ leagueSlug: league.slug }}
                    className="block border border-hof-ink/15 px-5 py-6 transition hover:border-hof-accent"
                    data-testid="public-league-link"
                  >
                    <span className="font-display text-2xl uppercase">{league.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {isAuthenticated && myLeagues && myLeagues.length > 0 ? (
            <div className="mt-16">
              <h2 className="font-display text-2xl tracking-wide uppercase">
                <T>Your Leagues</T>
              </h2>
              <ul className="mt-6 space-y-2">
                {myLeagues.map((league) => (
                  <li key={league._id}>
                    <Link
                      to="/league/$leagueSlug"
                      params={{ leagueSlug: league.slug }}
                      className="font-display text-lg text-hof-accent hover:underline"
                    >
                      {league.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
