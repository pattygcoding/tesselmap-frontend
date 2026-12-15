import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';
import { feature, mergeArcs } from 'topojson-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'italy-regions-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Italy's 20 first-level regions (15 ordinary + 5 autonomous), sorted alphabetically by
 * display name. Region ids are ISO 3166-2 numeric codes (`IT-25`, `IT-62`, ...).
 *
 * Natural Earth's Italy admin-1 layer is province-level (110 provinces), but every
 * province carries a `region` property naming its region, so the build dissolves each
 * region's provinces into one merged polygon with topojson.mergeArcs. That keeps shared
 * provincial borders out of the rendered geometry while reusing the cached file as-is.
 * Keep this list in sync with tesselmapper-backend/src/common/registries/italy.registry.ts.
 */
const REGIONS_BY_NE_NAME = {
  Abruzzo: ['IT-65', 'Abruzzo'],
  "Valle d'Aosta": ['IT-23', 'Aosta Valley'],
  Apulia: ['IT-75', 'Apulia'],
  Basilicata: ['IT-77', 'Basilicata'],
  Calabria: ['IT-78', 'Calabria'],
  Campania: ['IT-72', 'Campania'],
  'Emilia-Romagna': ['IT-45', 'Emilia-Romagna'],
  'Friuli-Venezia Giulia': ['IT-36', 'Friuli-Venezia Giulia'],
  Lazio: ['IT-62', 'Lazio'],
  Liguria: ['IT-42', 'Liguria'],
  Lombardia: ['IT-25', 'Lombardy'],
  Marche: ['IT-57', 'Marche'],
  Molise: ['IT-67', 'Molise'],
  Piemonte: ['IT-21', 'Piedmont'],
  Sardegna: ['IT-88', 'Sardinia'],
  Sicily: ['IT-82', 'Sicily'],
  'Trentino-Alto Adige': ['IT-32', 'Trentino-South Tyrol'],
  Toscana: ['IT-52', 'Tuscany'],
  Umbria: ['IT-55', 'Umbria'],
  Veneto: ['IT-34', 'Veneto'],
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
  (entry) => entry.properties?.adm0_a3 === 'ITA',
);

const byRegion = new Map();
for (const province of provinces) {
  const regionName = province.properties?.region;
  if (!regionName) throw new Error(`Italy province without a region: ${province.properties?.name}`);
  const bucket = byRegion.get(regionName) ?? [];
  bucket.push(province);
  byRegion.set(regionName, bucket);
}

for (const regionName of byRegion.keys()) {
  if (!REGIONS_BY_NE_NAME[regionName]) {
    throw new Error(`Unmapped Italian region "${regionName}". Update REGIONS_BY_NE_NAME.`);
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
    properties: { iso3: code, name, parentIso3: 'ITA' },
    geometry: rewindGeometry(geometry),
  });
}

if (features.length !== 20) {
  throw new Error(`Expected 20 Italian regions, built ${features.length}.`);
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
  `Wrote ${features.length} Italian regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
