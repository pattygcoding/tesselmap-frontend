import { describe, expect, it } from 'vitest';
import {
  AI_REGION_LIMIT,
  isOverAiRegionLimit,
  NO_SUBDIVISIONS,
  regionTotalForScope,
  US_STATE_COUNT,
} from '@/lib/subdivisions';
import { EUROPE_REGION_COUNT, europeRegionCount } from '@/geo/europe';
import { CANADA_REGION_COUNT } from '@/geo/canada';
import { BRAZIL_REGION_COUNT } from '@/geo/brazil';
import { ARGENTINA_REGION_COUNT } from '@/geo/argentina';
import { CHINA_REGION_COUNT } from '@/geo/china';
import { AUSTRALIA_REGION_COUNT } from '@/geo/australia';
import { UK_REGION_COUNT } from '@/geo/uk';
import { MEXICO_REGION_COUNT } from '@/geo/mexico';
import { INDIA_REGION_COUNT } from '@/geo/india';
import { RUSSIA_REGION_COUNT } from '@/geo/russia';
import { US_COUNTY_TOTAL } from '@/geo/usCounties';
import { ITALY_REGION_COUNT } from '@/geo/italy';
import { JAPAN_REGION_COUNT } from '@/geo/japan';
import { SPAIN_REGION_COUNT } from '@/geo/spain';
import { FRANCE_REGION_COUNT } from '@/geo/france';
import { CHILE_REGION_COUNT } from '@/geo/chile';
import { BAHAMAS_REGION_COUNT } from '@/geo/bahamas';
import { BANGLADESH_REGION_COUNT } from '@/geo/bangladesh';
import { COLOMBIA_REGION_COUNT } from '@/geo/colombia';
import { EGYPT_REGION_COUNT } from '@/geo/egypt';
import { GERMANY_REGION_COUNT } from '@/geo/germany';
import { KYRGYZSTAN_REGION_COUNT } from '@/geo/kyrgyzstan';
import { NETHERLANDS_REGION_COUNT } from '@/geo/netherlands';
import { NEW_ZEALAND_REGION_COUNT } from '@/geo/newZealand';
import { POLAND_REGION_COUNT } from '@/geo/poland';
import { NORWAY_REGION_COUNT } from '@/geo/norway';
import { SWEDEN_REGION_COUNT } from '@/geo/sweden';
import { TURKEY_REGION_COUNT } from '@/geo/turkey';
import { NORTH_KOREA_REGION_COUNT } from '@/geo/northKorea';
import { PAKISTAN_REGION_COUNT } from '@/geo/pakistan';
import { SOUTH_KOREA_REGION_COUNT } from '@/geo/southKorea';
import { UKRAINE_REGION_COUNT } from '@/geo/ukraine';
import { INDONESIA_REGION_COUNT } from '@/geo/indonesia';
import { MIDDLE_EAST_REGION_COUNT } from '@/geo/middleEast';
import { SOUTH_AFRICA_REGION_COUNT } from '@/geo/southAfrica';
import { usRegionCount } from '@/geo/usTerritories';
import { US_HISTORY_ERAS, usHistoryStateCount } from '@/geo/usHistory';
import { t } from '@/i18n';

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
    // The US history map never exceeds the 50 states, whatever era is selected.
    expect(US_HISTORY_ERAS).toHaveLength(13);
    expect(usHistoryStateCount('1776-1783')).toBe(13);
    expect(usHistoryStateCount('1959-present')).toBe(50);
    for (const era of US_HISTORY_ERAS) {
      expect(isOverAiRegionLimit(usHistoryStateCount(era.id)), era.id).toBe(false);
    }
    // The Europe map has a fixed regional list; only the UK split changes it (+3).
    expect(EUROPE_REGION_COUNT).toBe(57);
    expect(europeRegionCount(false)).toBe(57);
    expect(europeRegionCount(true)).toBe(60);
    expect(isOverAiRegionLimit(EUROPE_REGION_COUNT)).toBe(false);
    expect(isOverAiRegionLimit(europeRegionCount(true))).toBe(false);
    // The Canada map has a fixed 13-region list.
    expect(CANADA_REGION_COUNT).toBe(13);
    expect(isOverAiRegionLimit(CANADA_REGION_COUNT)).toBe(false);
    // The Brazil map has a fixed 27-region list.
    expect(BRAZIL_REGION_COUNT).toBe(27);
    expect(isOverAiRegionLimit(BRAZIL_REGION_COUNT)).toBe(false);
    // The Argentina map has a fixed 24-region list.
    expect(ARGENTINA_REGION_COUNT).toBe(24);
    expect(isOverAiRegionLimit(ARGENTINA_REGION_COUNT)).toBe(false);
    // The China map has a fixed 31-region list.
    expect(CHINA_REGION_COUNT).toBe(31);
    expect(isOverAiRegionLimit(CHINA_REGION_COUNT)).toBe(false);
    // The Australia map has a fixed 8-region list.
    expect(AUSTRALIA_REGION_COUNT).toBe(8);
    expect(isOverAiRegionLimit(AUSTRALIA_REGION_COUNT)).toBe(false);
    // The United Kingdom map has a fixed 4-region list.
    expect(UK_REGION_COUNT).toBe(4);
    expect(isOverAiRegionLimit(UK_REGION_COUNT)).toBe(false);
    // The Mexico map has a fixed 32-region list.
    expect(MEXICO_REGION_COUNT).toBe(32);
    expect(isOverAiRegionLimit(MEXICO_REGION_COUNT)).toBe(false);
    // The India map has a fixed 36-region list.
    expect(INDIA_REGION_COUNT).toBe(36);
    expect(isOverAiRegionLimit(INDIA_REGION_COUNT)).toBe(false);
    // The Russia map has a fixed 83-region list.
    expect(RUSSIA_REGION_COUNT).toBe(83);
    expect(isOverAiRegionLimit(RUSSIA_REGION_COUNT)).toBe(false);
    // The national county map is manual-only: 3,140 regions exceed the AI budget.
    expect(US_COUNTY_TOTAL).toBe(3140);
    expect(isOverAiRegionLimit(US_COUNTY_TOTAL)).toBe(true);
    // The Italy map has a fixed 20-region list.
    expect(ITALY_REGION_COUNT).toBe(20);
    expect(isOverAiRegionLimit(ITALY_REGION_COUNT)).toBe(false);
    // The Japan map has a fixed 47-region list.
    expect(JAPAN_REGION_COUNT).toBe(47);
    expect(isOverAiRegionLimit(JAPAN_REGION_COUNT)).toBe(false);
    // The Spain map has a fixed 19-region list.
    expect(SPAIN_REGION_COUNT).toBe(19);
    expect(isOverAiRegionLimit(SPAIN_REGION_COUNT)).toBe(false);
    // The France map has a fixed 13-region list (metropolitan France).
    expect(FRANCE_REGION_COUNT).toBe(13);
    expect(isOverAiRegionLimit(FRANCE_REGION_COUNT)).toBe(false);
    // The Chile map has a fixed 16-region list.
    expect(CHILE_REGION_COUNT).toBe(16);
    expect(isOverAiRegionLimit(CHILE_REGION_COUNT)).toBe(false);
    // The Bahamas map has a fixed 30-district list.
    expect(BAHAMAS_REGION_COUNT).toBe(30);
    expect(isOverAiRegionLimit(BAHAMAS_REGION_COUNT)).toBe(false);
    // The Indonesia map has a fixed 33-province list.
    expect(INDONESIA_REGION_COUNT).toBe(33);
    expect(isOverAiRegionLimit(INDONESIA_REGION_COUNT)).toBe(false);
    // The Bangladesh map has a fixed 7-division list.
    expect(BANGLADESH_REGION_COUNT).toBe(7);
    expect(isOverAiRegionLimit(BANGLADESH_REGION_COUNT)).toBe(false);
    // The Egypt map has a fixed 27-governorate list.
    expect(EGYPT_REGION_COUNT).toBe(27);
    expect(isOverAiRegionLimit(EGYPT_REGION_COUNT)).toBe(false);
    // The Colombia map has a fixed 33-region list (32 departments + Bogotá D.C.).
    expect(COLOMBIA_REGION_COUNT).toBe(33);
    expect(isOverAiRegionLimit(COLOMBIA_REGION_COUNT)).toBe(false);
    // The Germany map has a fixed 16-state list.
    expect(GERMANY_REGION_COUNT).toBe(16);
    expect(isOverAiRegionLimit(GERMANY_REGION_COUNT)).toBe(false);
    // The Ukraine map has a fixed 27-region list (24 oblasts, Crimea, Kyiv, Sevastopol).
    expect(UKRAINE_REGION_COUNT).toBe(27);
    expect(isOverAiRegionLimit(UKRAINE_REGION_COUNT)).toBe(false);
    // The Pakistan map has a fixed 7-region list (FATA is merged into Khyber Pakhtunkhwa).
    expect(PAKISTAN_REGION_COUNT).toBe(7);
    expect(isOverAiRegionLimit(PAKISTAN_REGION_COUNT)).toBe(false);
    // The South Korea map has a fixed 17-region list.
    expect(SOUTH_KOREA_REGION_COUNT).toBe(17);
    expect(isOverAiRegionLimit(SOUTH_KOREA_REGION_COUNT)).toBe(false);
    // The North Korea map has a fixed 11-region list.
    expect(NORTH_KOREA_REGION_COUNT).toBe(11);
    expect(isOverAiRegionLimit(NORTH_KOREA_REGION_COUNT)).toBe(false);
    // The Kyrgyzstan map has a fixed 8-region list.
    expect(KYRGYZSTAN_REGION_COUNT).toBe(8);
    expect(isOverAiRegionLimit(KYRGYZSTAN_REGION_COUNT)).toBe(false);
    // The Turkey map has a fixed 81-province list.
    expect(TURKEY_REGION_COUNT).toBe(81);
    expect(isOverAiRegionLimit(TURKEY_REGION_COUNT)).toBe(false);
    // The Norway map has a fixed 15-county list.
    expect(NORWAY_REGION_COUNT).toBe(15);
    expect(isOverAiRegionLimit(NORWAY_REGION_COUNT)).toBe(false);
    // The Sweden map has a fixed 21-county list.
    expect(SWEDEN_REGION_COUNT).toBe(21);
    expect(isOverAiRegionLimit(SWEDEN_REGION_COUNT)).toBe(false);
    // The Netherlands map has a fixed 12-province list.
    expect(NETHERLANDS_REGION_COUNT).toBe(12);
    expect(isOverAiRegionLimit(NETHERLANDS_REGION_COUNT)).toBe(false);
    // The New Zealand map has a fixed 16-region list.
    expect(NEW_ZEALAND_REGION_COUNT).toBe(16);
    expect(isOverAiRegionLimit(NEW_ZEALAND_REGION_COUNT)).toBe(false);
    // The Poland map has a fixed 16-voivodeship list.
    expect(POLAND_REGION_COUNT).toBe(16);
    expect(isOverAiRegionLimit(POLAND_REGION_COUNT)).toBe(false);
    // The Middle East map has a fixed 17-country list.
    expect(MIDDLE_EAST_REGION_COUNT).toBe(17);
    expect(isOverAiRegionLimit(MIDDLE_EAST_REGION_COUNT)).toBe(false);
    // The South Africa map has a fixed 9-province list.
    expect(SOUTH_AFRICA_REGION_COUNT).toBe(9);
    expect(isOverAiRegionLimit(SOUTH_AFRICA_REGION_COUNT)).toBe(false);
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