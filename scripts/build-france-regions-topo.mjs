import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';
import { feature, mergeArcs } from 'topojson-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'france-regions-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Metropolitan France's 13 regions (12 continental regions plus Corsica), sorted
 * alphabetically by display name. Region ids are ISO 3166-2 codes (`FR-ARA` Auvergne-Rhône-Alpes
 * … `FR-PAC` Provence-Alpes-Côte d'Azur).
 *
 * Natural Earth's France admin-1 layer is department-level (96 metropolitan departments plus
 * the 5 overseas departments), but every feature carries a `region` property naming its
 * region, so the build dissolves each region's departments into one merged polygon with
 * topojson.mergeArcs. That keeps shared departmental borders out of the rendered geometry
 * while reusing the cached file as-is.
 *
 * The five overseas regions (Guadeloupe, Martinique, French Guiana, Réunion, Mayotte) sit
 * far outside metropolitan France in the Caribbean, South America, and the Indian Ocean;
 * a single fitted frame cannot show them beside the mainland, so they are excluded here and
 * stay available on the world, Caribbean, South America, and Africa maps.
 * Keep this list in sync with tesselmapper-backend/src/common/registries/france.registry.ts.
 */
const REGIONS_BY_NE_NAME = {
  'Auvergne-Rhône-Alpes': ['FR-ARA', 'Auvergne-Rhône-Alpes'],
  'Bourgogne-Franche-Comté': ['FR-BFC', 'Bourgogne-Franche-Comté'],
  Bretagne: ['FR-BRE', 'Brittany'],
  'Centre-Val de Loire': ['FR-CVL', 'Centre-Val de Loire'],
  Corse: ['FR-COR', 'Corsica'],
  'Grand Est': ['FR-GES', 'Grand Est'],
  'Hauts-de-France': ['FR-HDF', 'Hauts-de-France'],
  'Île-de-France': ['FR-IDF', 'Île-de-France'],
  Normandie: ['FR-NOR', 'Normandy'],
  'Nouvelle-Aquitaine': ['FR-NAQ', 'Nouvelle-Aquitaine'],
  Occitanie: ['FR-OCC', 'Occitania'],
  'Pays de la Loire': ['FR-PDL', 'Pays de la Loire'],
  "Provence-Alpes-Côte-d'Azur": ['FR-PAC', "Provence-Alpes-Côte d'Azur"],
};

/** Overseas regions Natural Earth ships in the same layer; covered by other maps. */
const OVERSEAS_NE_REGIONS = ['Guadeloupe', 'Guyane française', 'Martinique', 'Mayotte', 'Réunion'];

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
const departments = naturalEarth.features.filter(
  (entry) => entry.properties?.adm0_a3 === 'FRA',
);

const byRegion = new Map();
for (const department of departments) {
  const regionName = department.properties?.region;
  if (!regionName) {
    throw new Error(`France department without a region: ${department.properties?.name}`);
  }
  const bucket = byRegion.get(regionName) ?? [];
  bucket.push(department);
  byRegion.set(regionName, bucket);
}

for (const regionName of byRegion.keys()) {
  if (REGIONS_BY_NE_NAME[regionName] || OVERSEAS_NE_REGIONS.includes(regionName)) continue;
  throw new Error(`Unmapped French region "${regionName}". Update REGIONS_BY_NE_NAME.`);
}
for (const regionName of OVERSEAS_NE_REGIONS) {
  if (!byRegion.has(regionName)) {
    throw new Error(`Expected Natural Earth to include the overseas region "${regionName}".`);
  }
}

// Only the metropolitan regions are rendered; drop the overseas departments before merging.
const metropolitan = departments.filter(
  (entry) => REGIONS_BY_NE_NAME[entry.properties.region],
);

// Quantize the department layer once so mergeArcs can dissolve along shared arcs, then
// convert each merged region back to lon/lat for the final topology.
const sourceTopo = topology(
  { departments: { type: 'FeatureCollection', features: metropolitan } },
  100000,
);
const sourceGeometries = sourceTopo.objects.departments.geometries;

const features = [];
for (const [regionName, [code, name]] of Object.entries(REGIONS_BY_NE_NAME)) {
  const members = byRegion.get(regionName);
  if (!members?.length) throw new Error(`No departments found for ${regionName}.`);
  const memberIndexes = new Set(members.map((member) => member.properties.iso_3166_2));
  const geometries = sourceGeometries.filter((geometry) =>
    memberIndexes.has(geometry.properties.iso_3166_2),
  );
  if (geometries.length !== members.length) {
    throw new Error(`Department mismatch while merging ${regionName}.`);
  }
  const merged = mergeArcs(sourceTopo, geometries);
  const { geometry } = feature(sourceTopo, merged);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'FRA' },
    geometry: rewindGeometry(geometry),
  });
}

if (features.length !== 13) {
  throw new Error(`Expected 13 French metropolitan regions, built ${features.length}.`);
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
  `Wrote ${features.length} French regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
