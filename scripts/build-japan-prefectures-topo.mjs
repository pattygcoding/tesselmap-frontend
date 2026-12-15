import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'japan-prefectures-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Japan's 47 prefectures, sorted alphabetically by display name. Region ids are the
 * ISO 3166-2 numeric codes (`JP-01` Hokkaido … `JP-47` Okinawa); names drop macrons.
 * The map frame ends at 146.5°E, so the uninhabited Minamitorishima islet (154°E,
 * administratively part of Tokyo) is clipped out like on most Japan maps.
 * Keep this list in sync with tesselmapper-backend/src/common/registries/japan.registry.ts.
 */
const PREFECTURES = {
  'JP-23': 'Aichi',
  'JP-05': 'Akita',
  'JP-02': 'Aomori',
  'JP-12': 'Chiba',
  'JP-38': 'Ehime',
  'JP-18': 'Fukui',
  'JP-40': 'Fukuoka',
  'JP-07': 'Fukushima',
  'JP-21': 'Gifu',
  'JP-10': 'Gunma',
  'JP-34': 'Hiroshima',
  'JP-01': 'Hokkaido',
  'JP-28': 'Hyogo',
  'JP-08': 'Ibaraki',
  'JP-17': 'Ishikawa',
  'JP-03': 'Iwate',
  'JP-37': 'Kagawa',
  'JP-46': 'Kagoshima',
  'JP-14': 'Kanagawa',
  'JP-39': 'Kochi',
  'JP-43': 'Kumamoto',
  'JP-26': 'Kyoto',
  'JP-24': 'Mie',
  'JP-04': 'Miyagi',
  'JP-45': 'Miyazaki',
  'JP-20': 'Nagano',
  'JP-42': 'Nagasaki',
  'JP-29': 'Nara',
  'JP-15': 'Niigata',
  'JP-44': 'Oita',
  'JP-33': 'Okayama',
  'JP-47': 'Okinawa',
  'JP-27': 'Osaka',
  'JP-41': 'Saga',
  'JP-11': 'Saitama',
  'JP-25': 'Shiga',
  'JP-32': 'Shimane',
  'JP-22': 'Shizuoka',
  'JP-09': 'Tochigi',
  'JP-36': 'Tokushima',
  'JP-13': 'Tokyo',
  'JP-31': 'Tottori',
  'JP-16': 'Toyama',
  'JP-30': 'Wakayama',
  'JP-06': 'Yamagata',
  'JP-35': 'Yamaguchi',
  'JP-19': 'Yamanashi',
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
const source = naturalEarth.features.filter((feature) => feature.properties?.adm0_a3 === 'JPN');

const features = [];
for (const [code, name] of Object.entries(PREFECTURES)) {
  const feature = source.find((entry) => entry.properties?.iso_3166_2 === code);
  if (!feature) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'JPN' },
    geometry: rewindGeometry(feature.geometry),
  });
}

if (features.length !== 47) {
  throw new Error(`Expected 47 prefectures, built ${features.length}.`);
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
  `Wrote ${features.length} Japanese prefectures to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
