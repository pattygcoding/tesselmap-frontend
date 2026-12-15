import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'south-africa-provinces-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * South Africa's 9 provinces, sorted alphabetically by display name. Region ids are the
 * current ISO 3166-2 codes (`ZA-EC` … `ZA-WC`). Natural Earth still uses two retired
 * codes — ZA-NL for KwaZulu-Natal and ZA-GT for Gauteng — so the build maps them to the
 * current ZA-KZN and ZA-GP. Keep this list in sync with
 * tesselmapper-backend/src/common/registries/south-africa.registry.ts.
 */
const PROVINCES = {
  'ZA-EC': 'Eastern Cape',
  'ZA-FS': 'Free State',
  'ZA-GP': 'Gauteng',
  'ZA-KZN': 'KwaZulu-Natal',
  'ZA-LP': 'Limpopo',
  'ZA-MP': 'Mpumalanga',
  'ZA-NW': 'North West',
  'ZA-NC': 'Northern Cape',
  'ZA-WC': 'Western Cape',
};

/** Natural Earth's retired ISO codes for KwaZulu-Natal and Gauteng. */
const SOURCE_CODE = {
  'ZA-KZN': 'ZA-NL',
  'ZA-GP': 'ZA-GT',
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
 * polygon: clockwise exterior, counterclockwise holes (Lesotho and Eswatini holes stay),
 * regardless of source winding.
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
const source = naturalEarth.features.filter((feature) => feature.properties?.adm0_a3 === 'ZAF');

const features = [];
for (const [code, name] of Object.entries(PROVINCES)) {
  const sourceCode = SOURCE_CODE[code] ?? code;
  const feature = source.find((entry) => entry.properties?.iso_3166_2 === sourceCode);
  if (!feature) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'ZAF' },
    geometry: rewindGeometry(feature.geometry),
  });
}

if (features.length !== 9) {
  throw new Error(`Expected 9 provinces, built ${features.length}.`);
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
  `Wrote ${features.length} South African provinces to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
