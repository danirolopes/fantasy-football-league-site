import { createFileRoute } from '@tanstack/react-router';
import { ProductHome } from '@/components/product-home';

export type HomeSearch = {
  /** When true, skip Member auto-redirect to a League home. */
  directory?: boolean;
};

export function validateHomeSearch(search: Record<string, unknown>): HomeSearch {
  const raw = search.directory;
  if (raw === '1' || raw === 1 || raw === true) {
    return { directory: true };
  }
  return {};
}

export const Route = createFileRoute('/')({
  validateSearch: validateHomeSearch,
  component: HomePage,
});

function HomePage() {
  const { directory } = Route.useSearch();
  return <ProductHome showDirectory={Boolean(directory)} />;
}
