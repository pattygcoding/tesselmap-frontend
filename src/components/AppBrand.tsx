import { Globe2 } from 'lucide-react';
import { t } from '../i18n';

interface AppBrandProps {
  subtitle: string;
}

export function AppBrand({ subtitle }: AppBrandProps) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-green-500 text-slate-950">
        <Globe2 className="h-4 w-4" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-white">{t('app.name')}</span>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            {t('app.betaBadge')}
          </span>
        </div>
        <p className="text-[11px] text-slate-400">{subtitle}</p>
      </div>
    </div>
  );
}
