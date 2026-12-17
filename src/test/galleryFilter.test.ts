import { describe, expect, it } from 'vitest';
import { filterGallerySections } from '@/lib/galleryFilter';
import { t } from '@/i18n';

const ALL = filterGallerySections({ query: '', section: 'all', type: 'all' }, t);

describe('map gallery filters', () => {
  it('lists every gallery card grouped by section by default', () => {
    expect(ALL.totalCount).toBe(46);
    expect(ALL.visibleCount).toBe(46);
    expect(ALL.sections.map((entry) => entry.section.id)).toEqual([
      'world',
      'africa',
      'asia',
      'europe',
      'north_america',
      'oceania',
      'south_america',
    ]);
  });

  it('lists the Africa section with Egypt before South Africa among the country maps', () => {
    const africa = filterGallerySections({ query: '', section: 'africa', type: 'all' }, t);
    expect(africa.sections).toHaveLength(1);
    expect(africa.sections[0].cards.map((card) => card.id)).toEqual([
      'africa',
      'egypt',
      'south_africa',
    ]);
    expect(africa.visibleCount).toBe(3);
  });

  it('filters by region section while keeping the total count', () => {
    const asia = filterGallerySections({ query: '', section: 'asia', type: 'all' }, t);
    expect(asia.sections).toHaveLength(1);
    expect(asia.sections[0].cards.map((card) => card.id)).toEqual([
      'asia',
      'bangladesh',
      'china',
      'india',
      'indonesia',
      'japan',
      'kyrgyzstan',
      'middle_east',
      'north_korea',
      'pakistan',
      'south_korea',
      'turkey',
    ]);
    expect(asia.visibleCount).toBe(12);
    expect(asia.totalCount).toBe(46);
  });

  it('lists the North America section with the Bahamas first among the country maps', () => {
    const northAmerica = filterGallerySections(
      { query: '', section: 'north_america', type: 'all' },
      t,
    );
    expect(northAmerica.sections).toHaveLength(1);
    expect(northAmerica.sections[0].cards.map((card) => card.id)).toEqual([
      'north_america',
      'bahamas',
      'canada',
      'caribbean',
      'mexico',
      'us_states',
      'us_history',
      'us_canada',
      'us_counties',
      'us_territories',
    ]);
    expect(northAmerica.visibleCount).toBe(10);
  });

  it('lists the South America section in alphabetical country order', () => {
    const southAmerica = filterGallerySections(
      { query: '', section: 'south_america', type: 'all' },
      t,
    );
    expect(southAmerica.sections).toHaveLength(1);
    expect(southAmerica.sections[0].cards.map((card) => card.id)).toEqual([
      'south_america',
      'argentina',
      'brazil',
      'chile',
      'colombia',
    ]);
    expect(southAmerica.visibleCount).toBe(5);
  });

  it('lists the Europe section in alphabetical country order', () => {
    const europe = filterGallerySections({ query: '', section: 'europe', type: 'all' }, t);
    expect(europe.sections).toHaveLength(1);
    expect(europe.sections[0].cards.map((card) => card.id)).toEqual([
      'europe',
      'france',
      'germany',
      'italy',
      'netherlands',
      'norway',
      'poland',
      'russia',
      'spain',
      'sweden',
      'uk',
      'ukraine',
    ]);
    expect(europe.visibleCount).toBe(12);
  });

  it('filters by map type: country, regional, and historical maps', () => {
    const countries = filterGallerySections({ query: '', section: 'all', type: 'country' }, t);
    const regional = filterGallerySections({ query: '', section: 'all', type: 'regional' }, t);
    const historical = filterGallerySections({ query: '', section: 'all', type: 'historical' }, t);
    expect(countries.visibleCount).toBe(35);
    expect(regional.visibleCount).toBe(10);
    expect(historical.visibleCount).toBe(1);
    expect(countries.visibleCount + regional.visibleCount + historical.visibleCount).toBe(
      ALL.totalCount,
    );
    expect(countries.sections.flatMap((entry) => entry.cards).every((card) => card.flagCode)).toBe(
      true,
    );
    expect(
      regional.sections.flatMap((entry) => entry.cards).every((card) => !card.flagCode),
    ).toBe(true);
    // The Historical maps category holds the US history map, in its North America section.
    expect(historical.sections.map((entry) => entry.section.id)).toEqual(['north_america']);
    expect(historical.sections[0].cards.map((card) => card.id)).toEqual(['us_history']);
    expect(historical.sections[0].cards.every((card) => card.historical === true)).toBe(true);
    // The history map keeps its US flag but is no longer counted as a country map.
    expect(historical.sections[0].cards[0].flagCode).toBe('us');
  });

  it('searches names and descriptions case-insensitively and reports no matches', () => {
    const japan = filterGallerySections({ query: '  HOKKAIDO ', section: 'all', type: 'all' }, t);
    expect(japan.sections).toHaveLength(1);
    expect(japan.sections[0].section.id).toBe('asia');
    expect(japan.sections[0].cards.map((card) => card.id)).toEqual(['japan']);
    expect(japan.visibleCount).toBe(1);

    const none = filterGallerySections({ query: 'atlantis', section: 'all', type: 'all' }, t);
    expect(none.sections).toEqual([]);
    expect(none.visibleCount).toBe(0);
    expect(none.totalCount).toBe(46);
  });

  it('combines search, region, and type filters', () => {
    const result = filterGallerySections(
      { query: 'states', section: 'north_america', type: 'country' },
      t,
    );
    expect(result.sections).toHaveLength(1);
    expect(result.sections[0].cards.map((card) => card.id)).toEqual([
      'mexico',
      'us_states',
      'us_counties',
    ]);
  });
});
