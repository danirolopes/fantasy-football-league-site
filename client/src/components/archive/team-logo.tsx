function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
}

export function TeamLogo({
  name,
  logoPath,
  className = '',
}: {
  name: string;
  logoPath: string | null;
  className?: string;
}) {
  if (logoPath) {
    return (
      <img src={logoPath} alt="" className={`h-12 w-12 object-cover ${className}`} loading="lazy" />
    );
  }
  return (
    <div
      className={`flex h-12 w-12 items-center justify-center bg-league-surface font-display text-sm tracking-wide text-league-accent ${className}`}
      aria-hidden
    >
      {initialsFromName(name)}
    </div>
  );
}
