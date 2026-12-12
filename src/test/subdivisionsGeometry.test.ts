import { describe, expect, it } from 'vitest';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type CountryFeatureProperties,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const square = (offset: number): Geometry => ({
  type: 'Polygon',
  coordinates: [
    [
      [offset, 0],
      [offset + 10, 0],
      [offset + 10, 10],
      [offset, 10],
      [offset, 0],
    ],
  ],
});

function worldCollection(
  entries: ReadonlyArray<{ id: string; name: string }>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  return {
    type: 'FeatureCollection',
    features: entries.map((entry, index) => ({
      type: 'Feature',
      id: entry.id,
      properties: { iso3: entry.id, name: entry.name },
      geometry: square(index * 20),
    })),
  };
}

function subdivisionCollection(
  entries: ReadonlyArray<{ id: string; name: string; parentIso3: string }>,
): FeatureCollection<Geometry, SubdivisionFeatureProperties> {
  return {
    type: 'FeatureCollection',
    features: entries.map((entry, index) => ({
      type: 'Feature',
      id: entry.id,
      properties: { iso3: entry.id, name: entry.name, parentIso3: entry.parentIso3 },
      geometry: square(index * 20 + 5),
    })),
  };
}

describe('Subdivision geometry', () => {
  const world = worldCollection([
    { id: 'USA', name: 'United States' },
    { id: 'CAN', name: 'Canada' },
    { id: 'FRA', name: 'France' },
  ]);
  const subdivisions = subdivisionCollection([
    { id: 'CA', name: 'California', parentIso3: 'USA' },
    { id: 'CA-ON', name: 'Ontario', parentIso3: 'CAN' },
  ]);

  it('projects subdivision polygons and swaps out their parent catalog entries', () => {
    const bundle = projectWorldGeometry(world, 'naturalEarth1', subdivisions);

    expect(bundle.subdivisions.map((subdivision) => subdivision.iso3)).toEqual(['CA', 'CA-ON']);
    expect(bundle.subdivisions.map((subdivision) => subdivision.parentIso3)).toEqual([
      'USA',
      'CAN',
    ]);
    expect(bundle.subdivisions.every((subdivision) => subdivision.d.length > 0)).toBe(true);
    // Parent countries still render geometry-wise; the canvas hides the ones with subdivisions.
    expect(bundle.countries.map((country) => country.iso3)).toEqual(['USA', 'CAN', 'FRA']);
    expect(bundle.catalog.some((item) => item.iso3 === 'USA')).toBe(false);
    expect(bundle.catalog.some((item) => item.iso3 === 'CAN')).toBe(false);
    expect(bundle.catalog.some((item) => item.iso3 === 'CA')).toBe(true);
    expect(bundle.catalog.some((item) => item.iso3 === 'CA-ON')).toBe(true);
    expect(bundle.catalog.some((item) => item.iso3 === 'FRA')).toBe(true);
    expect(bundle.catalog.find((item) => item.iso3 === 'CA')?.continent).toBe('north-america');
    expect(bundle.catalog.find((item) => item.iso3 === 'CA-ON')?.continent).toBe(
      'north-america',
    );
    expect(bundle.catalog.find((item) => item.iso3 === 'FRA')?.continent).toBe('europe');
    expect(bundle.nameByIso3.get('CA-ON')).toBe('Ontario');
    // Labels follow the same rule: subdivided parents are labelled by their parts.
    expect(bundle.labelCandidates.map((candidate) => candidate.iso3)).toEqual([
      'FRA',
      'CA',
      'CA-ON',
    ]);
    expect(bundle.labelCandidates.every((candidate) => candidate.area > 0)).toBe(true);
    expect(
      bundle.labelCandidates.every(
        (candidate) => Number.isFinite(candidate.x) && Number.isFinite(candidate.y),
      ),
    ).toBe(true);
  });

  it('keeps the world-only catalog when no subdivision groups are enabled', () => {
    const bundle = projectWorldGeometry(world, 'naturalEarth1');

    expect(bundle.subdivisions).toEqual([]);
    expect(bundle.catalog.some((item) => item.iso3 === 'USA')).toBe(true);
    expect(bundle.catalog.some((item) => item.iso3 === 'CAN')).toBe(true);
    expect(bundle.catalog.some((item) => item.iso3 === 'CA')).toBe(false);
    expect(bundle.catalog.some((item) => item.iso3 === 'CA-ON')).toBe(false);
    expect(bundle.catalog.find((item) => item.iso3 === 'USA')?.continent).toBe('north-america');
    expect(bundle.catalog.find((item) => item.iso3 === 'CAN')?.continent).toBe('north-america');
    expect(bundle.catalog.find((item) => item.iso3 === 'FRA')?.continent).toBe('europe');
    expect(bundle.labelCandidates.map((candidate) => candidate.iso3)).toEqual([
      'USA',
      'CAN',
      'FRA',
    ]);
  });

  it('supports regional frames with clipped neighbours and a microstate allowlist', () => {
    // Clockwise rings are small polygons for d3; the shared `square` helper is counter-clockwise
    // and is read as the rest of the globe, which cannot exercise clipping.
    const smallSquare = (offset: number): Geometry => ({
      type: 'Polygon',
      coordinates: [
        [
          [offset, 0],
          [offset, 10],
          [offset + 10, 10],
          [offset + 10, 0],
          [offset, 0],
        ],
      ],
    });
    const regionalWorld = worldCollection([
      { id: 'AAA', name: 'Alpha' },
      { id: 'BBB', name: 'Beta' },
      { id: 'OFF', name: 'Off frame' },
    ]);
    regionalWorld.features = regionalWorld.features.map((entry, index) => ({
      ...entry,
      geometry: smallSquare(index * 20),
    }));
    const bundle = projectWorldGeometry(
      regionalWorld,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      {
        worldProjection: false,
        includeMicrostates: true,
        microstateIds: new Set(['AND', 'LUX']),
        fitFrame: { west: -10, south: -5, east: 35, north: 15 },
        clipToViewport: true,
      },
    );

    // The third square (lon 40-50) sits outside the frame and is clipped away entirely.
    expect(bundle.countries.map((country) => country.iso3)).toEqual(['AAA', 'BBB']);
    expect(bundle.catalog.some((item) => item.iso3 === 'OFF')).toBe(false);
    expect(bundle.microstatePins.map((pin) => pin.iso3).sort()).toEqual(['AND', 'LUX']);
    expect(bundle.countries.every((country) => country.d.length > 0)).toBe(true);
  });

  it('projects the US states alone as a fitted base map without world pins', () => {
    const bundle = projectWorldGeometry(
      subdivisions,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      { worldProjection: false, includeMicrostates: false },
    );

    expect(bundle.countries.map((country) => country.iso3)).toEqual(['CA', 'CA-ON']);
    expect(bundle.countries.every((country) => country.d.length > 0)).toBe(true);
    expect(bundle.subdivisions).toEqual([]);
    expect(bundle.microstatePins).toEqual([]);
    expect(bundle.labelCandidates.map((candidate) => candidate.iso3)).toEqual(['CA', 'CA-ON']);
    expect(bundle.catalog.every((item) => item.continent === 'north-america')).toBe(true);
  });
});