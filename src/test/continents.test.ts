import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CONTINENTS,
  CONTINENT_BY_ISO3,
  continentForIso3,
  continentForMicrostateGroup,
} from '../geo/continents';
import { MICROSTATES } from '../geo/microstates';

const topoPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/world-50m-iso3.json',
);

const topo = JSON.parse(readFileSync(topoPath, 'utf8')) as {
  objects: { countries: { geometries: Array<{ id: string }> } };
};

const worldRegionIds = new Set([
  ...topo.objects.countries.geometries.map((geometry) => geometry.id),
  ...MICROSTATES.map((microstate) => microstate.iso3),
]);

describe('World continent registry', () => {
  it('covers every bundled world shape and microstate exactly once', () => {
    const missing = [...worldRegionIds].filter((iso3) => !CONTINENT_BY_ISO3.has(iso3));
    expect(missing).toEqual([]);
    // GUF, GLP, MTQ, BES, MYT, and REU are synthetic regions extracted from France's and the
    // Netherlands' geometry for the regional maps.
    expect(CONTINENT_BY_ISO3.size).toBe(worldRegionIds.size + 6);
  });

  it('groups transcontinental and hemisphere cases consistently', () => {
    expect(continentForIso3('RUS')).toBe('europe');
    expect(continentForIso3('TUR')).toBe('asia');
    expect(continentForIso3('KAZ')).toBe('asia');
    expect(continentForIso3('EGY')).toBe('africa');
    expect(continentForIso3('GRL')).toBe('north-america');
    expect(continentForIso3('MEX')).toBe('north-america');
    expect(continentForIso3('PAN')).toBe('north-america');
    expect(continentForIso3('BRA')).toBe('south-america');
    expect(continentForIso3('GUF')).toBe('south-america');
    expect(continentForIso3('GLP')).toBe('north-america');
    expect(continentForIso3('MTQ')).toBe('north-america');
    expect(continentForIso3('BES')).toBe('north-america');
    expect(continentForIso3('MYT')).toBe('africa');
    expect(continentForIso3('REU')).toBe('africa');
    expect(continentForIso3('AUS')).toBe('oceania');
    expect(continentForIso3('XKX')).toBe('europe');
    expect(continentForIso3('TWN')).toBe('asia');
    expect(continentForIso3('tuv')).toBe('oceania');
    expect(continentForIso3('ZZZ')).toBeNull();
  });

  it('puts every region in one of the six non-empty continent buckets', () => {
    const counts = CONTINENTS.map(
      (continent) =>
        [...CONTINENT_BY_ISO3.values()].filter((value) => value === continent.id).length,
    );
    expect(counts.every((count) => count > 0)).toBe(true);
    expect(counts.reduce((total, count) => total + count, 0)).toBe(CONTINENT_BY_ISO3.size);
  });

  it('maps microstate groups when no ISO row is available', () => {
    expect(continentForMicrostateGroup('Europe')).toBe('europe');
    expect(continentForMicrostateGroup('Asia & Middle East')).toBe('asia');
    expect(continentForMicrostateGroup('Africa & Indian Ocean')).toBe('africa');
    expect(continentForMicrostateGroup('Caribbean')).toBe('north-america');
    expect(continentForMicrostateGroup('Pacific')).toBe('oceania');
    expect(continentForMicrostateGroup('Unknown')).toBeNull();
    expect(continentForMicrostateGroup(undefined)).toBeNull();
  });
});
