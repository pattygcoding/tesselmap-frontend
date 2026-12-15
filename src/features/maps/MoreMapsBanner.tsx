import { Layers } from 'lucide-react';
import { t } from '../../i18n';

/** Full-width "More map types" strip shown below every gallery's card grid. */
export function MoreMapsBanner() {
  return (
    <aside className="mt-10 flex items-center gap-3 border border-dashed border-ink-700 p-4">
      <Layers className="h-5 w-5 shrink-0 text-warm-500" aria-hidden="true" />
      <div>
        <h2 className="text-sm font-semibold text-paper-dim">{t('maps.moreTitle')}</h2>
        <p className="mt-1 text-xs leading-relaxed text-warm-400">{t('maps.moreBody')}</p>
      </div>
    </aside>
  );
}
