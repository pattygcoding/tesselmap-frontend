import { ArrowRight, Check, Info } from 'lucide-react';
import { t, type MessageKey } from '@/i18n';
import { GALLERY_SECTIONS } from '@/lib/gallerySections';
import { PricingStatusNotice } from '@/features/billing/PricingStatusNotice';
import { usePricingStore } from '@/features/billing/usePricingStore';

const GALLERY_MAP_COUNT = GALLERY_SECTIONS.reduce(
  (total, section) => total + section.cards.length,
  0,
);

const EDITOR_FEATURES: readonly MessageKey[] = [
  'landing.pricing.editorF1',
  'landing.pricing.editorF2',
  'landing.pricing.editorF3',
  'landing.pricing.editorF4',
  'landing.pricing.editorF5',
];

const AI_FEATURES: readonly MessageKey[] = [
  'landing.pricing.aiF1',
  'landing.pricing.aiF2',
  'landing.pricing.aiF3',
];

interface PaidPlanCopy {
  id: string;
  nameKey: MessageKey;
  cadenceKey: MessageKey;
  creditsKey: MessageKey;
}

const PAID_PLANS: readonly PaidPlanCopy[] = [
  {
    id: 'pro_monthly',
    nameKey: 'pricing.plan.proMonthly',
    cadenceKey: 'pricing.plan.perMonth',
    creditsKey: 'pricing.plan.monthlyCredits',
  },
  {
    id: 'credits_400',
    nameKey: 'pricing.plan.pack400',
    cadenceKey: 'pricing.plan.oneTime',
    creditsKey: 'pricing.plan.oneTimeCredits',
  },
  {
    id: 'credits_700',
    nameKey: 'pricing.plan.pack700',
    cadenceKey: 'pricing.plan.oneTime',
    creditsKey: 'pricing.plan.oneTimeCredits',
  },
];

function formatPrice(cents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

/**
 * Landing pricing tiers driven by GET /api/billing/pricing. While the catalog is missing or
 * reports billing unconfigured, prices read "Pricing unavailable" and the status notice offers
 * a retry; no checkout control is rendered because self-serve billing is not live yet.
 */
export function PricingTiers({ onOpenGallery }: { onOpenGallery: () => void }) {
  const status = usePricingStore((state) => state.status);
  const catalog = usePricingStore((state) => state.catalog);
  const pricesReady = status === 'ready' && catalog?.available === true;

  const priceText = (cents: number | null): string => {
    if (cents !== null && pricesReady) return formatPrice(cents, catalog?.currency ?? 'USD');
    if (status === 'idle' || status === 'loading') return t('pricing.status.loadingShort');
    return t('pricing.status.unavailableShort');
  };

  return (
    <>
      <div className="mt-6">
        <PricingStatusNotice />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="flex flex-col bg-ink-900 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="text-lg font-bold text-paper">{t('landing.pricing.editorTier')}</h3>
            <span className="chip">{t('landing.pricing.editorBadge')}</span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-warm-400">
            {t('landing.pricing.editorDescription')}
          </p>
          <p className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-mono text-3xl font-bold tracking-tight text-paper tabular-nums">
              {t('landing.pricing.editorPrice')}
            </span>
            <span className="text-sm text-warm-400">{t('landing.pricing.editorCadence')}</span>
          </p>
          <ul className="mt-4 space-y-2 text-sm text-paper-muted">
            {EDITOR_FEATURES.map((key) => (
              <li key={key} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-mean-300" aria-hidden="true" />
                <span>{t(key, { count: GALLERY_MAP_COUNT })}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onOpenGallery}
            className="btn btn-outline mt-6 w-full justify-between px-3 py-2.5"
          >
            {t('landing.pricing.editorCta')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </article>

        {PAID_PLANS.map((copy) => {
          const plan = catalog?.plans.find((entry) => entry.id === copy.id) ?? null;
          return (
            <article key={copy.id} className="flex flex-col bg-ink-900 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-lg font-bold text-paper">{t(copy.nameKey)}</h3>
                <span className="chip">{t('pricing.plan.paidBadge')}</span>
              </div>
              <p
                className={`mt-5 font-mono font-bold tracking-tight tabular-nums ${
                  pricesReady && plan ? 'text-3xl text-paper' : 'text-lg text-warm-400'
                }`}
              >
                {priceText(plan?.priceCents ?? null)}
              </p>
              <p className="text-sm text-warm-400">{t(copy.cadenceKey)}</p>
              <ul className="mt-4 space-y-2 text-sm text-paper-muted">
                {plan && (
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-mean-300" aria-hidden="true" />
                    <span>{t(copy.creditsKey, { count: plan.credits })}</span>
                  </li>
                )}
                {plan && (
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-mean-300" aria-hidden="true" />
                    <span>{t('pricing.plan.savedMaps', { count: plan.savedMapsLimit })}</span>
                  </li>
                )}
                {AI_FEATURES.map((key) => (
                  <li key={key} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-mean-300" aria-hidden="true" />
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-4 text-xs leading-relaxed text-warm-400">
                {t('pricing.plan.checkoutNote')}
              </p>
            </article>
          );
        })}
      </div>

      <p className="mt-4 flex items-start gap-2 border border-ink-800 bg-ink-950 p-3 text-xs leading-relaxed text-warm-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mean-300" aria-hidden="true" />
        <span>{t('landing.pricing.note')}</span>
      </p>
    </>
  );
}
