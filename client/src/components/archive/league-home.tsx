import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import { TeamLogo } from '@/components/archive/team-logo';
import { providerEraLabel, withEraDividers, type ArchiveProvider } from '@/lib/provider-era';

type Champion = {
  year: number;
  provider: ArchiveProvider;
  ownerId: string;
  ownerDisplayName: string;
  teamName: string;
  logoPath: string | null;
};

type OwnerWallEntry = {
  ownerId: string;
  displayName: string;
  teamName: string;
  logoPath: string | null;
  finalRank: number | null;
};

export function LeagueHomeView({
  leagueSlug,
  leagueName,
  champions,
  currentSeasonYear,
  ownerWall,
  myClaimOwnerId = null,
}: {
  leagueSlug: string;
  leagueName: string;
  champions: Champion[];
  currentSeasonYear: number | null;
  ownerWall: OwnerWallEntry[];
  myClaimOwnerId?: string | null;
}) {
  const latest = champions[0];
  const earliestYear = champions.length
    ? Math.min(...champions.map((c) => c.year))
    : currentSeasonYear;
  const timeline = withEraDividers(champions);

  return (
    <>
      <section className="relative min-h-[100svh] overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 75% 35%, hsl(var(--league-accent) / 0.18) 0%, transparent 55%), linear-gradient(165deg, hsl(var(--league-bg)) 0%, hsl(var(--league-surface)) 48%, hsl(var(--league-accent) / 0.12) 100%), repeating-linear-gradient(-14deg, transparent, transparent 26px, hsl(var(--league-fg) / 0.03) 26px, hsl(var(--league-fg) / 0.03) 27px)',
          }}
        />
        <div className="relative flex min-h-[100svh] flex-col justify-end px-6 pb-16 pt-10 md:px-14 md:pb-20">
          <p className="mb-3 font-display text-xs tracking-[0.35em] text-league-accent uppercase">
            <T>Archive</T>
            {earliestYear ? ` · ${earliestYear}` : null}
          </p>
          <h1 className="max-w-4xl font-display-heavy text-[clamp(3rem,11vw,6.5rem)] leading-[0.9] tracking-tight uppercase">
            {leagueName}
          </h1>
          <p className="mt-5 max-w-md font-serif text-xl italic text-league-fg/75">
            <T>The chronicle of champions — each title a chapter.</T>
          </p>
          {latest ? (
            <div className="mt-10 border-t border-league-accent/50 pt-8">
              <p className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
                <T>Champion</T> {latest.year}
              </p>
              <Link
                to="/league/$leagueSlug/owners/$ownerId"
                params={{ leagueSlug, ownerId: latest.ownerId }}
                className="mt-2 block font-display text-5xl font-bold hover:text-league-accent md:text-6xl"
              >
                {latest.ownerDisplayName}
              </Link>
              <p className="mt-1 font-serif text-xl italic opacity-80">{latest.teamName}</p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="relative px-6 py-20 md:px-14">
        <h2 className="mb-12 font-display text-3xl tracking-wide uppercase md:text-4xl">
          <T>Champions</T>
        </h2>
        {champions.length === 0 ? (
          <div className="space-y-3">
            <p className="font-serif italic text-league-muted">
              <T>No seasons yet.</T>
            </p>
            <Link
              to="/league/$leagueSlug/seasons"
              params={{ leagueSlug }}
              className="inline-block font-display text-xs tracking-[0.2em] text-league-accent uppercase"
            >
              <T>Browse Seasons</T>
            </Link>
          </div>
        ) : (
          <ol className="relative mx-auto max-w-2xl border-l border-league-accent/40 pl-8">
            {timeline.map((entry) => {
              if (entry.kind === 'era') {
                return (
                  <li key={`era-${entry.provider}`} className="relative mb-10 list-none">
                    <span className="font-display text-xs tracking-[0.25em] text-league-muted uppercase">
                      {providerEraLabel(entry.provider)}
                    </span>
                  </li>
                );
              }
              const c = entry.item;
              return (
                <li key={c.year} className="relative mb-14 last:mb-0">
                  <span className="absolute top-1 -left-[2.35rem] h-3 w-3 rounded-full bg-league-accent ring-4 ring-league-bg" />
                  <Link
                    to="/league/$leagueSlug/seasons/$year"
                    params={{ leagueSlug, year: String(c.year) }}
                    className="group block text-left"
                  >
                    <span className="font-display text-5xl font-bold text-league-accent/90 transition-colors group-hover:text-league-accent">
                      {c.year}
                    </span>
                    <span className="mt-2 block text-2xl font-medium">{c.ownerDisplayName}</span>
                    <span className="block text-league-muted">{c.teamName}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="border-t border-league-border px-6 py-20 md:px-14">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl tracking-wide uppercase">
            <T>Owners</T>
            {currentSeasonYear ? (
              <span className="ml-3 font-sans text-base tracking-normal text-league-muted normal-case">
                {currentSeasonYear}
              </span>
            ) : null}
          </h2>
          <Link
            to="/league/$leagueSlug/owners"
            params={{ leagueSlug }}
            className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
          >
            <T>All owners</T>
          </Link>
        </div>
        {ownerWall.length === 0 ? (
          <p className="font-serif italic text-league-muted">
            <T>No Owners for the current Season.</T>
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {ownerWall.map((owner) => {
              const isMine = myClaimOwnerId === owner.ownerId;
              return (
                <li key={owner.ownerId}>
                  <Link
                    to="/league/$leagueSlug/owners/$ownerId"
                    params={{ leagueSlug, ownerId: owner.ownerId }}
                    className={
                      isMine
                        ? 'flex flex-col gap-3 border-2 border-league-accent bg-league-accent/10 p-4 transition-colors'
                        : 'flex flex-col gap-3 border border-league-border bg-league-surface/60 p-4 transition-colors hover:border-league-accent/50'
                    }
                    data-mine={isMine ? 'true' : 'false'}
                  >
                    <TeamLogo name={owner.teamName} logoPath={owner.logoPath} />
                    <div>
                      <p className="font-display text-lg leading-tight">{owner.displayName}</p>
                      <p className="mt-1 text-sm text-league-muted">{owner.teamName}</p>
                      {isMine ? (
                        <p className="mt-2 font-display text-xs tracking-widest text-league-accent uppercase">
                          <T>Mine</T>
                        </p>
                      ) : null}
                      {owner.finalRank === 1 ? (
                        <p className="mt-2 font-display text-xs tracking-widest text-league-accent uppercase">
                          <T>Champion</T>
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
