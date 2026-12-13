import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { FeatureCollection, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { US_COUNTY_TOTAL } from '../geo/usCounties';
import {
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectCountyMapGeometry,
  type CountyFeatureProperties,
} from '../geo/useWorldGeometry';

const topoPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/us-counties-10m-fips.json',
);

const topo = JSON.parse(readFileSync(topoPath, 'utf8')) as Topology<{
  counties: GeometryCollection<CountyFeatureProperties>;
}>;

const fc = feature(topo, topo.objects.counties) as unknown as FeatureCollection<
  Geometry,
  CountyFeatureProperties
>;

describe('national US county map', () => {
  it('reuses the shared topology for all 50 states with no extra asset', () => {
    expect(fc.features).toHaveLength(US_COUNTY_TOTAL);
    const stateCodes = new Set(fc.features.map((entry) => entry.properties.stateCode));
    expect(stateCodes.size).toBe(50);
    expect(stateCodes.has('AK')).toBe(true);
    expect(stateCodes.has('HI')).toBe(true);
    expect(stateCodes.has('LA')).toBe(true);
    expect(stateCodes.has('TX')).toBe(true);
    // Territories live in their own topology and stay off the national county map.
    expect(stateCodes.has('PR')).toBe(false);
  });

  it('projects every county inside the viewport without invalid paths', () => {
    const bundle = projectCountyMapGeometry(fc);

    expect(bundle.countries).toHaveLength(US_COUNTY_TOTAL);
    expect(bundle.catalog).toHaveLength(US_COUNTY_TOTAL);
    expect(bundle.microstatePins).toHaveLength(0);
    for (const country of bundle.countries) {
      expect(country.d.length, country.iso3).toBeGreaterThan(0);
      expect(country.d.includes('NaN'), country.iso3).toBe(false);
    }
    // One candidate per county; the label layout caps how many actually render.
    expect(bundle.labelCandidates).toHaveLength(US_COUNTY_TOTAL);
    for (const label of bundle.labelCandidates) {
      expect(Number.isFinite(label.x), `${label.iso3} label x`).toBe(true);
      expect(Number.isFinite(label.y), `${label.iso3} label y`).toBe(true);
      expect(label.x).toBeGreaterThanOrEqual(0);
      expect(label.x).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH);
      expect(label.y).toBeGreaterThanOrEqual(0);
      expect(label.y).toBeLessThanOrEqual(MAP_VIEWBOX_HEIGHT);
    }
  });
});
