import { T } from 'gt-react';

export function AuthLoadingScreen() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-4 text-foreground"
      data-testid="auth-loading"
      aria-busy="true"
      aria-live="polite"
    >
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-foreground/20 border-t-brand"
        aria-hidden
      />
      <p className="font-serif italic text-muted-foreground">
        <T>Loading…</T>
      </p>
    </div>
  );
}
