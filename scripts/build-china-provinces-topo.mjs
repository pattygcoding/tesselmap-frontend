import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'china-provinces-50m-iso3166.json');

const NE_ADMIN1_50M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces.geojson';

/**
 * Mainland China's 31 provincial-level divisions: 22 provinces, 5 autonomous regions,
 * and 4 municipalities. Codes are ISO 3166-2 and must stay in sync with
 * tesselmapper-backend/src/common/registries/china.registry.ts. Natural Earth names
 * "Inner Mongol" and "Xizang"; the display names below use the conventional English
 * forms. Taiwan, Hong Kong, and Macau are separate Natural Earth entities and stay
 * off this mainland map. Sorted by display name.
 */
const UNITS = {
  'CN-AH': 'Anhui',
  'CN-BJ': 'Beijing',
  'CN-CQ': 'Chongqing',
  'CN-FJ': 'Fujian',
  'CN-GS': 'Gansu',
  'CN-GD': 'Guangdong',
  'CN-GX': 'Guangxi',
  'CN-GZ': 'Guizhou',
  'CN-HI': 'Hainan',
  'CN-HE': 'Hebei',
  'CN-HL': 'Heilongjiang',
  'CN-HA': 'Henan',
  'CN-HB': 'Hubei',
  'CN-HN': 'Hunan',
  'CN-NM': 'Inner Mongolia',
  'CN-JS': 'Jiangsu',
  'CN-JX': 'Jiangxi',
  'CN-JL': 'Jilin',
  'CN-LN': 'Liaoning',
  'CN-NX': 'Ningxia',
  'CN-QH': 'Qinghai',
  'CN-SN': 'Shaanxi',
  'CN-SD': 'Shandong',
  'CN-SH': 'Shanghai',
  'CN-SX': 'Shanxi',
  'CN-SC': 'Sichuan',
  'CN-TJ': 'Tianjin',
  'CN-XZ': 'Tibet',
  'CN-XJ': 'Xinjiang',
  'CN-YN': 'Yunnan',
  'CN-ZJ': 'Zhejiang',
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
  NE_ADMIN1_50M,
  'ne_50m_admin_1_states_provinces.geojson',
);
const source = naturalEarth.features.filter((feature) => feature.properties?.adm0_a3 === 'CHN');

const features = [];
for (const [code, name] of Object.entries(UNITS)) {
  const feature = source.find((entry) => entry.properties?.iso_3166_2 === code);
  if (!feature) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'CHN' },
    geometry: rewindGeometry(feature.geometry),
  });
}

const expected = Object.keys(UNITS).length;
if (features.length !== expected) {
  throw new Error(`Expected ${expected} provincial divisions, built ${features.length}.`);
}

const topo = topology({ provinces: { type: 'FeatureCollection', features } }, 10000);
const output = {
  type: 'Topology',
  transform: topo.transform,
  arcs: topo.arcs,
  objects: {
    provinces: topo.objects.provinces,
  },
};

fs.writeFileSync(outputPath, JSON.stringify(output));
const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
console.log(
  `Wrote ${features.length} Chinese provincial divisions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
