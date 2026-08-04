import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import type { ReactNode } from 'react';
import { ProviderFilter } from '@/components/archive/provider-filter';
import { YouTag, isMyClaimedOwner, useMyClaimOwnerId } from '@/components/archive/you-tag';
import type { AnalyticsProviderFilter } from '@/lib/analytics-search';

export function AnalyticsBoardShell({
  leagueSlug,
  eyebrow,
  title,
  blurb,
  provider,
  switchedLeague,
  children,
}: {
  leagueSlug: string;
  eyebrow: ReactNode;
  title: ReactNode;
  blurb: ReactNode;
  provider: AnalyticsProviderFilter;
  switchedLeague: boolean;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-10">
      <Link
        to="/league/$leagueSlug/analytics"
        params={{ leagueSlug }}
        className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
      >
        ← <T>Analytics</T>
      </Link>
      <p className="mt-8 font-display text-xs tracking-[0.3em] text-league-accent uppercase">
        {eyebrow}
      </p>
      <h1 className="mt-2 font-display-heavy text-5xl tracking-tight uppercase md:text-6xl">
        {title}
      </h1>
      <p className="mt-3 font-serif text-xl italic text-league-muted">{blurb}</p>
      <ProviderFilter current={provider} switchedLeague={switchedLeague} />
      <div className="mt-12">{children}</div>
    </div>
  );
}

export function AnalyticsTable({
  headers,
  children,
  empty,
}: {
  headers: ReactNode[];
  children: ReactNode;
  empty?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left">
        <thead>
          <tr className="border-b border-league-border font-display text-xs tracking-[0.15em] text-league-muted uppercase">
            {headers.map((header, index) => (
              <th key={index} className="py-3 pr-4 font-normal">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {empty ? (
            <tr>
              <td colSpan={headers.length} className="py-8 font-serif italic text-league-muted">
                <T>No records for this Provider filter.</T>
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ArchiveUnavailable() {
  return (
    <div className="flex flex-col items-start gap-4 px-6 py-20">
      <p className="font-serif italic text-league-muted">
        <T>This archive is unavailable.</T>
      </p>
      <Link
        to="/"
        search={{ directory: true }}
        className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
      >
        <T>Browse public Leagues</T>
      </Link>
    </div>
  );
}

export function AnalyticsLoading() {
  return (
    <div className="px-6 py-20 text-league-muted">
      <T>Loading records…</T>
    </div>
  );
}

export function OwnerLink({
  leagueSlug,
  ownerId,
  children,
}: {
  leagueSlug: string;
  ownerId: string;
  children: ReactNode;
}) {
  const myClaimOwnerId = useMyClaimOwnerId(leagueSlug);
  return (
    <Link
      to="/league/$leagueSlug/owners/$ownerId"
      params={{ leagueSlug, ownerId }}
      className="hover:text-league-accent"
    >
      {children}
      {isMyClaimedOwner(myClaimOwnerId, ownerId) ? <YouTag /> : null}
    </Link>
  );
}
