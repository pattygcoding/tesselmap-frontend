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
  'colombia-departments-10m-iso3166.json',
);

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Colombia's 32 departments plus Bogotá D.C., shipped by Natural Earth, sorted alphabetically
 * by display name. Region ids are ISO 3166-2 codes (`CO-AMA` Amazonas … `CO-VID` Vichada);
 * Bogotá D.C. is `CO-DC`. Natural Earth's admin-1 layer already ships one feature per
 * department, so no dissolve step is needed.
 *
 * Two source quirks are corrected here: Natural Earth codes Bogotá ("Federal District") with
 * the duplicate `CO-CUN`, which this build maps to the official `CO-DC` (Cundinamarca's
 * polygon is already keyholed around Bogotá, so the two tile cleanly), and the unnamed
 * placeholder feature `CO-X01~` ("Colombia minor island", Malpelo) is dropped. The
 * archipelago of San Andrés y Providencia (`CO-SAP`) lies far offshore in the western
 * Caribbean and is kept; the map frame covers it. Display names follow Natural Earth's
 * Spanish names, with English exonyms dropped. Keep this list in sync with
 * tesselmapper-backend/src/common/registries/colombia.registry.ts.
 */
const REGIONS = {
  'CO-AMA': 'Amazonas',
  'CO-ANT': 'Antioquia',
  'CO-ARA': 'Arauca',
  'CO-ATL': 'Atlántico',
  'CO-DC': 'Bogotá D.C.',
  'CO-BOL': 'Bolívar',
  'CO-BOY': 'Boyacá',
  'CO-CAL': 'Caldas',
  'CO-CAQ': 'Caquetá',
  'CO-CAS': 'Casanare',
  'CO-CAU': 'Cauca',
  'CO-CES': 'Cesar',
  'CO-CHO': 'Chocó',
  'CO-COR': 'Córdoba',
  'CO-CUN': 'Cundinamarca',
  'CO-GUA': 'Guainía',
  'CO-GUV': 'Guaviare',
  'CO-HUI': 'Huila',
  'CO-LAG': 'La Guajira',
  'CO-MAG': 'Magdalena',
  'CO-MET': 'Meta',
  'CO-NAR': 'Nariño',
  'CO-NSA': 'Norte de Santander',
  'CO-PUT': 'Putumayo',
  'CO-QUI': 'Quindío',
  'CO-RIS': 'Risaralda',
  'CO-SAP': 'San Andrés y Providencia',
  'CO-SAN': 'Santander',
  'CO-SUC': 'Sucre',
  'CO-TOL': 'Tolima',
  'CO-VAC': 'Valle del Cauca',
  'CO-VAU': 'Vaupés',
  'CO-VID': 'Vichada',
};

/** Natural Earth features whose code differs from the official ISO 3166-2 code. */
const NE_CODE_OVERRIDES = {
  Bogota: 'CO-DC',
};

/** Natural Earth placeholder features that are not part of the map. */
const NE_SKIP_CODES = new Set(['CO-X01~']);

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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'COL');

const byCode = new Map();
for (const entry of source) {
  const rawCode = entry.properties?.iso_3166_2;
  if (NE_SKIP_CODES.has(rawCode)) continue;
  const code = NE_CODE_OVERRIDES[entry.properties?.name] ?? rawCode;
  if (!code || !REGIONS[code]) {
    throw new Error(`Unmapped Colombian department "${rawCode}" (${entry.properties?.name}).`);
  }
  if (byCode.has(code)) {
    throw new Error(`Duplicate Colombian department code ${code}.`);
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
    properties: { iso3: code, name, parentIso3: 'COL' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 33) {
  throw new Error(`Expected 33 Colombian divisions, built ${features.length}.`);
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
  `Wrote ${features.length} Colombian divisions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
