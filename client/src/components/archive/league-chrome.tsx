import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth, useQuery } from 'convex/react';
import { T, t } from 'gt-react';
import { LocaleSelector } from '@/components/locale-selector';
import { setLastVisitedLeagueSlug } from '@/lib/last-visited-league';
import { formatSyncAsOf, isSleeperSyncStale } from '@/lib/sleeper-sync';
import { api } from '../../../../convex/_generated/api';

const primaryNav = [
  { to: '/league/$leagueSlug' as const, label: t('Home'), end: true },
  { to: '/league/$leagueSlug/seasons' as const, label: t('Seasons'), end: false },
  { to: '/league/$leagueSlug/owners' as const, label: t('Owners'), end: false },
  { to: '/league/$leagueSlug/analytics' as const, label: t('Analytics'), end: false },
];

export function LeagueChrome({
  leagueSlug,
  leagueName,
  paletteKey,
  sleeperSyncLastSuccessAt,
  showSettings = false,
  children,
}: {
  leagueSlug: string;
  leagueName: string;
  paletteKey: string;
  sleeperSyncLastSuccessAt?: number | null;
  showSettings?: boolean;
  children: ReactNode;
}) {
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const myLeagues = useQuery(api.leagues.listMyLeagues, isAuthenticated ? {} : 'skip');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLastVisitedLeagueSlug(leagueSlug);
  }, [leagueSlug]);

  useEffect(() => {
    if (!switcherOpen) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!switcherRef.current?.contains(event.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [switcherOpen]);

  const syncAsOf =
    sleeperSyncLastSuccessAt === undefined || sleeperSyncLastSuccessAt === null
      ? null
      : sleeperSyncLastSuccessAt;
  const stale = isSleeperSyncStale(syncAsOf);

  return (
    <div
      className="min-h-screen bg-league-bg text-league-fg"
      data-league-palette={paletteKey}
      data-testid="league-archive"
    >
      <header className="sticky top-0 z-40 border-b border-league-border/80 bg-league-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-3 md:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-baseline gap-3">
              <div className="relative" ref={switcherRef}>
                <button
                  type="button"
                  className="font-display text-lg tracking-wide uppercase transition-colors hover:text-league-accent"
                  aria-expanded={switcherOpen}
                  aria-haspopup="listbox"
                  aria-label={t('Switch League')}
                  data-testid="league-switcher"
                  onClick={() => setSwitcherOpen((open) => !open)}
                >
                  {leagueName}
                  <span className="ml-2 text-league-muted" aria-hidden>
                    ▾
                  </span>
                </button>
                {switcherOpen ? (
                  <div
                    className="absolute top-full left-0 z-50 mt-2 min-w-[14rem] border border-league-border bg-league-surface py-2 shadow-lg"
                    role="listbox"
                  >
                    <p className="px-3 py-1 font-display text-[10px] tracking-[0.2em] text-league-muted uppercase">
                      <T>Your Leagues</T>
                    </p>
                    {(myLeagues ?? []).map((league) => (
                      <Link
                        key={league._id}
                        to="/league/$leagueSlug"
                        params={{ leagueSlug: league.slug }}
                        className="block px-3 py-2 font-display text-sm hover:bg-league-bg hover:text-league-accent"
                        onClick={() => setSwitcherOpen(false)}
                      >
                        {league.name}
                      </Link>
                    ))}
                    {isAuthenticated && (myLeagues?.length ?? 0) === 0 ? (
                      <p className="px-3 py-2 font-serif text-sm italic text-league-muted">
                        <T>No memberships yet.</T>
                      </p>
                    ) : null}
                    <Link
                      to="/"
                      search={{ directory: true }}
                      className="mt-1 block border-t border-league-border px-3 py-2 font-display text-xs tracking-[0.15em] text-league-accent uppercase"
                      onClick={() => setSwitcherOpen(false)}
                    >
                      <T>Browse public Leagues</T>
                    </Link>
                  </div>
                ) : null}
              </div>
              {syncAsOf !== null ? (
                <p
                  className={
                    stale
                      ? 'font-serif text-xs italic text-amber-600'
                      : 'font-serif text-xs italic text-league-muted'
                  }
                  data-testid="sleeper-sync-badge"
                  data-stale={stale ? 'true' : 'false'}
                >
                  <T>Data as of</T> {formatSyncAsOf(syncAsOf)}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <LocaleSelector className="h-8 border-league-border bg-transparent text-league-fg" />
              {isAuthenticated ? (
                <button
                  type="button"
                  data-testid="button-sign-out"
                  className="font-display text-[10px] tracking-[0.2em] text-league-muted uppercase hover:text-league-accent"
                  onClick={() => void signOut()}
                >
                  <T>Sign out</T>
                </button>
              ) : (
                <Link
                  to="/login"
                  search={{ redirect: `/league/${leagueSlug}` }}
                  className="font-display text-[10px] tracking-[0.2em] text-league-accent uppercase"
                >
                  <T>Sign in</T>
                </Link>
              )}
            </div>
          </div>
          <nav className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-1 font-display text-xs tracking-[0.2em] whitespace-nowrap text-league-muted uppercase">
            {primaryNav.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                params={{ leagueSlug }}
                activeOptions={{ exact: item.end }}
                className="hover:text-league-accent [&.active]:text-league-accent"
              >
                {item.label}
              </Link>
            ))}
            {showSettings ? (
              <Link
                to="/league/$leagueSlug/settings"
                params={{ leagueSlug }}
                className="hover:text-league-accent [&.active]:text-league-accent"
              >
                <T>Settings</T>
              </Link>
            ) : null}
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
