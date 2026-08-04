import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import { TeamLogo } from '@/components/archive/team-logo';
import { YouTag, isMyClaimedOwner } from '@/components/archive/you-tag';
import { providerEraLabel, withEraDividers, type ArchiveProvider } from '@/lib/provider-era';

type Champion = {
  year: number;
  provider: ArchiveProvider;
  ownerId: string;
  ownerSlug: string;
  ownerDisplayName: string;
  teamName: string;
  logoPath: string | null;
};

type OwnerWallEntry = {
  ownerId: string;
  ownerSlug: string;
  displayName: string;
  teamName: string;
  logoPath: string | null;
  finalRank: number | null;
};

export function LeagueHomeView({
  leagueSlug,
  leagueName,
  leagueMotto = null,
  champions,
  currentSeasonYear,
  ownerWall,
  myClaimOwnerId = null,
}: {
  leagueSlug: string;
  leagueName: string;
  leagueMotto?: string | null;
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
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 75% 35%, hsl(var(--league-accent) / 0.18) 0%, transparent 55%), linear-gradient(165deg, hsl(var(--league-bg)) 0%, hsl(var(--league-surface)) 48%, hsl(var(--league-accent) / 0.12) 100%), repeating-linear-gradient(-14deg, transparent, transparent 26px, hsl(var(--league-fg) / 0.03) 26px, hsl(var(--league-fg) / 0.03) 27px)',
          }}
        />
        <div className="relative flex flex-col px-6 pb-16 pt-10 md:px-14 md:pb-20">
          <p className="mb-3 font-display text-xs tracking-[0.35em] text-league-accent uppercase">
            <T>Archive</T>
            {earliestYear ? ` · ${earliestYear}` : null}
          </p>
          <h1 className="max-w-4xl break-words font-display-heavy text-[clamp(1.875rem,9vw,6.5rem)] leading-[0.9] tracking-tight uppercase">
            {leagueName}
          </h1>
          <p className="mt-5 max-w-2xl font-serif text-2xl italic text-league-fg/75 md:text-3xl">
            {leagueMotto ?? <T>The chronicle of champions — each title a chapter.</T>}
          </p>
          {latest ? (
            <div className="mt-10 border-t border-league-accent/50 pt-8">
              <p className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
                <T>Champion</T> {latest.year}
              </p>
              <Link
                to="/league/$leagueSlug/owners/$ownerSlug"
                params={{ leagueSlug, ownerSlug: latest.ownerSlug }}
                className="mt-2 block break-words font-display text-3xl font-bold hover:text-league-accent md:text-6xl"
              >
                {latest.ownerDisplayName}
                {isMyClaimedOwner(myClaimOwnerId, latest.ownerId) ? <YouTag /> : null}
              </Link>
              <p className="mt-1 break-words font-serif text-xl italic opacity-80">
                {latest.teamName}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="relative px-6 py-20 md:px-14">
        <h2 className="mb-12 font-display text-3xl tracking-wide uppercase md:text-4xl">
          <T>Champions</T>
        </h2>
        {champions.length === 0 ? (
          <p className="font-serif italic text-league-muted">
            <T>No seasons yet.</T>
          </p>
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
                    <span className="font-display text-5xl font-bold text-league-accent/90 transition-[color,filter] group-hover:text-league-accent group-hover:brightness-125">
                      {c.year}
                    </span>
                    <span className="mt-2 block break-words text-2xl font-medium transition-colors group-hover:text-league-accent">
                      {c.ownerDisplayName}
                      {isMyClaimedOwner(myClaimOwnerId, c.ownerId) ? <YouTag /> : null}
                    </span>
                    <span className="block break-words text-league-muted transition-colors group-hover:text-league-accent/80">
                      {c.teamName}
                    </span>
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
                <li key={owner.ownerId} className="min-w-0">
                  <Link
                    to="/league/$leagueSlug/owners/$ownerSlug"
                    params={{ leagueSlug, ownerSlug: owner.ownerSlug }}
                    className={
                      isMine
                        ? 'flex h-full min-w-0 flex-col gap-3 border-2 border-league-accent bg-league-accent/10 p-4 transition-colors'
                        : 'flex h-full min-w-0 flex-col gap-3 border border-league-border bg-league-surface/60 p-4 transition-colors hover:border-league-accent/50'
                    }
                    data-mine={isMine ? 'true' : 'false'}
                  >
                    <TeamLogo name={owner.teamName} logoPath={owner.logoPath} />
                    <div className="min-w-0">
                      <p className="break-words font-display text-lg leading-tight">
                        {owner.displayName}
                        {isMine ? <YouTag /> : null}
                      </p>
                      <p className="mt-1 break-words text-sm text-league-muted">{owner.teamName}</p>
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
