import type { ReactNode, AnchorHTMLAttributes } from 'react';
import { Link } from '@tanstack/react-router';
import { usesLeagueHosts } from '@/lib/league-host';
import { apexUrl, leagueUrl } from '@/lib/league-urls';

type LeagueHomeLinkProps = {
  leagueSlug: string;
  children: ReactNode;
  className?: string;
  onClick?: AnchorHTMLAttributes<HTMLAnchorElement>['onClick'];
  'data-testid'?: string;
};

/**
 * Entry-point link to a League home.
 * Path mode: SPA `Link`. Host mode: absolute League host (hard nav from apex).
 */
export function LeagueHomeLink({
  leagueSlug,
  children,
  className,
  onClick,
  'data-testid': testId,
}: LeagueHomeLinkProps) {
  if (usesLeagueHosts()) {
    return (
      <a href={leagueUrl(leagueSlug)} className={className} onClick={onClick} data-testid={testId}>
        {children}
      </a>
    );
  }
  return (
    <Link
      to="/league/$leagueSlug"
      params={{ leagueSlug }}
      className={className}
      onClick={onClick}
      data-testid={testId}
    >
      {children}
    </Link>
  );
}

type ApexPathLinkProps = {
  path: string;
  children: ReactNode;
  className?: string;
  onClick?: AnchorHTMLAttributes<HTMLAnchorElement>['onClick'];
};

/** Apex surface link (directory, etc.). Host mode hard-navs to apex when on a League host. */
export function ApexPathLink({ path, children, className, onClick }: ApexPathLinkProps) {
  if (usesLeagueHosts()) {
    return (
      <a href={apexUrl(path)} className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  if (path === '/leagues') {
    return (
      <Link to="/leagues" className={className} onClick={onClick}>
        {children}
      </Link>
    );
  }
  if (path === '/') {
    return (
      <Link to="/" search={{}} className={className} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <a href={path} className={className} onClick={onClick}>
      {children}
    </a>
  );
}
