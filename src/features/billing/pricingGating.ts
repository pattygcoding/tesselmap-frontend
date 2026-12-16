import type { PricingCatalog, PricingStatus } from './pricingApi';

/**
 * Account creation stays open while the first catalog request is in flight (matching the
 * sign-in UX), then closes when the catalog failed or the backend reports pricing unavailable.
 */
export function accountCreationDisabled(
  status: PricingStatus,
  catalog: PricingCatalog | null,
): boolean {
  if (status === 'idle' || status === 'loading') return false;
  if (status === 'error') return true;
  return !catalog?.available;
}

/** True once the catalog has answered and pricing is not usable. */
export function pricingUnavailable(
  status: PricingStatus,
  catalog: PricingCatalog | null,
): boolean {
  return status === 'error' || (status === 'ready' && !catalog?.available);
}
