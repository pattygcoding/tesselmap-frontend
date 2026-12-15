import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * Builds public/topo/us-counties-10m-fips.json from us-atlas for the supported county
 * maps, and regenerates the backend county registry so both apps share one list.
 * Region ids are 5-digit FIPS codes; every county name gets a " County" suffix.
 */
const STATES = [
  { prefix: '02', stateCode: 'AK', stateName: 'Alaska' },
  { prefix: '01', stateCode: 'AL', stateName: 'Alabama' },
  { prefix: '04', stateCode: 'AZ', stateName: 'Arizona' },
  { prefix: '05', stateCode: 'AR', stateName: 'Arkansas' },
  { prefix: '06', stateCode: 'CA', stateName: 'California' },
  { prefix: '08', stateCode: 'CO', stateName: 'Colorado' },
  { prefix: '09', stateCode: 'CT', stateName: 'Connecticut' },
  { prefix: '10', stateCode: 'DE', stateName: 'Delaware' },
  { prefix: '12', stateCode: 'FL', stateName: 'Florida' },
  { prefix: '13', stateCode: 'GA', stateName: 'Georgia' },
  { prefix: '15', stateCode: 'HI', stateName: 'Hawaii' },
  { prefix: '16', stateCode: 'ID', stateName: 'Idaho' },
  { prefix: '17', stateCode: 'IL', stateName: 'Illinois' },
  { prefix: '18', stateCode: 'IN', stateName: 'Indiana' },
  { prefix: '19', stateCode: 'IA', stateName: 'Iowa' },
  { prefix: '20', stateCode: 'KS', stateName: 'Kansas' },
  { prefix: '21', stateCode: 'KY', stateName: 'Kentucky' },
  { prefix: '22', stateCode: 'LA', stateName: 'Louisiana' },
  { prefix: '23', stateCode: 'ME', stateName: 'Maine' },
  { prefix: '24', stateCode: 'MD', stateName: 'Maryland' },
  { prefix: '25', stateCode: 'MA', stateName: 'Massachusetts' },
  { prefix: '26', stateCode: 'MI', stateName: 'Michigan' },
  { prefix: '27', stateCode: 'MN', stateName: 'Minnesota' },
  { prefix: '28', stateCode: 'MS', stateName: 'Mississippi' },
  { prefix: '29', stateCode: 'MO', stateName: 'Missouri' },
  { prefix: '30', stateCode: 'MT', stateName: 'Montana' },
  { prefix: '31', stateCode: 'NE', stateName: 'Nebraska' },
  { prefix: '32', stateCode: 'NV', stateName: 'Nevada' },
  { prefix: '33', stateCode: 'NH', stateName: 'New Hampshire' },
  { prefix: '34', stateCode: 'NJ', stateName: 'New Jersey' },
  { prefix: '35', stateCode: 'NM', stateName: 'New Mexico' },
  { prefix: '36', stateCode: 'NY', stateName: 'New York' },
  { prefix: '37', stateCode: 'NC', stateName: 'North Carolina' },
  { prefix: '38', stateCode: 'ND', stateName: 'North Dakota' },
  { prefix: '39', stateCode: 'OH', stateName: 'Ohio' },
  { prefix: '40', stateCode: 'OK', stateName: 'Oklahoma' },
  { prefix: '41', stateCode: 'OR', stateName: 'Oregon' },
  { prefix: '42', stateCode: 'PA', stateName: 'Pennsylvania' },
  { prefix: '44', stateCode: 'RI', stateName: 'Rhode Island' },
  { prefix: '45', stateCode: 'SC', stateName: 'South Carolina' },
  { prefix: '46', stateCode: 'SD', stateName: 'South Dakota' },
  { prefix: '47', stateCode: 'TN', stateName: 'Tennessee' },
  { prefix: '48', stateCode: 'TX', stateName: 'Texas' },
  { prefix: '49', stateCode: 'UT', stateName: 'Utah' },
  { prefix: '50', stateCode: 'VT', stateName: 'Vermont' },
  { prefix: '51', stateCode: 'VA', stateName: 'Virginia' },
  { prefix: '53', stateCode: 'WA', stateName: 'Washington' },
  { prefix: '54', stateCode: 'WV', stateName: 'West Virginia' },
  { prefix: '55', stateCode: 'WI', stateName: 'Wisconsin' },
  { prefix: '56', stateCode: 'WY', stateName: 'Wyoming' },
];

const EXPECTED_COUNT_BY_STATE = {
  AK: 29,
  AL: 67,
  AZ: 15,
  AR: 75,
  CA: 58,
  CO: 64,
  CT: 8,
  DE: 3,
  FL: 67,
  GA: 159,
  HI: 5,
  ID: 44,
  IL: 102,
  IN: 92,
  IA: 99,
  KS: 105,
  KY: 120,
  LA: 64,
  ME: 16,
  MD: 24,
  MA: 14,
  MI: 83,
  MN: 87,
  MS: 82,
  MO: 115,
  MT: 56,
  NE: 93,
  NV: 17,
  NH: 10,
  NJ: 21,
  NM: 33,
  NY: 62,
  NC: 100,
  ND: 53,
  OH: 88,
  OK: 77,
  OR: 36,
  PA: 67,
  RI: 5,
  SC: 46,
  SD: 66,
  TN: 95,
  TX: 254,
  UT: 29,
  VT: 14,
  VA: 132,
  WA: 39,
  WV: 55,
  WI: 72,
  WY: 23,
};

/** Louisiana uses parishes and Alaska uses boroughs/census areas instead of counties. */
const REGION_KIND_BY_STATE = {
  AK: 'borough',
  LA: 'parish',
};

/** County-equivalents whose display name must not get a " County"/" city" suffix. */
const COUNTY_NAME_OVERRIDES = {
  // Nevada: consolidated municipality, officially just "Carson City".
  '32510': 'Carson City',
};

/**
 * Independent cities are county-equivalents with their own FIPS codes. They get a " city"
 * suffix instead of " County" so names like "Richmond city" and "Baltimore city" stay accurate.
 */
const INDEPENDENT_CITY_FIPS = new Set([
  // Virginia (Falls Church is skipped below because its source shape has zero area).
  '51510', '51520', '51530', '51540', '51550', '51570', '51580', '51590', '51595',
  '51600', '51610', '51620', '51630', '51640', '51650', '51660', '51670', '51678',
  '51680', '51683', '51685', '51690', '51700', '51710', '51720', '51730', '51735',
  '51740', '51750', '51760', '51770', '51775', '51790', '51800', '51810', '51820',
  '51830', '51840',
  // Maryland: Baltimore city.
  '24510',
  // Missouri: St. Louis city.
  '29510',
]);

const sourcePath = path.join(rootDir, 'node_modules', 'us-atlas', 'counties-10m.json');
const outputPath = path.join(rootDir, 'public', 'topo', 'us-counties-10m-fips.json');
const registryPath = path.resolve(
  rootDir,
  '..',
  'tesselmapper-backend',
  'src',
  'common',
  'registries',
  'us-counties.registry.ts',
);

const topo = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
const allCounties = feature(topo, topo.objects.counties);
const countiesByState = new Map(STATES.map((state) => [state.stateCode, []]));
const features = [];
const skipped = [];

for (const county of allCounties.features) {
  const fips = String(county.id ?? '');
  const state = STATES.find((entry) => fips.startsWith(entry.prefix));
  if (!state) continue;
  const rawName = county.properties?.name;
  if (typeof rawName !== 'string' || !rawName.trim()) continue;
  // A handful of source shapes collapse to zero area (e.g. Falls Church city in us-atlas),
  // which would leave an unpaintable region in the list; skip them and report the omission.
  if (geoArea(county) <= 0) {
    skipped.push(`${fips} ${rawName}`);
    continue;
  }
  const suffix = INDEPENDENT_CITY_FIPS.has(fips)
    ? ' city'
    : state.stateCode === 'LA'
      ? ' Parish'
      : state.stateCode === 'AK'
        ? ''
        : ' County';
  const name = COUNTY_NAME_OVERRIDES[fips] ?? `${rawName.trim()}${suffix}`;
  features.push({
    ...county,
    id: fips,
    properties: {
      iso3: fips,
      name,
      parentIso3: 'USA',
      stateCode: state.stateCode,
    },
  });
  countiesByState.get(state.stateCode).push({ code: fips, name });
}

if (skipped.length > 0) {
  console.log(`Skipped ${skipped.length} zero-area source shape(s): ${skipped.join(', ')}`);
}

for (const state of STATES) {
  const counties = countiesByState.get(state.stateCode);
  const expected = EXPECTED_COUNT_BY_STATE[state.stateCode];
  if (counties.length !== expected) {
    throw new Error(
      `Expected ${expected} ${state.stateCode} counties, built ${counties.length}. ` +
        'us-atlas changed; review the source data.',
    );
  }
  counties.sort((a, b) => a.name.localeCompare(b.name));
}

// Re-topologize just the kept counties so the asset carries no unused arcs.
const output = topology({ counties: { type: 'FeatureCollection', features } }, 1e5);
const countyGeometries = output.objects.counties.geometries;

fs.writeFileSync(outputPath, JSON.stringify(output));
const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
console.log(
  `Wrote ${countyGeometries.length} counties to ${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);

const stateBlocks = STATES.map((state) => {
  const entries = countiesByState
    .get(state.stateCode)
    .map(
      (county) =>
        `      { code: '${county.code}', name: '${county.name.replace(/'/g, "\\'")}' },`,
    )
    .join('\n');
  return `  {
    stateCode: '${state.stateCode}',
    stateName: '${state.stateName}',
    fipsPrefix: '${state.prefix}',
    regionKind: '${REGION_KIND_BY_STATE[state.stateCode] ?? 'county'}',
    counties: [
${entries}
    ],
  },`;
}).join('\n');

const registry = `/**
 * US county registries for the supported county maps.
 * Generated by tesselmapper-frontend/scripts/build-us-counties-topo.mjs — do not edit by hand.
 * Region ids are 5-digit FIPS county codes.
 */
export type CountyStateCode =
${STATES.map((state) => `  | '${state.stateCode}'`).join('\n')};

export type CountyRegionKind =
  | 'county'
  | 'parish'
  | 'borough'
  | 'municipio'
  | 'municipality'
  | 'island';

/** Singular, plural, and adjective nouns used in prompts and region copy. */
export const COUNTY_REGION_NOUNS: Readonly<
  Record<CountyRegionKind, { singular: string; plural: string; level: string }>
> = {
  county: { singular: 'county', plural: 'counties', level: 'county' },
  parish: { singular: 'parish', plural: 'parishes', level: 'parish' },
  borough: {
    singular: 'borough or census area',
    plural: 'boroughs and census areas',
    level: 'borough/census area',
  },
  municipio: { singular: 'municipio', plural: 'municipios', level: 'municipio' },
  municipality: {
    singular: 'municipality',
    plural: 'municipalities',
    level: 'municipality',
  },
  island: { singular: 'island', plural: 'islands', level: 'island' },
};

export interface UsCounty {
  /** Five-digit FIPS county code used as the region id. */
  code: string;
  name: string;
}

export interface UsCountyMap {
  stateCode: CountyStateCode;
  stateName: string;
  /** Two-digit state FIPS prefix shared by every county code in this map. */
  fipsPrefix: string;
  /** Counties, Louisiana parishes, or Alaska boroughs/census areas. */
  regionKind: CountyRegionKind;
  counties: readonly UsCounty[];
}

export const US_COUNTY_MAPS: readonly UsCountyMap[] = [
${stateBlocks}
];

export const COUNTY_MAP_BY_STATE: ReadonlyMap<CountyStateCode, UsCountyMap> = new Map(
  US_COUNTY_MAPS.map((map) => [map.stateCode, map]),
);

/** Looks up the county map for a base map id such as \`us_counties_sc\`. */
export function countyMapForBaseMap(baseMap: string): UsCountyMap | null {
  const match = /^us_counties_(${STATES.map((state) => state.stateCode.toLowerCase()).join('|')})$/.exec(baseMap);
  if (!match) return null;
  return COUNTY_MAP_BY_STATE.get(match[1].toUpperCase() as CountyStateCode) ?? null;
}

export const COUNTY_COUNT_BY_STATE: Readonly<Record<CountyStateCode, number>> = {
${STATES.map((state) => `  ${state.stateCode}: ${EXPECTED_COUNT_BY_STATE[state.stateCode]},`).join('\n')}
};
`;

fs.writeFileSync(registryPath, registry);
console.log(`Wrote county registry to ${path.relative(rootDir, registryPath)}`);
