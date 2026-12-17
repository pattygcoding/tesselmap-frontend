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
  'egypt-governorates-10m-iso3166.json',
);

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Egypt's 27 governorates shipped by Natural Earth, sorted alphabetically by display name.
 * Region ids are ISO 3166-2 codes (`EG-ALX` Alexandria … `EG-SUZ` Suez). Natural Earth's
 * admin-1 layer already ships one feature per governorate, so no dissolve step is needed.
 *
 * Natural Earth models Luxor Governorate (`EG-LX`) as a single small polygon around Luxor
 * city carved out of Qena, rather than the full governorate area; the map shows it as
 * shipped and the copy says so. Displays English names (`name_en`), except "Al Sharqia",
 * which is shown as "Sharqia". Keep this list in sync with
 * tesselmapper-backend/src/common/registries/egypt.registry.ts.
 */
const REGIONS = {
  'EG-ALX': 'Alexandria',
  'EG-ASN': 'Aswan',
  'EG-AST': 'Asyut',
  'EG-BH': 'Beheira',
  'EG-BNS': 'Beni Suef',
  'EG-C': 'Cairo',
  'EG-DK': 'Dakahlia',
  'EG-DT': 'Damietta',
  'EG-FYM': 'Faiyum',
  'EG-GH': 'Gharbia',
  'EG-GZ': 'Giza',
  'EG-IS': 'Ismailia',
  'EG-KFS': 'Kafr el-Sheikh',
  'EG-LX': 'Luxor',
  'EG-MT': 'Matrouh',
  'EG-MN': 'Minya',
  'EG-MNF': 'Monufia',
  'EG-WAD': 'New Valley',
  'EG-SIN': 'North Sinai',
  'EG-PTS': 'Port Said',
  'EG-KB': 'Qalyubia',
  'EG-KN': 'Qena',
  'EG-BA': 'Red Sea',
  'EG-SHR': 'Sharqia',
  'EG-SHG': 'Sohag',
  'EG-JS': 'South Sinai',
  'EG-SUZ': 'Suez',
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'EGY');

for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!REGIONS[code]) {
    throw new Error(`Unmapped Egyptian governorate "${code}" (${entry.properties?.name}).`);
  }
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'EGY' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 27) {
  throw new Error(`Expected 27 Egyptian governorates, built ${features.length}.`);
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
  `Wrote ${features.length} Egyptian governorates to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
