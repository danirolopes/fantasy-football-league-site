import { createFileRoute } from '@tanstack/react-router';
import { LeagueDirectory } from '@/components/league-directory';

export const Route = createFileRoute('/leagues')({
  component: LeagueDirectoryPage,
});

function LeagueDirectoryPage() {
  return <LeagueDirectory />;
}
