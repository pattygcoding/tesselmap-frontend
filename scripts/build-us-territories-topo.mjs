import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoArea } from 'd3-geo';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * Builds public/topo/us-territories-subdivisions.json and the backend territory registry
 * from Census TIGERweb. Puerto Rico uses its 78 municipios, Guam its 19 municipalities,
 * American Samoa its 16 counties, the U.S. Virgin Islands its 3 islands, and the Northern
 * Mariana Islands its 4 municipalities. Region ids are short stable codes (PR001, GU001, …).
 */
const SERVICE =
  'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/tigerWMS_Current/MapServer';

const TERRITORIES = [
  { code: 'PR', name: 'Puerto Rico', layer: 82, where: "STATE='72'", regionKind: 'municipio' },
  { code: 'GU', name: 'Guam', layer: 22, where: "STATE='66'", regionKind: 'municipality' },
  { code: 'AS', name: 'American Samoa', layer: 22, where: "STATE='60'", regionKind: 'county' },
  { code: 'VI', name: 'U.S. Virgin Islands', layer: 82, where: "STATE='78'", regionKind: 'island' },
  {
    code: 'MP',
    name: 'Northern Mariana Islands',
    layer: 82,
    where: "STATE='69'",
    regionKind: 'municipality',
  },
];

const EXPECTED_COUNT = { PR: 78, GU: 19, AS: 16, VI: 3, MP: 4 };

const topoPath = path.join(rootDir, 'public', 'topo', 'us-territories-subdivisions.json');
const registryPath = path.resolve(
  rootDir,
  '..',
  'tesselmapper-backend',
  'src',
  'common',
  'registries',
  'us-territory-maps.registry.ts',
);

async function fetchFeatures(territory) {
  const url =
    `${SERVICE}/${territory.layer}/query?` +
    `where=${encodeURIComponent(territory.where)}` +
    '&outFields=GEOID,NAME,STATE&returnGeometry=true&outSR=4326&f=geojson';
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`TIGERweb ${territory.code} failed (${res.status})`);
  }
  const json = await res.json();
  if (json.error) throw new Error(`TIGERweb ${territory.code}: ${json.error.message}`);
  if (!Array.isArray(json.features)) {
    throw new Error(`TIGERweb ${territory.code} returned no features`);
  }
  return json.features;
}

function displayName(raw) {
  const name = String(raw).trim();
  if (/ municipality$/i.test(name)) return name.replace(/ municipality$/i, ' Municipality');
  if (/ county$/i.test(name)) return name.replace(/ county$/i, ' County');
  return name;
}

/**
 * TIGERweb emits ESRI ring orientation (clockwise exteriors). d3-geo treats a clockwise
 * exterior as the polygon's complement, which would fill the whole map. Reverse every ring
 * of a feature whose spherical area exceeds a hemisphere.
 */
function ensureD3Winding(geometry) {
  const probe = { type: 'Feature', properties: {}, geometry };
  if (geoArea(probe) <= Math.PI) return geometry;
  const reverseRing = (ring) => [...ring].reverse();
  if (geometry.type === 'Polygon') {
    return { ...geometry, coordinates: geometry.coordinates.map(reverseRing) };
  }
  if (geometry.type === 'MultiPolygon') {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((polygon) => polygon.map(reverseRing)),
    };
  }
  return geometry;
}

const features = [];
const territoryBlocks = [];

for (const territory of TERRITORIES) {
  const raw = (await fetchFeatures(territory)).filter(
    (feature) => !/not defined/i.test(String(feature.properties?.NAME ?? '')),
  );
  raw.sort((a, b) => String(a.properties.GEOID).localeCompare(String(b.properties.GEOID)));
  if (raw.length !== EXPECTED_COUNT[territory.code]) {
    throw new Error(
      `Expected ${EXPECTED_COUNT[territory.code]} ${territory.code} subdivisions, got ${raw.length}.`,
    );
  }
  const regions = raw.map((feature, index) => {
    const code = `${territory.code}${String(index + 1).padStart(3, '0')}`;
    const name = displayName(feature.properties.NAME);
    features.push({
      type: 'Feature',
      id: code,
      properties: {
        iso3: code,
        name,
        parentIso3: 'USA',
        stateCode: territory.code,
        regionKind: territory.regionKind,
      },
      geometry: ensureD3Winding(feature.geometry),
    });
    return { code, name };
  });
  territoryBlocks.push({ ...territory, regions });
}

const output = topology({ subdivisions: { type: 'FeatureCollection', features } }, 1e5);
for (const feature of features) {
  const area = geoArea(feature);
  if (area <= 0 || area > Math.PI) {
    throw new Error(`Unsafe winding for ${feature.id} (spherical area ${area}).`);
  }
}
fs.writeFileSync(topoPath, JSON.stringify(output));
const sizeKb = (fs.statSync(topoPath).size / 1024).toFixed(1);
console.log(`Wrote ${features.length} territory subdivisions to ${path.relative(rootDir, topoPath)} (${sizeKb} KB)`);

const blocks = territoryBlocks
  .map((territory) => {
    const entries = territory.regions
      .map((region) => `      { code: '${region.code}', name: '${region.name.replace(/'/g, "\\'")}' },`)
      .join('\n');
    return `  {
    territoryCode: '${territory.code}',
    territoryName: '${territory.name}',
    regionKind: '${territory.regionKind}',
    regions: [
${entries}
    ],
  },`;
  })
  .join('\n');

const registry = `/**
 * US territory subdivision registries for the five inhabited territories.
 * Generated by tesselmapper-frontend/scripts/build-us-territories-topo.mjs — do not edit by hand.
 * Source: Census TIGERweb (tigerWMS_Current). Region ids are short stable codes.
 */
import type { CountyRegionKind, UsCounty } from './us-counties.registry';

export type TerritoryCode = 'PR' | 'GU' | 'AS' | 'VI' | 'MP';

export interface UsTerritoryMap {
  territoryCode: TerritoryCode;
  territoryName: string;
  regionKind: CountyRegionKind;
  regions: readonly UsCounty[];
}

export const US_TERRITORY_MAPS: readonly UsTerritoryMap[] = [
${blocks}
];

export const TERRITORY_MAP_BY_CODE: ReadonlyMap<TerritoryCode, UsTerritoryMap> = new Map(
  US_TERRITORY_MAPS.map((map) => [map.territoryCode, map]),
);

/** Looks up the territory map for a base map id such as \`us_territories_pr\`. */
export function territoryMapForBaseMap(baseMap: string): UsTerritoryMap | null {
  const match = /^us_territories_(pr|gu|as|vi|mp)$/.exec(baseMap);
  if (!match) return null;
  return TERRITORY_MAP_BY_CODE.get(match[1].toUpperCase() as TerritoryCode) ?? null;
}
`;

fs.writeFileSync(registryPath, registry);
console.log(`Wrote territory registry to ${path.relative(rootDir, registryPath)}`);
