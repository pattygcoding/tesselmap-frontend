import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  US_TERRITORIES,
  US_TERRITORY_BAND_HEIGHT,
  US_TERRITORY_COUNT,
  usRegionCount,
} from '../geo/usTerritories';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectUsMapGeometry,
  type CountryFeatureProperties,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';
import { US_STATE_COUNT } from '../lib/subdivisions';

const fixturesDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const worldTopo = JSON.parse(
  readFileSync(resolve(fixturesDir, 'world-50m-iso3.json'), 'utf8'),
) as Topology<{ countries: GeometryCollection<CountryFeatureProperties> }>;

const statesTopo = JSON.parse(
  readFileSync(resolve(fixturesDir, 'us-states-10m-usps.json'), 'utf8'),
) as Topology<{ states: GeometryCollection<SubdivisionFeatureProperties> }>;

const worldFc = feature(worldTopo, worldTopo.objects.countries) as unknown as FeatureCollection<
  Geometry,
  CountryFeatureProperties
>;

const statesFc = feature(statesTopo, statesTopo.objects.states) as unknown as FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
>;

describe('US territories', () => {
  it('exposes the five inhabited territories with two-letter codes', () => {
    expect(US_TERRITORIES.map((territory) => territory.code)).toEqual([
      'AS',
      'GU',
      'MP',
      'PR',
      'VI',
    ]);
    expect(US_TERRITORIES.map((territory) => territory.name)).toEqual([
      'American Samoa',
      'Guam',
      'Northern Mariana Islands',
      'Puerto Rico',
      'U.S. Virgin Islands',
    ]);
    expect(US_TERRITORY_COUNT).toBe(5);
    expect(usRegionCount(false)).toBe(US_STATE_COUNT);
    expect(usRegionCount(true)).toBe(US_STATE_COUNT + US_TERRITORY_COUNT);
  });

  it('projects only the 50 states when territories are off', () => {
    const bundle = projectUsMapGeometry(statesFc, worldFc, false);

    expect(bundle.countries).toHaveLength(50);
    expect(bundle.territories).toEqual([]);
    expect(bundle.catalog).toHaveLength(50);
    expect(bundle.nameByIso3.has('PR')).toBe(false);
  });

  it('projects five inset territories below the states when enabled', () => {
    const bundle = projectUsMapGeometry(statesFc, worldFc, true);

    expect(bundle.countries).toHaveLength(50);
    expect(bundle.territories).toHaveLength(US_TERRITORY_COUNT);
    expect(bundle.territories.map((territory) => territory.code).sort()).toEqual([
      'AS',
      'GU',
      'MP',
      'PR',
      'VI',
    ]);
    expect(bundle.territories.every((territory) => territory.d.length > 0)).toBe(true);
    expect(bundle.catalog).toHaveLength(usRegionCount(true));

    const catalogIds = bundle.catalog.map((item) => item.iso3);
    for (const territory of US_TERRITORIES) {
      expect(catalogIds, territory.code).toContain(territory.code);
      expect(bundle.nameByIso3.get(territory.code)).toBe(territory.name);
    }

    // The main states stop above the inset band; the frames fill the band inside the margins.
    const bandTop = MAP_VIEWBOX_HEIGHT - US_TERRITORY_BAND_HEIGHT;
    expect(bundle.labelCandidates.every((label) => label.y <= bandTop)).toBe(true);
    expect(bundle.territories.every((territory) => territory.frame.y >= bandTop)).toBe(true);
    const first = bundle.territories[0].frame;
    const last = bundle.territories[bundle.territories.length - 1].frame;
    expect(first.x).toBeGreaterThanOrEqual(MAP_PADDING);
    expect(last.x + last.width).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH - MAP_PADDING + 0.01);
    expect(last.y + last.height).toBeLessThanOrEqual(MAP_VIEWBOX_HEIGHT - MAP_PADDING + 0.01);
    expect(new Set(bundle.territories.map((territory) => territory.frame.width)).size).toBe(1);
  });
});
