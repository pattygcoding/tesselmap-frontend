import { Globe2 } from 'lucide-react';
import { t } from '../i18n';

interface AppBrandProps {
  subtitle: string;
  /** Makes the brand lockup a button that returns to the public landing page. */
  onOpenHome?: () => void;
  /** Extra classes for the subtitle line, e.g. to hide it on small screens. */
  subtitleClassName?: string;
}

export function AppBrand({ subtitle, onOpenHome, subtitleClassName = '' }: AppBrandProps) {
  const content = (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-mean-500 text-white">
        <Globe2 className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="block min-w-0">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-bold tracking-tight text-paper">{t('app.name')}</span>
          <span className="chip chip-accent hidden sm:inline-flex">{t('app.betaBadge')}</span>
        </span>
        <span className={`block truncate text-[11px] text-warm-400 ${subtitleClassName}`}>
          {subtitle}
        </span>
      </span>
    </>
  );

  if (onOpenHome) {
    return (
      <button
        type="button"
        onClick={onOpenHome}
        className="flex min-w-0 items-center gap-2.5 text-start"
      >
        {content}
      </button>
    );
  }

  return <div className="flex min-w-0 items-center gap-2.5">{content}</div>;
}
