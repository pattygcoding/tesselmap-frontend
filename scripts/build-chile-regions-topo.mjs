import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'chile-regions-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Chile's 16 regions, sorted alphabetically by display name. Region ids are ISO 3166-2 codes
 * (`CL-AN` Antofagasta … `CL-VS` Valparaíso). Natural Earth's Chile admin-1 layer already ships
 * one feature per region (including Ñuble, created in 2018), so no dissolve step is needed.
 *
 * The map frame covers mainland Chile; the Pacific islands that belong to the Valparaíso
 * region (Easter Island, Salas y Gómez, Juan Fernández, Desventuradas) sit far west of the
 * mainland and are clipped out like on most Chile maps. The Valparaíso geometry keeps them,
 * so its mainland area stays intact and paintable.
 * Keep this list in sync with tesselmapper-backend/src/common/registries/chile.registry.ts.
 */
const REGIONS = {
  'CL-AN': 'Antofagasta',
  'CL-AP': 'Arica y Parinacota',
  'CL-AT': 'Atacama',
  'CL-AI': 'Aysén',
  'CL-BI': 'Biobío',
  'CL-CO': 'Coquimbo',
  'CL-AR': 'La Araucanía',
  'CL-LL': 'Los Lagos',
  'CL-LR': 'Los Ríos',
  'CL-MA': 'Magallanes',
  'CL-ML': 'Maule',
  'CL-RM': 'Metropolitana de Santiago',
  'CL-NB': 'Ñuble',
  'CL-LI': "O'Higgins",
  'CL-TA': 'Tarapacá',
  'CL-VS': 'Valparaíso',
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
const source = naturalEarth.features.filter((feature) => feature.properties?.adm0_a3 === 'CHL');

const sourceCodes = new Set(source.map((feature) => feature.properties?.iso_3166_2));
for (const code of sourceCodes) {
  if (!REGIONS[code]) {
    throw new Error(`Unmapped Chilean region "${code}". Update REGIONS.`);
  }
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const feature = source.find((entry) => entry.properties?.iso_3166_2 === code);
  if (!feature) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'CHL' },
    geometry: rewindGeometry(feature.geometry),
  });
}

if (features.length !== 16) {
  throw new Error(`Expected 16 Chilean regions, built ${features.length}.`);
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
  `Wrote ${features.length} Chilean regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
