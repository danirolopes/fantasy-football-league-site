import { Link } from '@tanstack/react-router';
import { useConvexAuth, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { T, t } from 'gt-react';
import { ArrowRight, ArrowUpRight, Trophy } from 'lucide-react';
import { ProductHeader } from '@/components/product-header';
import { api } from '../../../convex/_generated/api';

type PublicLeague = FunctionReturnType<typeof api.leagues.listPublicLeagues>[number];
type MyLeague = FunctionReturnType<typeof api.leagues.listMyLeagues>[number];

function leagueInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function leagueMeta(league: PublicLeague): string | null {
  const parts: string[] = [];
  if (league.seasonCount) {
    parts.push(
      league.seasonCount === 1 ? `1 ${t('season')}` : `${league.seasonCount} ${t('seasons')}`
    );
  }
  if (league.firstSeasonYear && league.lastSeasonYear) {
    parts.push(`${league.firstSeasonYear}–${league.lastSeasonYear}`);
  }
  if (league.ownerCount) {
    parts.push(league.ownerCount === 1 ? `1 ${t('owner')}` : `${league.ownerCount} ${t('owners')}`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

function PublicLeagueCard({ league }: { league: PublicLeague }) {
  const meta = leagueMeta(league);
  return (
    <Link
      to="/league/$leagueSlug"
      params={{ leagueSlug: league.slug }}
      data-testid="public-league-link"
      className="group relative flex h-full flex-col overflow-hidden border border-foreground/15 bg-card transition-colors hover:border-brand hover-elevate"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 100% 0%, hsl(var(--brand) / 0.14) 0%, transparent 60%)',
        }}
      />
      <div className="relative flex items-start justify-between gap-4 p-6 pb-12">
        <span
          aria-hidden
          className="flex size-12 shrink-0 items-center justify-center border border-brand/30 bg-brand/10 font-display-heavy text-base text-brand"
        >
          {leagueInitials(league.name)}
        </span>
        <ArrowUpRight
          className="size-5 text-muted-foreground transition-[transform,color] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand"
          strokeWidth={1.5}
          aria-hidden
        />
      </div>
      <div className="relative mt-auto border-t border-foreground/10 p-6 pt-5">
        <p className="font-display text-xl leading-tight uppercase">{league.name}</p>
        {league.motto ? (
          <p className="mt-2 font-serif italic text-muted-foreground">{league.motto}</p>
        ) : null}
        {meta ? <p className="mt-2 text-sm text-muted-foreground">{meta}</p> : null}
      </div>
    </Link>
  );
}

function PublicLeaguesSkeleton() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: 6 }, (_, index) => (
        <li key={index} className="h-52 animate-pulse border border-foreground/10 bg-card" />
      ))}
    </ul>
  );
}

function PublicLeaguesEmpty() {
  return (
    <div className="flex flex-col items-center gap-4 border border-dashed border-foreground/20 px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full border border-brand/30 bg-brand/10">
        <Trophy className="size-6 text-brand" strokeWidth={1.5} aria-hidden />
      </span>
      <p className="font-display text-lg tracking-wide uppercase">
        <T>No public Leagues yet</T>
      </p>
      <p className="max-w-sm font-serif italic text-muted-foreground">
        <T>Public archives will appear here when a League Admin opens one.</T>
      </p>
    </div>
  );
}

function MyLeagueCard({ league }: { league: MyLeague }) {
  return (
    <Link
      to="/league/$leagueSlug"
      params={{ leagueSlug: league.slug }}
      className="group flex items-center justify-between gap-4 border border-foreground/15 bg-card px-5 py-4 transition-colors hover:border-brand hover-elevate"
    >
      <span className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center border border-brand/30 bg-brand/10 font-display-heavy text-xs text-brand"
        >
          {leagueInitials(league.name)}
        </span>
        <span className="font-display text-lg uppercase">{league.name}</span>
      </span>
      <ArrowRight
        className="size-4 shrink-0 text-muted-foreground transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-brand"
        strokeWidth={1.5}
        aria-hidden
      />
    </Link>
  );
}

export function LeagueDirectory() {
  const { isAuthenticated } = useConvexAuth();
  const publicLeagues = useQuery(api.leagues.listPublicLeagues, {});
  const myLeagues = useQuery(api.leagues.listMyLeagues, isAuthenticated ? {} : 'skip');

  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="league-directory">
      <ProductHeader signInRedirect="/leagues" />

      <section className="relative overflow-hidden border-b border-foreground/10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 55% at 85% 10%, hsl(var(--brand) / 0.18) 0%, transparent 55%), linear-gradient(170deg, hsl(var(--background)) 0%, hsl(var(--card)) 60%, hsl(var(--brand) / 0.1) 100%)',
          }}
        />
        <div className="relative mx-auto max-w-6xl px-6 pb-14 pt-12 md:px-10 md:pt-16">
          <p className="font-display text-xs tracking-[0.3em] text-brand uppercase">
            <T>League directory</T>
          </p>
          <h1 className="mt-4 font-display-heavy text-[clamp(2.25rem,6vw,3.75rem)] leading-[0.95] tracking-tight uppercase">
            <T>Public Leagues</T>
          </h1>
          <p className="mt-4 max-w-md font-serif text-xl italic text-foreground/70">
            <T>Archives open to everyone — every season, every rivalry, preserved.</T>
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 py-12 md:px-10">
        {publicLeagues === undefined ? (
          <PublicLeaguesSkeleton />
        ) : publicLeagues.length === 0 ? (
          <PublicLeaguesEmpty />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publicLeagues.map((league) => (
              <li key={league._id}>
                <PublicLeagueCard league={league} />
              </li>
            ))}
          </ul>
        )}

        {isAuthenticated && myLeagues !== undefined ? (
          <section className="mt-16 border-t border-foreground/10 pt-10">
            <h2 className="font-display text-xs tracking-[0.3em] text-brand uppercase">
              <T>Your Leagues</T>
            </h2>
            {myLeagues.length === 0 ? (
              <p className="mt-6 font-serif italic text-muted-foreground">
                <T>Open an Invite Link from a League Admin to join.</T>
              </p>
            ) : (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {myLeagues.map((league) => (
                  <li key={league._id}>
                    <MyLeagueCard league={league} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
      </main>
    </div>
  );
}
