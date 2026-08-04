import { Link } from '@tanstack/react-router';
import { useConvexAuth, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { ProductHeader } from '@/components/product-header';
import { api } from '../../../convex/_generated/api';

export function LeagueDirectory() {
  const { isAuthenticated } = useConvexAuth();
  const publicLeagues = useQuery(api.leagues.listPublicLeagues, {});
  const myLeagues = useQuery(api.leagues.listMyLeagues, isAuthenticated ? {} : 'skip');

  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="league-directory">
      <ProductHeader signInRedirect="/leagues" />

      <main className="mx-auto max-w-5xl px-6 pb-20 pt-10 md:px-10">
        <h1 className="font-display-heavy text-3xl tracking-tight uppercase md:text-4xl">
          <T>Public Leagues</T>
        </h1>
        <p className="mt-3 font-serif text-xl italic text-foreground/70">
          <T>Browse archives open to everyone.</T>
        </p>

        {publicLeagues === undefined ? (
          <p className="mt-10 font-serif italic text-muted-foreground">
            <T>Loading…</T>
          </p>
        ) : publicLeagues.length === 0 ? (
          <div className="mt-10 space-y-2">
            <p className="font-medium text-foreground/80">
              <T>No public Leagues yet</T>
            </p>
            <p className="font-serif italic text-muted-foreground">
              <T>Public archives will appear here when a League Admin opens one.</T>
            </p>
          </div>
        ) : (
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {publicLeagues.map((league) => (
              <li key={league._id}>
                <Link
                  to="/league/$leagueSlug"
                  params={{ leagueSlug: league.slug }}
                  className="block border border-foreground/15 px-5 py-6 transition-colors hover:border-brand"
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
                    className="font-display text-lg text-brand hover:underline"
                  >
                    {league.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {isAuthenticated && myLeagues !== undefined && myLeagues.length === 0 ? (
          <div className="mt-16 space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase">
              <T>Your Leagues</T>
            </h2>
            <p className="font-serif italic text-muted-foreground">
              <T>Open an Invite Link from a League Admin to join.</T>
            </p>
          </div>
        ) : null}
      </main>
    </div>
  );
}
