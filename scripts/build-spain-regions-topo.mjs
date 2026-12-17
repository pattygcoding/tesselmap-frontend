import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';
import { feature, mergeArcs } from 'topojson-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'spain-regions-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Spain's 19 first-level regions: 17 autonomous communities plus the autonomous cities of
 * Ceuta and Melilla, sorted alphabetically by display name. Region ids are ISO 3166-2 codes
 * (`ES-AN` Andalusia … `ES-VC` Valencian Community).
 *
 * Natural Earth's Spain admin-1 layer is province-level (50 provinces plus Ceuta and Melilla
 * as separate features), but every feature carries a `region` property naming its autonomous
 * community, so the build dissolves each region's provinces into one merged polygon with
 * topojson.mergeArcs. That keeps shared provincial borders out of the rendered geometry
 * while reusing the cached file as-is.
 * Keep this list in sync with tesselmapper-backend/src/common/registries/spain.registry.ts.
 */
const REGIONS_BY_NE_NAME = {
  'Andalucía': ['ES-AN', 'Andalusia'],
  'Aragón': ['ES-AR', 'Aragon'],
  Asturias: ['ES-AS', 'Asturias'],
  'Canary Is.': ['ES-CN', 'Canary Islands'],
  Cantabria: ['ES-CB', 'Cantabria'],
  'Castilla y León': ['ES-CL', 'Castile and León'],
  'Castilla-La Mancha': ['ES-CM', 'Castilla-La Mancha'],
  'Cataluña': ['ES-CT', 'Catalonia'],
  Ceuta: ['ES-CE', 'Ceuta'],
  Extremadura: ['ES-EX', 'Extremadura'],
  'Foral de Navarra': ['ES-NC', 'Navarre'],
  Galicia: ['ES-GA', 'Galicia'],
  'Islas Baleares': ['ES-IB', 'Balearic Islands'],
  'La Rioja': ['ES-RI', 'La Rioja'],
  Madrid: ['ES-MD', 'Madrid'],
  Melilla: ['ES-ML', 'Melilla'],
  Murcia: ['ES-MC', 'Murcia'],
  'País Vasco': ['ES-PV', 'Basque Country'],
  Valenciana: ['ES-VC', 'Valencian Community'],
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
const provinces = naturalEarth.features.filter(
  (entry) => entry.properties?.adm0_a3 === 'ESP',
);

const byRegion = new Map();
for (const province of provinces) {
  const regionName = province.properties?.region;
  if (!regionName) throw new Error(`Spain province without a region: ${province.properties?.name}`);
  const bucket = byRegion.get(regionName) ?? [];
  bucket.push(province);
  byRegion.set(regionName, bucket);
}

for (const regionName of byRegion.keys()) {
  if (!REGIONS_BY_NE_NAME[regionName]) {
    throw new Error(`Unmapped Spanish region "${regionName}". Update REGIONS_BY_NE_NAME.`);
  }
}

// Quantize the province layer once so mergeArcs can dissolve along shared arcs, then
// convert each merged region back to lon/lat for the final topology.
const sourceTopo = topology({ provinces: { type: 'FeatureCollection', features: provinces } }, 100000);
const sourceGeometries = sourceTopo.objects.provinces.geometries;

const features = [];
for (const [regionName, [code, name]] of Object.entries(REGIONS_BY_NE_NAME)) {
  const members = byRegion.get(regionName);
  if (!members?.length) throw new Error(`No provinces found for ${regionName}.`);
  const memberIndexes = new Set(members.map((member) => member.properties.iso_3166_2));
  const geometries = sourceGeometries.filter((geometry) =>
    memberIndexes.has(geometry.properties.iso_3166_2),
  );
  if (geometries.length !== members.length) {
    throw new Error(`Province mismatch while merging ${regionName}.`);
  }
  const merged = mergeArcs(sourceTopo, geometries);
  const { geometry } = feature(sourceTopo, merged);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'ESP' },
    geometry: rewindGeometry(geometry),
  });
}

if (features.length !== 19) {
  throw new Error(`Expected 19 Spanish regions, built ${features.length}.`);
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
  `Wrote ${features.length} Spanish regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
