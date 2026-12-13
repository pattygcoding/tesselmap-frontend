import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { MEXICO_MAP_FRAME, MEXICO_REGION_COUNT } from '../geo/mexico';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  MEXICO_PROJECT_OPTIONS,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const mexicoTopo = JSON.parse(
  readFileSync(resolve(base, 'mexico-states-10m-iso3166.json'), 'utf8'),
) as Topology<{ states: GeometryCollection<SubdivisionFeatureProperties> }>;

const mexicoFc = feature(
  mexicoTopo,
  mexicoTopo.objects.states,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Mexico base map', () => {
  it('contains the 31 states and Mexico City as MX-* regions', () => {
    expect(MEXICO_REGION_COUNT).toBe(32);
    expect(mexicoFc.features).toHaveLength(32);
    const ids = mexicoFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['MX-AGU', 'MX-CMX', 'MX-JAL', 'MX-NLE', 'MX-YUC', 'MX-ZAC']),
    );
    expect(new Set(ids).size).toBe(32);
    expect(ids).not.toContain('MEX');
    // Mexico City uses the current ISO code, not Natural Earth's retired MX-DIF.
    expect(ids).not.toContain('MX-DIF');
    for (const entry of mexicoFc.features) {
      expect(entry.properties.parentIso3).toBe('MEX');
    }
    const cmx = mexicoFc.features.find((entry) => entry.properties.iso3 === 'MX-CMX');
    expect(cmx?.properties.name).toBe('Ciudad de México');
  });

  it('uses d3-safe winding: every state is smaller than a hemisphere', () => {
    for (const entry of mexicoFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every state inside the fitted viewport without invalid paths', () => {
    expect(MEXICO_MAP_FRAME).toEqual({ west: -119, south: 14, east: -86, north: 33 });
    const bundle = projectWorldGeometry(
      mexicoFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      MEXICO_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(32);
    expect(bundle.catalog).toHaveLength(32);
    expect(bundle.microstatePins).toHaveLength(0);
    for (const country of bundle.countries) {
      expect(country.d.length, country.iso3).toBeGreaterThan(0);
      expect(country.d.includes('NaN'), country.iso3).toBe(false);
    }
    for (const label of bundle.labelCandidates) {
      expect(label.x, `${label.iso3} label x`).toBeGreaterThanOrEqual(0);
      expect(label.x, `${label.iso3} label x`).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH);
      expect(label.y, `${label.iso3} label y`).toBeGreaterThanOrEqual(0);
      expect(label.y, `${label.iso3} label y`).toBeLessThanOrEqual(MAP_VIEWBOX_HEIGHT);
    }
    expect(bundle.labelCandidates).toHaveLength(32);
  });
});
