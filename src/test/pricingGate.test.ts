import { describe, expect, it } from 'vitest';
import { isPricingCatalog, type PricingCatalog } from '../features/billing/pricingApi';
import {
  accountCreationDisabled,
  pricingUnavailable,
} from '../features/billing/pricingGating';

const AVAILABLE: PricingCatalog = { available: true, currency: 'USD', plans: [] };
const UNAVAILABLE: PricingCatalog = { available: false, currency: 'USD', plans: [] };

describe('pricing catalog response guard', () => {
  it('accepts a well-formed catalog', () => {
    expect(
      isPricingCatalog({
        available: false,
        currency: 'USD',
        plans: [
          {
            id: 'pro_monthly',
            name: 'Pro Monthly',
            priceCents: 1200,
            currency: 'USD',
            credits: 120,
            interval: 'month',
            active: true,
            savedMapsLimit: 500,
          },
        ],
      }),
    ).toBe(true);
  });

  it('rejects malformed payloads instead of rendering them as prices', () => {
    expect(isPricingCatalog(null)).toBe(false);
    expect(isPricingCatalog({ available: 'yes', currency: 'USD', plans: [] })).toBe(false);
    expect(isPricingCatalog({ available: true, currency: 'USD', plans: {} })).toBe(false);
    expect(
      isPricingCatalog({
        available: true,
        currency: 'USD',
        plans: [{ id: 'pro_monthly', priceCents: 1200 }],
      }),
    ).toBe(false);
  });
});

describe('account creation pricing gate', () => {
  it('stays open while the catalog is idle or loading', () => {
    expect(accountCreationDisabled('idle', null)).toBe(false);
    expect(accountCreationDisabled('loading', null)).toBe(false);
  });

  it('closes on a failed request and on an unavailable catalog', () => {
    expect(accountCreationDisabled('error', null)).toBe(true);
    expect(accountCreationDisabled('error', AVAILABLE)).toBe(true);
    expect(accountCreationDisabled('ready', UNAVAILABLE)).toBe(true);
    expect(accountCreationDisabled('ready', null)).toBe(true);
  });

  it('opens only when the catalog answered and billing is configured', () => {
    expect(accountCreationDisabled('ready', AVAILABLE)).toBe(false);
  });
});

describe('pricing unavailable display', () => {
  it('reports unavailable only after a failed or negative answer', () => {
    expect(pricingUnavailable('idle', null)).toBe(false);
    expect(pricingUnavailable('loading', null)).toBe(false);
    expect(pricingUnavailable('error', null)).toBe(true);
    expect(pricingUnavailable('ready', UNAVAILABLE)).toBe(true);
    expect(pricingUnavailable('ready', AVAILABLE)).toBe(false);
  });
});
