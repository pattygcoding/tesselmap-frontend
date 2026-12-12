import { describe, expect, it } from 'vitest';
import {
  AI_REGION_LIMIT,
  isOverAiRegionLimit,
  NO_SUBDIVISIONS,
  regionTotalForScope,
  US_STATE_COUNT,
} from '../lib/subdivisions';
import { EUROPE_REGION_COUNT, europeRegionCount } from '../geo/europe';
import { usRegionCount } from '../geo/usTerritories';
import { t } from '../i18n';

describe('AI region budget', () => {
  it('caps AI generation at 500 regions', () => {
    expect(AI_REGION_LIMIT).toBe(500);
    expect(isOverAiRegionLimit(500)).toBe(false);
    expect(isOverAiRegionLimit(501)).toBe(true);
  });

  it('keeps every current map configuration under the cap', () => {
    const all = {
      showUsStates: true,
      showCanadaProvinces: true,
      showUkNations: true,
      showAustraliaStates: true,
    };
    expect(regionTotalForScope('countries', NO_SUBDIVISIONS)).toBe(197);
    expect(regionTotalForScope('all_regions', NO_SUBDIVISIONS)).toBe(231);
    expect(regionTotalForScope('all_regions', all)).toBe(302);
    expect(isOverAiRegionLimit(regionTotalForScope('all_regions', all))).toBe(false);
    expect(US_STATE_COUNT).toBe(50);
    expect(isOverAiRegionLimit(US_STATE_COUNT)).toBe(false);
    // The US map grows to 55 when the five territories are included.
    expect(usRegionCount(false)).toBe(50);
    expect(usRegionCount(true)).toBe(55);
    expect(isOverAiRegionLimit(usRegionCount(true))).toBe(false);
    // The Europe map has a fixed regional list; only the UK split changes it (+3).
    expect(EUROPE_REGION_COUNT).toBe(57);
    expect(europeRegionCount(false)).toBe(57);
    expect(europeRegionCount(true)).toBe(60);
    expect(isOverAiRegionLimit(EUROPE_REGION_COUNT)).toBe(false);
    expect(isOverAiRegionLimit(europeRegionCount(true))).toBe(false);
  });

  it('explains the limit in the prompt form and the error state', () => {
    const budget = t('ai.form.regionBudget', { count: 302, limit: AI_REGION_LIMIT });
    expect(budget).toContain('302');
    expect(budget).toContain('500');
    const message = t('ai.errors.tooManyRegions', { count: 501, limit: AI_REGION_LIMIT });
    expect(message).toContain('501');
    expect(message).toContain('500');
    expect(message).toContain('break-up');
  });
});