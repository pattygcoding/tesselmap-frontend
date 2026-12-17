import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'poland-voivodeships-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Poland's 16 voivodeships, sorted alphabetically by display name. Region ids are the
 * CURRENT ISO 3166-2:PL numeric codes (`PL-02` Lower Silesian … `PL-32` West Pomeranian).
 * ISO switched from letter codes to numeric ones on 2018-11-26 (PL-DS → PL-02, PL-KP →
 * PL-04, PL-LB → PL-08, PL-LD → PL-10, PL-LU → PL-06, PL-MA → PL-12, PL-MZ → PL-14,
 * PL-OP → PL-16, PL-PD → PL-20, PL-PK → PL-18, PL-PM → PL-22, PL-SK → PL-26, PL-SL →
 * PL-24, PL-WN → PL-28, PL-WP → PL-30, PL-ZP → PL-32), but Natural Earth's admin-1 layer
 * still ships the pre-2018 letter codes, so `source` names the NE code each voivodeship
 * is taken from. Display names follow Natural Earth's English names (`name_en`) with the
 * "Voivodeship" noun suffix dropped (Lower Silesian, Lesser Poland, Masovian, …).
 * Keep this list in sync with
 * tesselmapper-backend/src/common/registries/poland.registry.ts.
 */
const VOIVODESHIPS = {
  'PL-30': { name: 'Greater Poland', source: 'PL-WP' },
  'PL-04': { name: 'Kuyavian-Pomeranian', source: 'PL-KP' },
  'PL-12': { name: 'Lesser Poland', source: 'PL-MA' },
  'PL-02': { name: 'Lower Silesian', source: 'PL-DS' },
  'PL-06': { name: 'Lublin', source: 'PL-LU' },
  'PL-08': { name: 'Lubusz', source: 'PL-LB' },
  'PL-10': { name: 'Łódź', source: 'PL-LD' },
  'PL-14': { name: 'Masovian', source: 'PL-MZ' },
  'PL-16': { name: 'Opole', source: 'PL-OP' },
  'PL-18': { name: 'Podkarpackie', source: 'PL-PK' },
  'PL-20': { name: 'Podlaskie', source: 'PL-PD' },
  'PL-22': { name: 'Pomeranian', source: 'PL-PM' },
  'PL-24': { name: 'Silesian', source: 'PL-SL' },
  'PL-26': { name: 'Świętokrzyskie', source: 'PL-SK' },
  'PL-28': { name: 'Warmian-Masurian', source: 'PL-WN' },
  'PL-32': { name: 'West Pomeranian', source: 'PL-ZP' },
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'POL');

const sourceCodes = new Set(Object.values(VOIVODESHIPS).map((entry) => entry.source));
for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!sourceCodes.has(code)) {
    throw new Error(`Unmapped Polish voivodeship "${code}" (${entry.properties?.name}).`);
  }
}

const features = [];
for (const [code, { name, source: sourceCode }] of Object.entries(VOIVODESHIPS)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === sourceCode);
  if (!entry) throw new Error(`Missing geometry for ${sourceCode} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'POL' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 16) {
  throw new Error(`Expected 16 Polish voivodeships, built ${features.length}.`);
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
  `Wrote ${features.length} Polish voivodeships to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);

