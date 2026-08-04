import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth, useQuery } from 'convex/react';
import { T, t } from 'gt-react';
import { BarChart3, CalendarRange, Settings, Users, type LucideIcon } from 'lucide-react';
import { LocaleSelector } from '@/components/locale-selector';
import { cn } from '@/lib/utils';
import { setLastVisitedLeagueSlug } from '@/lib/last-visited-league';
import { api } from '../../../../convex/_generated/api';

type PrimaryNavItem =
  | {
      to: '/league/$leagueSlug';
      label: ReactNode;
      active: 'seasons';
      icon: LucideIcon;
    }
  | {
      to: '/league/$leagueSlug/owners';
      label: ReactNode;
      active: 'prefix';
      icon: LucideIcon;
    }
  | {
      to: '/league/$leagueSlug/analytics';
      label: ReactNode;
      active: 'prefix';
      icon: LucideIcon;
    }
  | {
      to: '/league/$leagueSlug/settings';
      label: ReactNode;
      active: 'settings';
      icon: LucideIcon;
    };

const primaryNav: PrimaryNavItem[] = [
  {
    to: '/league/$leagueSlug',
    label: <T>Seasons</T>,
    active: 'seasons',
    icon: CalendarRange,
  },
  {
    to: '/league/$leagueSlug/owners',
    label: <T>Owners</T>,
    active: 'prefix',
    icon: Users,
  },
  {
    to: '/league/$leagueSlug/analytics',
    label: <T>Analytics</T>,
    active: 'prefix',
    icon: BarChart3,
  },
];

const settingsNavItem: PrimaryNavItem = {
  to: '/league/$leagueSlug/settings',
  label: <T>Settings</T>,
  active: 'settings',
  icon: Settings,
};

function isPrimaryNavActive(item: PrimaryNavItem, pathname: string, leagueSlug: string): boolean {
  const base = `/league/${leagueSlug}`;
  if (item.active === 'seasons') {
    return pathname === base || pathname === `${base}/` || pathname.startsWith(`${base}/seasons`);
  }
  if (item.active === 'prefix') {
    return pathname.startsWith(item.to.replace('$leagueSlug', leagueSlug));
  }
  if (item.active === 'settings') {
    return pathname.startsWith(`${base}/settings`);
  }
  const _exhaustive: never = item;
  return _exhaustive;
}

export function LeagueChrome({
  leagueSlug,
  leagueName,
  paletteKey,
  showSettings = false,
  children,
}: {
  leagueSlug: string;
  leagueName: string;
  paletteKey: string;
  showSettings?: boolean;
  children: ReactNode;
}) {
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const myLeagues = useQuery(api.leagues.listMyLeagues, isAuthenticated ? {} : 'skip');
  const pathname = useRouterState({ select: (s) => s.location.pathname });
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

  const navItems = showSettings ? [...primaryNav, settingsNavItem] : primaryNav;

  return (
    <div
      className="min-h-screen bg-league-bg pb-[calc(4.25rem+env(safe-area-inset-bottom))] text-league-fg md:pb-0"
      data-league-palette={paletteKey}
      data-testid="league-archive"
    >
      <header className="sticky top-0 z-40 border-b border-league-border/80 bg-league-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-3 md:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="relative min-w-0" ref={switcherRef}>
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
                    to="/leagues"
                    className="mt-1 block border-t border-league-border px-3 py-2 font-display text-xs tracking-[0.15em] text-league-accent uppercase"
                    onClick={() => setSwitcherOpen(false)}
                  >
                    <T>Browse public Leagues</T>
                  </Link>
                </div>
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
          <nav
            className="-mx-1 hidden gap-4 overflow-x-auto px-1 pb-1 font-display text-xs tracking-[0.2em] whitespace-nowrap text-league-muted uppercase md:flex"
            aria-label={t('League')}
          >
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                params={{ leagueSlug }}
                className={
                  isPrimaryNavActive(item, pathname, leagueSlug)
                    ? 'text-league-accent hover:text-league-accent'
                    : 'hover:text-league-accent'
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {children}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-league-border/80 bg-league-bg/95 backdrop-blur md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label={t('League')}
        data-testid="league-bottom-nav"
      >
        <ul className="mx-auto flex max-w-lg">
          {navItems.map((item) => {
            const active = isPrimaryNavActive(item, pathname, leagueSlug);
            const Icon = item.icon;
            return (
              <li key={item.to} className="min-w-0 flex-1">
                <Link
                  to={item.to}
                  params={{ leagueSlug }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 font-display text-[10px] tracking-[0.12em] uppercase transition-colors',
                    active ? 'text-league-accent' : 'text-league-muted'
                  )}
                >
                  <Icon
                    className="size-5 shrink-0"
                    strokeWidth={active ? 2.25 : 1.75}
                    aria-hidden
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
