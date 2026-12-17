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
