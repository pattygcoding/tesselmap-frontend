import { AlertTriangle } from 'lucide-react';
import { t } from '../../i18n';
import { pricingUnavailable } from './pricingGating';
import { usePricingStore } from './usePricingStore';

/**
 * Catalog status for the landing pricing section and the plan chooser: a designed loading
 * line, an actionable unavailable alert with retry, or the currency notice when prices render.
 */
export function PricingStatusNotice() {
  const status = usePricingStore((state) => state.status);
  const catalog = usePricingStore((state) => state.catalog);
  const refresh = usePricingStore((state) => state.refresh);

  if (status === 'idle' || status === 'loading') {
    return (
      <p role="status" className="text-xs text-warm-400">
        {t('pricing.status.loading')}
      </p>
    );
  }

  if (pricingUnavailable(status, catalog)) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2 border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200"
      >
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
        <div className="min-w-0 space-y-1.5">
          <p>{t('pricing.status.unavailable')}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="btn btn-outline px-2.5 py-1 text-xs"
          >
            {t('pricing.status.retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <p className="text-xs text-warm-400">
      {t('pricing.status.catalogNotice', { currency: catalog?.currency ?? 'USD' })}
    </p>
  );
}
