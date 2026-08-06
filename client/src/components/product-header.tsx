import { Link } from '@tanstack/react-router';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { LocaleSelector } from '@/components/locale-selector';
import { api } from '../../../convex/_generated/api';

export function ProductHeader({ signInRedirect = '/' }: { signInRedirect?: string }) {
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const isPlatformAdmin = useQuery(
    api.platform.isCurrentUserPlatformAdmin,
    isAuthenticated ? {} : 'skip'
  );

  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5 md:px-10">
      <Link
        to="/"
        className="font-display text-sm tracking-[0.25em] text-brand uppercase hover:text-foreground"
      >
        Fantasy HoF
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/leagues"
          data-testid="link-public-leagues"
          className="font-display text-xs tracking-[0.2em] uppercase hover:text-brand"
        >
          {({ isActive }) => (
            <span className={isActive ? 'text-brand' : 'text-muted-foreground'}>
              <T>Leagues</T>
            </span>
          )}
        </Link>
        <LocaleSelector className="border-foreground/15 bg-transparent" />
        {isPlatformAdmin ? (
          <Link
            to="/admin"
            className="font-display text-xs tracking-[0.2em] text-muted-foreground uppercase hover:text-brand"
          >
            <T>Admin</T>
          </Link>
        ) : null}
        {isAuthenticated ? (
          <button
            type="button"
            data-testid="button-sign-out"
            className="font-display text-xs tracking-[0.2em] text-muted-foreground uppercase hover:text-brand"
            onClick={() => void signOut()}
          >
            <T>Sign out</T>
          </button>
        ) : (
          <Link
            to="/login"
            search={{ redirect: signInRedirect }}
            className="font-display text-xs tracking-[0.2em] text-brand uppercase"
          >
            <T>Sign in</T>
          </Link>
        )}
      </div>
    </header>
  );
}
