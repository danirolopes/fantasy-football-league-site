import { LocaleSelector as GTLocaleSelector } from 'gt-react';
import { cn } from '@/lib/utils';

type LocaleSelectorProps = {
  className?: string;
};

/** Product chrome wrapper around GT's locale dropdown (en source + pt-BR). */
export function LocaleSelector({ className }: LocaleSelectorProps) {
  return (
    <GTLocaleSelector
      locales={['en', 'pt-BR']}
      className={cn(
        'h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground',
        className
      )}
      customMapping={{
        en: 'English',
        'pt-BR': 'Português (Brasil)',
      }}
    />
  );
}
