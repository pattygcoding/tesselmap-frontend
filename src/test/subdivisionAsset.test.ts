import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { SubdivisionFeatureProperties } from '../geo/useWorldGeometry';

const topoPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/subdivisions-50m-iso3166.json',
);

const topo = JSON.parse(readFileSync(topoPath, 'utf8')) as Topology<{
  subdivisions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

describe('Subdivision asset', () => {
  const fc = feature(topo, topo.objects.subdivisions) as unknown as {
    features: Feature<Geometry, SubdivisionFeatureProperties>[];
  };

  it('contains the 13 Canadian, 4 UK, and 8 Australian subdivisions with parents', () => {
    expect(fc.features).toHaveLength(25);
    const byParent = (parentIso3: string) =>
      fc.features.filter((entry) => entry.properties.parentIso3 === parentIso3);
    expect(byParent('CAN')).toHaveLength(13);
    expect(byParent('GBR')).toHaveLength(4);
    expect(byParent('AUS')).toHaveLength(8);
    expect(fc.features.map((entry) => entry.id)).toEqual(
      expect.arrayContaining(['CA-ON', 'GB-SCT', 'AU-NSW', 'CA-NT', 'AU-NT']),
    );
  });

  it('uses d3-safe winding: every subdivision is smaller than a hemisphere', () => {
    // A polygon wound the wrong way is interpreted as its complement (the rest of the globe),
    // which fills the whole map. geoArea exposes that mistake regardless of projection.
    for (const entry of fc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });
});