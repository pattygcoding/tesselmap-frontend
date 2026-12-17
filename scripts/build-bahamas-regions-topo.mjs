import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'bahamas-regions-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * The Bahamas' 30 districts shipped by Natural Earth, sorted alphabetically by display name.
 * Region ids are ISO 3166-2 codes (`BS-AK` Acklins … `BS-WG` West Grand Bahama). Natural
 * Earth's admin-1 layer already ships one feature per district, so no dissolve step is needed.
 *
 * Natural Earth labels New Providence with the placeholder code `BS-X01~`; this build maps it
 * to the official `BS-NP`. Two of the Bahamas' districts, Grand Cay (`BS-GC`) and Hope Town
 * (`BS-HT`), are too small to appear in the 10m admin-1 layer, so the map has 30 districts.
 * Keep this list in sync with tesselmapper-backend/src/common/registries/bahamas.registry.ts.
 */
const REGIONS = {
  'BS-AK': 'Acklins',
  'BS-BY': 'Berry Islands',
  'BS-BI': 'Bimini',
  'BS-BP': 'Black Point',
  'BS-CI': 'Cat Island',
  'BS-CO': 'Central Abaco',
  'BS-CS': 'Central Andros',
  'BS-CE': 'Central Eleuthera',
  'BS-FP': 'City of Freeport',
  'BS-CK': 'Crooked Island and Long Cay',
  'BS-EG': 'East Grand Bahama',
  'BS-EX': 'Exuma',
  'BS-HI': 'Harbour Island',
  'BS-IN': 'Inagua',
  'BS-LI': 'Long Island',
  'BS-MC': 'Mangrove Cay',
  'BS-MG': 'Mayaguana',
  'BS-MI': "Moore's Island",
  'BS-NP': 'New Providence',
  'BS-NO': 'North Abaco',
  'BS-NS': 'North Andros',
  'BS-NE': 'North Eleuthera',
  'BS-RI': 'Ragged Island',
  'BS-RC': 'Rum Cay',
  'BS-SS': 'San Salvador',
  'BS-SO': 'South Abaco',
  'BS-SA': 'South Andros',
  'BS-SE': 'South Eleuthera',
  'BS-SW': 'Spanish Wells',
  'BS-WG': 'West Grand Bahama',
};

/** Natural Earth placeholder ISO codes that differ from the current ISO 3166-2 codes. */
const NE_CODE_OVERRIDES = {
  'BS-X01~': 'BS-NP',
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'BHS');

const byCode = new Map();
for (const entry of source) {
  const rawCode = entry.properties?.iso_3166_2;
  const code = NE_CODE_OVERRIDES[rawCode] ?? rawCode;
  if (!code || !REGIONS[code]) {
    throw new Error(`Unmapped Bahamian district "${rawCode}" (${entry.properties?.name}).`);
  }
  if (byCode.has(code)) {
    throw new Error(`Duplicate Bahamian district code ${code}.`);
  }
  byCode.set(code, entry);
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const entry = byCode.get(code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'BHS' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 30) {
  throw new Error(`Expected 30 Bahamian districts, built ${features.length}.`);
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
  `Wrote ${features.length} Bahamian districts to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
