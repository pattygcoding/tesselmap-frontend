import { Globe2 } from 'lucide-react';
import { t } from '../i18n';

interface AppBrandProps {
  subtitle: string;
}

export function AppBrand({ subtitle }: AppBrandProps) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-mean-500 text-white">
        <Globe2 className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-paper">{t('app.name')}</span>
          <span className="chip chip-accent">{t('app.betaBadge')}</span>
        </div>
        <p className="truncate text-[11px] text-warm-400">{subtitle}</p>
      </div>
    </div>
  );
}
