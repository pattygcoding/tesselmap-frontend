import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';
import { feature, mergeArcs } from 'topojson-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'pakistan-regions-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Pakistan's 7 first-level regions — the four provinces plus Islamabad Capital Territory,
 * Gilgit-Baltistan, and Azad Kashmir — sorted alphabetically by display name. Region ids
 * are ISO 3166-2 codes (`PK-BA` Balochistan … `PK-SD` Sindh).
 *
 * Natural Earth's admin-1 layer still lists the Federally Administered Tribal Areas
 * (`PK-TA`) separately; they were merged into Khyber Pakhtunkhwa in 2018, so the build
 * dissolves `PK-TA` into `PK-KP` with topojson.mergeArcs. Natural Earth also ships a
 * disputed placeholder polygon `-99-X06~` ("Kashmir", the Siachen area, `adm0_a3 KAS`)
 * which is not part of the map. Natural Earth assigns Gilgit-Baltistan (`PK-GB`) and Azad
 * Kashmir (`PK-JK`) to Pakistan in both its admin-0 world layer and this admin-1 layer, so
 * the map follows that from the same side the India map shows Jammu and Kashmir and Ladakh.
 * Keep this list in sync with
 * tesselmapper-backend/src/common/registries/pakistan.registry.ts.
 */
const REGIONS = {
  'PK-JK': 'Azad Kashmir',
  'PK-BA': 'Balochistan',
  'PK-GB': 'Gilgit-Baltistan',
  'PK-IS': 'Islamabad Capital Territory',
  'PK-KP': 'Khyber Pakhtunkhwa',
  'PK-PB': 'Punjab',
  'PK-SD': 'Sindh',
};

/** Regions whose Natural Earth features are dissolved together before rendering. */
const MERGED_FROM = {
  'PK-KP': ['PK-KP', 'PK-TA'],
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'PAK');

const knownCodes = new Set([
  ...Object.keys(REGIONS),
  ...Object.values(MERGED_FROM).flat(),
]);
for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!knownCodes.has(code)) {
    throw new Error(`Unmapped Pakistani region "${code}" (${entry.properties?.name}).`);
  }
}

// Quantize the source layer once so mergeArcs can dissolve FATA along the shared KP border,
// then convert each region back to lon/lat for the final topology.
const sourceTopo = topology({ regions: { type: 'FeatureCollection', features: source } }, 100000);
const sourceGeometries = sourceTopo.objects.regions.geometries;

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const memberCodes = MERGED_FROM[code] ?? [code];
  const geometries = memberCodes.map((memberCode) => {
    const geometry = sourceGeometries.find(
      (candidate) => candidate.properties.iso_3166_2 === memberCode,
    );
    if (!geometry) throw new Error(`Missing geometry for ${memberCode} (${name}).`);
    return geometry;
  });
  const merged = mergeArcs(sourceTopo, geometries);
  const { geometry } = feature(sourceTopo, merged);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'PAK' },
    geometry: rewindGeometry(geometry),
  });
}

if (features.length !== 7) {
  throw new Error(`Expected 7 Pakistani regions, built ${features.length}.`);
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
  `Wrote ${features.length} Pakistani regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
