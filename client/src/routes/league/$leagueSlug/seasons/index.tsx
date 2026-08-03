import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { ArchiveUnavailable } from '@/components/archive/analytics-board';
import { providerEraLabel, withEraDividers } from '@/lib/provider-era';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/seasons/')({
  component: SeasonsIndexPage,
});

function SeasonsIndexPage() {
  const { leagueSlug } = Route.useParams();
  const data = useQuery(api.leagues.listSeasonYears, { slug: leagueSlug });

  if (data === undefined) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading seasons…</T>
      </div>
    );
  }

  if (data === null || data.access === 'gated') {
    return <ArchiveUnavailable />;
  }

  const rows = withEraDividers(data.seasons);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:px-10">
      <h1 className="font-display-heavy text-5xl tracking-tight uppercase">
        <T>Seasons</T>
      </h1>
      <p className="mt-3 font-serif text-xl italic text-league-muted">
        <T>Every year is a chapter.</T>
      </p>
      {data.seasons.length === 0 ? (
        <div className="mt-12 space-y-3">
          <p className="font-serif italic text-league-muted">
            <T>No seasons yet.</T>
          </p>
          <Link
            to="/league/$leagueSlug"
            params={{ leagueSlug }}
            className="inline-block font-display text-xs tracking-[0.2em] text-league-accent uppercase"
          >
            <T>Back to League home</T>
          </Link>
        </div>
      ) : (
        <ul className="mt-12 space-y-4">
          {rows.map((entry) => {
            if (entry.kind === 'era') {
              return (
                <li key={`era-${entry.provider}`} className="pt-4">
                  <p className="font-display text-xs tracking-[0.25em] text-league-muted uppercase">
                    {providerEraLabel(entry.provider)}
                  </p>
                </li>
              );
            }
            const { year } = entry.item;
            return (
              <li key={year}>
                <Link
                  to="/league/$leagueSlug/seasons/$year"
                  params={{ leagueSlug, year: String(year) }}
                  className="block border-b border-league-border py-4 font-display text-4xl text-league-accent transition-colors hover:text-league-fg"
                >
                  {year}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
