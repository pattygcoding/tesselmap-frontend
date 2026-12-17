import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';
import { feature, mergeArcs } from 'topojson-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'norway-counties-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Norway's 15 counties (fylker) as re-established on 1 January 2024, sorted in Norwegian
 * alphabetical order (a–z, then Ø). Region ids are the official Norwegian county numbers
 * in ISO 3166-2 form: NO-03 Oslo, NO-11 Rogaland, NO-15 Møre og Romsdal, NO-18 Nordland,
 * NO-31 Østfold, NO-32 Akershus, NO-33 Buskerud, NO-34 Innlandet, NO-39 Vestfold,
 * NO-40 Telemark, NO-42 Agder, NO-46 Vestland, NO-50 Trøndelag, NO-55 Troms, NO-56
 * Finnmark. ISO 3166-2:NO has not yet been updated for the 2024 split — it still lists
 * the 2020–2023 codes NO-30 Viken, NO-38 Vestfold og Telemark, and NO-54 Troms og
 * Finnmark — so these ids follow the county numbers Norway assigns (the same numeric
 * scheme ISO used before 2020: NO-03 Oslo and NO-11/15/18/34/42/46/50 carried over).
 *
 * Natural Earth's admin-1 layer still ships the 19 pre-2018 counties, so each 2024 county
 * is dissolved from its old components with topojson.mergeArcs:
 *   Viken (NO-01 Østfold + NO-02 Akershus + NO-06 Buskerud) -> NO-31, NO-32, NO-33
 *   Innlandet (NO-04 Hedmark + NO-05 Oppland) -> NO-34
 *   Vestfold og Telemark (NO-07 Vestfold + NO-08 Telemark) -> NO-39, NO-40
 *   Agder (NO-09 Aust-Agder + NO-10 Vest-Agder) -> NO-42
 *   Vestland (NO-12 Hordaland + NO-14 Sogn og Fjordane) -> NO-46
 *   Trøndelag (NO-16 Sør-Trøndelag + NO-17 Nord-Trøndelag) -> NO-50
 *   Troms og Finnmark (NO-19 Troms + NO-20 Finnmark) -> NO-55, NO-56
 * The source predates the 2020 municipal county transfers, so Jevnaker and Lunner (moved
 * from Oppland to Akershus) appear in Innlandet, Svelvik (moved from Vestfold to
 * Buskerud) appears in Vestfold, and Tjeldsund (moved from Nordland to Troms) appears in
 * Nordland. Svalbard (NO-21) and Bouvet Island (NO-X01~) are not counties and are left
 * out; Natural Earth files Jan Mayen inside Nordland, and the map frame clips it out.
 * Keep this list in sync with tesselmapper-backend/src/common/registries/norway.registry.ts.
 */
const COUNTIES = {
  'NO-42': { name: 'Agder', sources: ['NO-09', 'NO-10'] },
  'NO-32': { name: 'Akershus', sources: ['NO-02'] },
  'NO-33': { name: 'Buskerud', sources: ['NO-06'] },
  'NO-56': { name: 'Finnmark', sources: ['NO-20'] },
  'NO-34': { name: 'Innlandet', sources: ['NO-04', 'NO-05'] },
  'NO-15': { name: 'Møre og Romsdal', sources: ['NO-15'] },
  'NO-18': { name: 'Nordland', sources: ['NO-18'] },
  'NO-03': { name: 'Oslo', sources: ['NO-03'] },
  'NO-11': { name: 'Rogaland', sources: ['NO-11'] },
  'NO-40': { name: 'Telemark', sources: ['NO-08'] },
  'NO-55': { name: 'Troms', sources: ['NO-19'] },
  'NO-50': { name: 'Trøndelag', sources: ['NO-16', 'NO-17'] },
  'NO-39': { name: 'Vestfold', sources: ['NO-07'] },
  'NO-46': { name: 'Vestland', sources: ['NO-12', 'NO-14'] },
  'NO-31': { name: 'Østfold', sources: ['NO-01'] },
};

async function download(url, fileName) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const target = path.join(cacheDir, fileName);
  if (!fs.existsSync(target)) {
    console.log(`Downloading ${url}…`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
    fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()));
  }
  return JSON.parse(fs.readFileSync(target, 'utf8'));
}

/** Planar shoelace area; sign tells the ring direction in lon/lat. */
function ringArea(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return sum / 2;
}

/**
 * D3-geo treats clockwise exterior rings as the polygon interior. Normalize every
 * polygon: clockwise exterior, counterclockwise holes, regardless of source winding.
 */
function rewindGeometry(geometry) {
  const orient = (ring, clockwise) => {
    const isClockwise = ringArea(ring) < 0;
    return isClockwise === clockwise ? ring : [...ring].reverse();
  };
  if (geometry.type === 'Polygon') {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((ring, index) => orient(ring, index === 0)),
    };
  }
  if (geometry.type === 'MultiPolygon') {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((polygon) =>
        polygon.map((ring, index) => orient(ring, index === 0)),
      ),
    };
  }
  return geometry;
}

const naturalEarth = await download(
  NE_ADMIN1_10M,
  'ne_10m_admin_1_states_provinces.geojson',
);
const allNorway = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'NOR');
const NON_COUNTIES = new Set(['NO-21', 'NO-X01~']); // Svalbard, Bouvet Island
const oldCounties = allNorway.filter(
  (entry) => !NON_COUNTIES.has(entry.properties?.iso_3166_2),
);

const claimedSources = new Set(Object.values(COUNTIES).flatMap((county) => county.sources));
for (const entry of oldCounties) {
  const code = entry.properties?.iso_3166_2;
  if (!claimedSources.has(code)) {
    throw new Error(`Unmapped Norwegian county "${code}" (${entry.properties?.name}).`);
  }
}
if (oldCounties.length !== claimedSources.size) {
  throw new Error(
    `Expected ${claimedSources.size} source counties, found ${oldCounties.length}.`,
  );
}

// Quantize the old county layer once so mergeArcs can dissolve along shared arcs, then
// convert each merged county back to lon/lat for the final topology.
const sourceTopo = topology(
  { counties: { type: 'FeatureCollection', features: oldCounties } },
  100000,
);
const sourceGeometries = sourceTopo.objects.counties.geometries;

const features = [];
for (const [code, { name, sources }] of Object.entries(COUNTIES)) {
  const geometries = sourceGeometries.filter((geometry) =>
    sources.includes(geometry.properties.iso_3166_2),
  );
  if (geometries.length !== sources.length) {
    throw new Error(`County mismatch while merging ${name} (${code}).`);
  }
  const merged = mergeArcs(sourceTopo, geometries);
  const { geometry } = feature(sourceTopo, merged);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'NOR' },
    geometry: rewindGeometry(geometry),
  });
}

if (features.length !== 15) {
  throw new Error(`Expected 15 Norwegian counties, built ${features.length}.`);
}

const topo = topology({ regions: { type: 'FeatureCollection', features } }, 10000);
const output = {
  type: 'Topology',
  transform: topo.transform,
  arcs: topo.arcs,
  objects: {
    regions: topo.objects.regions,
  },
};

fs.writeFileSync(outputPath, JSON.stringify(output));
const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
console.log(
  `Wrote ${features.length} Norwegian counties to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);

