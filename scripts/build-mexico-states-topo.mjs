import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'mexico-states-10m-iso3166.json');

/**
 * Natural Earth 10m admin-1 is the worldwide layer; the 50m file does not cover Mexico.
 * These 32 federal entities are Mexico's 31 states plus Mexico City. NE still labels
 * Mexico City with the retired ISO code MX-DIF ("Distrito Federal"); the current code is
 * MX-CMX, which is what this map uses. "México" renders as "Estado de México" to avoid
 * confusion with the country name. Abbreviated official names are used for Coahuila,
 * Michoacán, and Veracruz. Sorted by display name.
 */
const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

const UNITS = {
  'MX-AGU': 'Aguascalientes',
  'MX-BCN': 'Baja California',
  'MX-BCS': 'Baja California Sur',
  'MX-CAM': 'Campeche',
  'MX-CHP': 'Chiapas',
  'MX-CHH': 'Chihuahua',
  'MX-CMX': 'Ciudad de México',
  'MX-COA': 'Coahuila',
  'MX-COL': 'Colima',
  'MX-DUR': 'Durango',
  'MX-MEX': 'Estado de México',
  'MX-GUA': 'Guanajuato',
  'MX-GRO': 'Guerrero',
  'MX-HID': 'Hidalgo',
  'MX-JAL': 'Jalisco',
  'MX-MIC': 'Michoacán',
  'MX-MOR': 'Morelos',
  'MX-NAY': 'Nayarit',
  'MX-NLE': 'Nuevo León',
  'MX-OAX': 'Oaxaca',
  'MX-PUE': 'Puebla',
  'MX-QUE': 'Querétaro',
  'MX-ROO': 'Quintana Roo',
  'MX-SLP': 'San Luis Potosí',
  'MX-SIN': 'Sinaloa',
  'MX-SON': 'Sonora',
  'MX-TAB': 'Tabasco',
  'MX-TAM': 'Tamaulipas',
  'MX-TLA': 'Tlaxcala',
  'MX-VER': 'Veracruz',
  'MX-YUC': 'Yucatán',
  'MX-ZAC': 'Zacatecas',
};

/** Source code overrides where Natural Earth still uses a retired ISO 3166-2 code. */
const SOURCE_CODE = {
  'MX-CMX': 'MX-DIF',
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
const source = naturalEarth.features.filter((feature) => feature.properties?.adm0_a3 === 'MEX');

const features = [];
for (const [code, name] of Object.entries(UNITS)) {
  const sourceCode = SOURCE_CODE[code] ?? code;
  const feature = source.find((entry) => entry.properties?.iso_3166_2 === sourceCode);
  if (!feature) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'MEX' },
    geometry: rewindGeometry(feature.geometry),
  });
}

const expected = Object.keys(UNITS).length;
if (features.length !== expected) {
  throw new Error(`Expected ${expected} states, built ${features.length}.`);
}

const topo = topology({ states: { type: 'FeatureCollection', features } }, 10000);
const output = {
  type: 'Topology',
  transform: topo.transform,
  arcs: topo.arcs,
  objects: {
    states: topo.objects.states,
  },
};

fs.writeFileSync(outputPath, JSON.stringify(output));
const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
console.log(
  `Wrote ${features.length} Mexican states (incl. Mexico City) to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
