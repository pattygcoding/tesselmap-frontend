import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea, geoBounds } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import {
  DEFAULT_US_HISTORY_ERA,
  US_HISTORY_ERAS,
  US_HISTORY_ERA_MERGES,
  US_HISTORY_ERA_TERRITORIES,
  isUsHistoryEraId,
  isUsHistoryTerritoryId,
  usHistoryEraFor,
  usHistoryMergedStates,
  usHistoryRegionCount,
  usHistoryStateCount,
  usHistoryStatesForEra,
  usHistoryTerritoriesForEra,
} from '@/geo/usHistory';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectUsMapGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');
type HistoryTopology = Topology & {
  objects: {
    states: GeometryCollection<SubdivisionFeatureProperties>;
    eras: Record<string, GeometryCollection<SubdivisionFeatureProperties>>;
  };
};
const historyTopo = JSON.parse(
  readFileSync(resolve(base, 'us-history-10m-usps.json'), 'utf8'),
) as HistoryTopology;

type EraId = Parameters<typeof usHistoryStatesForEra>[0];
type EraFeature = Feature<Geometry, SubdivisionFeatureProperties>;

function eraFc(eraId: EraId): FeatureCollection<Geometry, SubdivisionFeatureProperties> {
  return feature(
    historyTopo,
    historyTopo.objects.eras[eraId],
  ) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;
}

const baseFc = feature(
  historyTopo,
  historyTopo.objects.states,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;
const baseByCode = new Map(
  baseFc.features.map((entry) => [String(entry.id ?? entry.properties?.iso3 ?? ''), entry]),
);
const baseCodes = [...baseByCode.keys()].sort();

function areaOf(entry: EraFeature): number {
  return geoArea(entry as never);
}

function eraFeature(eraId: EraId, code: string): EraFeature {
  const found = eraFc(eraId).features.find(
    (entry) => String(entry.id ?? entry.properties?.iso3 ?? '') === code,
  );
  if (!found) throw new Error(`${eraId} has no feature ${code}`);
  return found as EraFeature;
}

/** [west, south, east, north] of a state in the era. */
function boundsOf(eraId: EraId, code: string): [number, number, number, number] {
  const [[west, south], [east, north]] = geoBounds(eraFeature(eraId, code) as never);
  return [west, south, east, north];
}

describe('US history map eras', () => {
  it('lists the 13 eras in order with the requested year ranges', () => {
    expect(US_HISTORY_ERAS.map((era) => era.id)).toEqual([
      '1776-1783',
      '1783-1803',
      '1803-1818',
      '1818-1845',
      '1845-1848',
      '1848-1853',
      '1853-1861',
      '1861-1865',
      '1865-1867',
      '1867-1889',
      '1889-1912',
      '1912-1959',
      '1959-present',
    ]);
    expect(US_HISTORY_ERAS.map((era) => era.range)).toEqual([
      '1776–1783',
      '1783–1803',
      '1803–1818',
      '1818–1845',
      '1845–1848',
      '1848–1853',
      '1853–1861',
      '1861–1865',
      '1865–1867',
      '1867–1889',
      '1889–1912',
      '1912–1959',
      '1959–Present',
    ]);
    expect(DEFAULT_US_HISTORY_ERA).toBe('1959-present');
    for (const era of US_HISTORY_ERAS) {
      expect(isUsHistoryEraId(era.id), era.id).toBe(true);
      expect(era.labelKey.startsWith('usHistory.eras.'), era.id).toBe(true);
    }
    expect(isUsHistoryEraId('1600-1700')).toBe(false);
    expect(usHistoryEraFor('1959-present').id).toBe('1959-present');
  });

  it('grows the map one era at a time up to the 50 states', () => {
    expect(US_HISTORY_ERAS.map((era) => usHistoryStateCount(era.id))).toEqual([
      13, 17, 21, 28, 30, 31, 34, 36, 37, 42, 48, 48, 50,
    ]);
    // Later eras keep every earlier state, and each new state joins once.
    let previous = new Set<string>();
    for (const era of US_HISTORY_ERAS) {
      const states = usHistoryStatesForEra(era.id);
      expect(new Set(states).size, era.id).toBe(states.length);
      for (const code of previous) {
        expect(states, `${era.id} keeps ${code}`).toContain(code);
      }
      previous = new Set(states);
    }
    // The present era is exactly the 50 states in the bundled topology.
    expect([...previous].sort()).toEqual(baseCodes);
    expect(baseCodes).toHaveLength(50);
    // Every era only names states the map can actually draw.
    for (const era of US_HISTORY_ERAS) {
      for (const code of usHistoryStatesForEra(era.id)) {
        expect(baseCodes, `${era.id} ${code}`).toContain(code);
      }
    }
  });

  it('ships one geometry collection per era with exactly that era’s states and territories', () => {
    expect(Object.keys(historyTopo.objects.eras)).toEqual(US_HISTORY_ERAS.map((era) => era.id));
    for (const era of US_HISTORY_ERAS) {
      const features = eraFc(era.id).features;
      const codes = features.map((entry) => String(entry.id ?? entry.properties?.iso3 ?? '')).sort();
      const expected = [
        ...usHistoryStatesForEra(era.id),
        ...usHistoryTerritoriesForEra(era.id).map((territory) => territory.id),
      ].sort();
      expect(codes, era.id).toEqual(expected);
      for (const entry of features) {
        expect(entry.properties.parentIso3, `${era.id} ${entry.id}`).toBe('USA');
      }
    }
  });

  it('dissolves each territory from the present-day states it covered', () => {
    for (const era of US_HISTORY_ERAS) {
      const territories = usHistoryTerritoriesForEra(era.id);
      expect(territories, era.id).toEqual(US_HISTORY_ERA_TERRITORIES[era.id] ?? []);
      const states = new Set(usHistoryStatesForEra(era.id));
      const claimed = new Set<string>();
      const ids = new Set<string>();
      for (const territory of territories) {
        expect(territory.id, era.id).toMatch(/^TER-[A-Z]{2}$/);
        expect(ids.has(territory.id), `${era.id} duplicate ${territory.id}`).toBe(false);
        ids.add(territory.id);
        expect(territory.states.length, `${era.id} ${territory.id}`).toBeGreaterThan(0);
        for (const code of territory.states) {
          // A territory can only cover land that is not a state in that era.
          expect(states.has(code), `${era.id} ${code}`).toBe(false);
          expect(claimed.has(code), `${era.id} ${code} in two territories`).toBe(false);
          claimed.add(code);
        }
        const feature = eraFeature(era.id, territory.id);
        expect(isUsHistoryTerritoryId(territory.id)).toBe(true);
        expect(feature.properties.name, `${era.id} ${territory.id}`).toBe(territory.name);
        // The dissolved shape's area equals the sum of its member states.
        const expectedArea = territory.states.reduce(
          (sum, code) => sum + areaOf(baseByCode.get(code) as EraFeature),
          0,
        );
        expect(areaOf(feature), `${era.id} ${territory.id}`).toBeCloseTo(expectedArea, 6);
      }
    }
    // Eras with no recognized territories ship no TER-XX features.
    expect(eraFc('1776-1783').features.some((entry) => isUsHistoryTerritoryId(String(entry.id)))).toBe(
      false,
    );
    expect(
      eraFc('1959-present').features.some((entry) => isUsHistoryTerritoryId(String(entry.id))),
    ).toBe(false);
    // The 1861–1865 snapshot carries Indian Territory and Dakota Territory, among others.
    const civilWar = eraFc('1861-1865').features.map((entry) => String(entry.id)).sort();
    expect(civilWar).toContain('TER-OK');
    expect(civilWar).toContain('TER-DK');
    expect(civilWar.filter(isUsHistoryTerritoryId)).toHaveLength(10);
  });

  it('counts regions with and without the era’s territories', () => {
    expect(usHistoryRegionCount('1783-1803', false)).toBe(17);
    expect(usHistoryRegionCount('1783-1803', true)).toBe(19);
    expect(usHistoryRegionCount('1861-1865', false)).toBe(36);
    expect(usHistoryRegionCount('1861-1865', true)).toBe(46);
    expect(usHistoryRegionCount('1912-1959', true)).toBe(50);
    // Eras without territories do not change when the option is on.
    expect(usHistoryRegionCount('1776-1783', true)).toBe(13);
    expect(usHistoryRegionCount('1959-present', true)).toBe(50);
  });

  it('folds historic borders into the era state shapes', () => {
    const baseArea = (code: string) => areaOf(baseByCode.get(code) as EraFeature);

    for (const era of US_HISTORY_ERAS) {
      const merges = usHistoryMergedStates(era.id);
      expect(merges, era.id).toEqual(US_HISTORY_ERA_MERGES[era.id] ?? {});
      for (const code of usHistoryStatesForEra(era.id)) {
        const absorbed = merges[code];
        const actual = areaOf(eraFeature(era.id, code));
        if (absorbed) {
          const expected =
            baseArea(code) + absorbed.reduce((sum, absorbedCode) => sum + baseArea(absorbedCode), 0);
          expect(actual, `${era.id} ${code} includes ${absorbed.join('+')}`).toBeCloseTo(
            expected,
            6,
          );
        } else {
          expect(actual, `${era.id} ${code}`).toBeCloseTo(baseArea(code), 9);
        }
      }
    }
  });

  it('draws the historic extents of the merged states', () => {
    // 1776–1783: Virginia reaches Kentucky and West Virginia, North Carolina reaches
    // Tennessee, Georgia reaches Alabama and Mississippi, Massachusetts reaches Maine.
    expect(boundsOf('1776-1783', 'VA')[0]).toBeLessThan(-89); // Kentucky's western tip
    expect(boundsOf('1776-1783', 'NC')[0]).toBeLessThan(-90); // Tennessee's Mississippi River line
    expect(boundsOf('1776-1783', 'GA')[0]).toBeLessThan(-91.5); // Mississippi's western border
    expect(boundsOf('1776-1783', 'MA')[2]).toBeGreaterThan(-67.1); // Maine's eastern border
    // 1783–1803: West Virginia and Maine stay folded in; Kentucky is its own state (1792),
    // and Georgia (ceded 1802) and North Carolina (ceded 1790) are back to today's outlines.
    expect(boundsOf('1783-1803', 'VA')[3]).toBeGreaterThan(40.5); // West Virginia's north
    expect(boundsOf('1783-1803', 'VA')[0]).toBeGreaterThan(-89);
    expect(boundsOf('1783-1803', 'MA')[2]).toBeGreaterThan(-67.1);
    expect(eraFc('1783-1803').features.some((entry) => entry.id === 'KY')).toBe(true);
    expect(boundsOf('1783-1803', 'GA')[0]).toBeGreaterThan(-86);
    expect(boundsOf('1783-1803', 'NC')[0]).toBeGreaterThan(-85);
    // Maine is a state from 1820; West Virginia a state from 1863.
    expect(eraFc('1818-1845').features.some((entry) => entry.id === 'ME')).toBe(true);
    expect(boundsOf('1818-1845', 'MA')[2]).toBeLessThan(-69);
    expect(boundsOf('1818-1845', 'VA')[3]).toBeGreaterThan(40.5);
    expect(boundsOf('1853-1861', 'VA')[3]).toBeGreaterThan(40.5);
    expect(eraFc('1861-1865').features.some((entry) => entry.id === 'WV')).toBe(true);
    expect(boundsOf('1861-1865', 'VA')[3]).toBeLessThan(40); // modern Virginia's north
    // From 1889–1912 on the outlines match today's states.
    expect(US_HISTORY_ERAS.filter((era) => Object.keys(usHistoryMergedStates(era.id)).length > 0))
      .toHaveLength(7);
  });

  it('fits and centers each era on its own states', () => {
    const erasToCheck: EraId[] = ['1776-1783', '1853-1861', '1912-1959', '1959-present'];
    for (const eraId of erasToCheck) {
      const fc = eraFc(eraId);
      const bundle = projectUsMapGeometry(fc, null, false);
      expect(bundle.countries, eraId).toHaveLength(fc.features.length);
      expect(bundle.catalog, eraId).toHaveLength(fc.features.length);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const country of bundle.countries) {
        expect(country.d.length, `${eraId} ${country.iso3}`).toBeGreaterThan(0);
        expect(country.d.includes('NaN'), `${eraId} ${country.iso3}`).toBe(false);
        for (const match of country.d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) {
          const x = Number(match[1]);
          const y = Number(match[2]);
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
      }
      // The projection fills the padded viewport...
      expect(minX, `${eraId} west`).toBeGreaterThanOrEqual(MAP_PADDING - 1.5);
      expect(minY, `${eraId} north`).toBeGreaterThanOrEqual(MAP_PADDING - 1.5);
      expect(maxX, `${eraId} east`).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH - MAP_PADDING + 1.5);
      expect(maxY, `${eraId} south`).toBeLessThanOrEqual(MAP_VIEWBOX_HEIGHT - MAP_PADDING + 1.5);
      const spanX = (maxX - minX) / (MAP_VIEWBOX_WIDTH - MAP_PADDING * 2);
      const spanY = (maxY - minY) / (MAP_VIEWBOX_HEIGHT - MAP_PADDING * 2);
      expect(Math.max(spanX, spanY), `${eraId} fill`).toBeGreaterThan(0.97);
      // ...and centers the era instead of pinning it to one side of the 50-state frame.
      expect(
        Math.abs((minX + maxX) / 2 - MAP_VIEWBOX_WIDTH / 2),
        `${eraId} center x`,
      ).toBeLessThanOrEqual(3);
      expect(
        Math.abs((minY + maxY) / 2 - MAP_VIEWBOX_HEIGHT / 2),
        `${eraId} center y`,
      ).toBeLessThanOrEqual(3);
    }

    // With the territories option off, only the era's states are projected.
    const withTerritories = eraFc('1861-1865');
    const statesOnly = {
      ...withTerritories,
      features: withTerritories.features.filter(
        (entry) => !isUsHistoryTerritoryId(String(entry.id ?? '')),
      ),
    };
    expect(projectUsMapGeometry(statesOnly, null, false).countries).toHaveLength(36);
    expect(projectUsMapGeometry(withTerritories, null, false).countries).toHaveLength(46);
  }, 20_000);
});

