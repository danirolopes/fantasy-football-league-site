import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-foreground">
      <p className="font-display text-xs tracking-[0.3em] text-brand uppercase">Fantasy HoF</p>
      <h1 className="font-display-heavy text-4xl uppercase">
        <T>Page not found</T>
      </h1>
      <p className="max-w-sm text-center font-serif italic text-muted-foreground">
        <T>That chapter isn’t in the archive.</T>
      </p>
      <Link
        to="/"
        search={{ directory: true }}
        className="mt-2 font-display text-xs tracking-[0.2em] text-brand uppercase"
      >
        <T>Back to Fantasy HoF</T>
      </Link>
    </div>
  );
}
