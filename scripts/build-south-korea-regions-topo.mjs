import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(
  rootDir,
  'public',
  'topo',
  'south-korea-regions-10m-iso3166.json',
);

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * South Korea's 17 first-level divisions — the special city of Seoul, six metropolitan
 * cities (Busan, Daegu, Incheon, Gwangju, Daejeon, Ulsan), the special self-governing city
 * of Sejong, and the provinces (Gyeonggi, Gangwon, North and South Chungcheong, North and
 * South Gyeongsang, North and South Jeolla, and Jeju) — sorted alphabetically by display
 * name. Region ids are ISO 3166-2 codes (`KR-11` Seoul … `KR-50` Sejong). Natural Earth's
 * admin-1 layer already ships one feature per division with current ISO codes, so no code
 * fix or dissolve step is needed; display names follow Natural Earth's English names.
 * Keep this list in sync with
 * tesselmapper-backend/src/common/registries/south-korea.registry.ts.
 */
const REGIONS = {
  'KR-26': 'Busan',
  'KR-27': 'Daegu',
  'KR-30': 'Daejeon',
  'KR-42': 'Gangwon',
  'KR-29': 'Gwangju',
  'KR-41': 'Gyeonggi',
  'KR-28': 'Incheon',
  'KR-49': 'Jeju',
  'KR-43': 'North Chungcheong',
  'KR-47': 'North Gyeongsang',
  'KR-45': 'North Jeolla',
  'KR-50': 'Sejong',
  'KR-11': 'Seoul',
  'KR-44': 'South Chungcheong',
  'KR-48': 'South Gyeongsang',
  'KR-46': 'South Jeolla',
  'KR-31': 'Ulsan',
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'KOR');

for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!REGIONS[code]) {
    throw new Error(`Unmapped South Korean region "${code}" (${entry.properties?.name}).`);
  }
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'KOR' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 17) {
  throw new Error(`Expected 17 South Korean regions, built ${features.length}.`);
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
  `Wrote ${features.length} South Korean regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
