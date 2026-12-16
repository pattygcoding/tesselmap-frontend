import { getApiBaseUrl } from '../../lib/apiBase';

export type PricingStatus = 'idle' | 'loading' | 'ready' | 'error';

/** One plan from GET /api/billing/pricing (mirrors the backend plans catalog). */
export interface PricingPlan {
  id: string;
  name: string;
  priceCents: number;
  currency: string;
  credits: number;
  interval: string;
  active: boolean;
  savedMapsLimit: number;
}

export interface PricingCatalog {
  available: boolean;
  currency: string;
  plans: PricingPlan[];
}

function isPricingPlan(value: unknown): value is PricingPlan {
  if (typeof value !== 'object' || value === null) return false;
  const plan = value as Record<string, unknown>;
  return (
    typeof plan.id === 'string' &&
    typeof plan.name === 'string' &&
    typeof plan.priceCents === 'number' &&
    typeof plan.currency === 'string' &&
    typeof plan.credits === 'number' &&
    typeof plan.interval === 'string' &&
    typeof plan.active === 'boolean' &&
    typeof plan.savedMapsLimit === 'number'
  );
}

export function isPricingCatalog(value: unknown): value is PricingCatalog {
  if (typeof value !== 'object' || value === null) return false;
  const catalog = value as Record<string, unknown>;
  return (
    typeof catalog.available === 'boolean' &&
    typeof catalog.currency === 'string' &&
    Array.isArray(catalog.plans) &&
    catalog.plans.every(isPricingPlan)
  );
}

/** Reads the public plan catalog; a failed or malformed request means pricing is unavailable. */
export async function fetchPricingCatalog(): Promise<PricingCatalog> {
  const response = await fetch(`${getApiBaseUrl()}/api/billing/pricing`);
  if (!response.ok) {
    throw new Error(`Pricing request failed (${response.status}).`);
  }
  const payload: unknown = await response.json().catch(() => null);
  if (!isPricingCatalog(payload)) {
    throw new Error('Invalid pricing catalog response.');
  }
  return payload;
}
