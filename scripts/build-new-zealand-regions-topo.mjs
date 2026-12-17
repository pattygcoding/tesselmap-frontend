import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'new-zealand-regions-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * New Zealand's 16 regions on the North and South Islands — 11 regional councils plus the
 * 5 unitary authorities (Auckland, Gisborne, Marlborough, Nelson, Tasman) — sorted
 * alphabetically by display name. Region ids are the ISO 3166-2 letter codes (`NZ-AUK`
 * Auckland … `NZ-WTC` West Coast), all current in Natural Earth's admin-1 layer, so no
 * code fix or dissolve step is needed. Display names follow Natural Earth's English names
 * (`name_en`), which carry correct macrons (Manawatū-Whanganui).
 *
 * Natural Earth also ships, all under `adm0_a3 NZL`, the Chatham Islands Territory
 * (`NZ-CIT`, a special island authority lying near the antimeridian at ~176°W) and six
 * uninhabited outlying island groups without ISO codes (Kermadec, Three Kings,
 * Antipodes, Campbell, Auckland Islands, Snares) plus Tokelau (`TK-X01~`, a dependent
 * territory far to the north). All of those lie outside the North/South Island map frame
 * and are left out. Keep this list in sync with
 * tesselmapper-backend/src/common/registries/new-zealand.registry.ts.
 */
const REGIONS = {
  'NZ-AUK': 'Auckland',
  'NZ-BOP': 'Bay of Plenty',
  'NZ-CAN': 'Canterbury',
  'NZ-GIS': 'Gisborne',
  'NZ-HKB': "Hawke's Bay",
  'NZ-MWT': 'Manawatū-Whanganui',
  'NZ-MBH': 'Marlborough',
  'NZ-NSN': 'Nelson',
  'NZ-NTL': 'Northland',
  'NZ-OTA': 'Otago',
  'NZ-STL': 'Southland',
  'NZ-TKI': 'Taranaki',
  'NZ-TAS': 'Tasman',
  'NZ-WKO': 'Waikato',
  'NZ-WGN': 'Wellington',
  'NZ-WTC': 'West Coast',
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'NZL');

for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!REGIONS[code]) {
    // Outlying island groups and Tokelau (placeholders without codes) and the Chatham
    // Islands Territory (NZ-CIT) are outside the North/South Island map frame.
    if (
      String(code).startsWith('NZ-X') ||
      code === 'NZ-CIT' ||
      String(code).startsWith('TK-')
    ) {
      continue;
    }
    throw new Error(`Unmapped New Zealand region "${code}" (${entry.properties?.name}).`);
  }
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'NZL' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 16) {
  throw new Error(`Expected 16 New Zealand regions, built ${features.length}.`);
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
  `Wrote ${features.length} New Zealand regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);

