import { useLocaleSelector } from 'gt-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const LOCALES = ['en', 'pt-BR'] as const;

type SupportedLocale = (typeof LOCALES)[number];

type LocaleSelectorProps = {
  className?: string;
};

function resolveSupportedLocale(locale: string): SupportedLocale {
  return locale.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en';
}

/** Toggle between en and pt-BR — flag + short code, click to switch. */
export function LocaleSelector({ className }: LocaleSelectorProps) {
  const { locale, setLocale, getLocaleProperties } = useLocaleSelector([...LOCALES]);
  const current = resolveSupportedLocale(locale);
  const next: SupportedLocale = current === 'pt-BR' ? 'en' : 'pt-BR';
  const { emoji } = getLocaleProperties(current);
  const label = current === 'pt-BR' ? 'PT-BR' : 'EN';
  const nextLabel = next === 'pt-BR' ? 'PT-BR' : 'EN';

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn('font-display tracking-[0.12em] uppercase', className)}
      onClick={() => setLocale(next)}
      aria-label={`Switch language to ${nextLabel}`}
    >
      <span aria-hidden>{emoji}</span>
      {label}
    </Button>
  );
}
