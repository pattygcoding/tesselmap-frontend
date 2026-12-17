import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'netherlands-provinces-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * The Netherlands' 12 European provinces, sorted alphabetically by display name. Region
 * ids are the ISO 3166-2 letter codes (`NL-DR` Drenthe … `NL-ZH` South Holland), all
 * current in Natural Earth's admin-1 layer, so no code fix or dissolve step is needed.
 * Display names follow Natural Earth's English names (`name_en`): North Brabant, North
 * Holland, and South Holland use the English exonyms for Noord-Brabant, Noord-Holland,
 * and Zuid-Holland.
 *
 * Natural Earth also ships the three Caribbean special municipalities with `adm0_a3 NLD`
 * and ISO codes (NL-BQ1 Bonaire, NL-BQ2 Saba, NL-BQ3 Sint Eustatius) and Sint Maarten
 * (adm0_a3 SXM). Those lie in the Caribbean, far outside the European map frame, so they
 * are left out of this map. Keep this list in sync with
 * tesselmapper-backend/src/common/registries/netherlands.registry.ts.
 */
const PROVINCES = {
  'NL-DR': 'Drenthe',
  'NL-FL': 'Flevoland',
  'NL-FR': 'Friesland',
  'NL-GE': 'Gelderland',
  'NL-GR': 'Groningen',
  'NL-LI': 'Limburg',
  'NL-NB': 'North Brabant',
  'NL-NH': 'North Holland',
  'NL-OV': 'Overijssel',
  'NL-ZH': 'South Holland',
  'NL-UT': 'Utrecht',
  'NL-ZE': 'Zeeland',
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'NLD');

for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!PROVINCES[code]) {
    if (String(code).startsWith('NL-BQ')) continue; // Caribbean special municipalities
    throw new Error(`Unmapped Dutch province "${code}" (${entry.properties?.name}).`);
  }
}

const features = [];
for (const [code, name] of Object.entries(PROVINCES)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'NLD' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 12) {
  throw new Error(`Expected 12 Dutch provinces, built ${features.length}.`);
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
  `Wrote ${features.length} Dutch provinces to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);

