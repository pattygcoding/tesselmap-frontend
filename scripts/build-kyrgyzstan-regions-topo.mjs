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
  'kyrgyzstan-regions-10m-iso3166.json',
);

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Kyrgyzstan's 8 first-level divisions — the 7 regions (Batken, Chuy, Issyk-Kul,
 * Jalal-Abad, Naryn, Osh, Talas) plus the city of republican significance of Bishkek —
 * sorted alphabetically by display name. Region ids are ISO 3166-2 codes (`KG-B` Batken,
 * `KG-C` Chuy, `KG-GB` Bishkek, `KG-J` Jalal-Abad, `KG-N` Naryn, `KG-O` Osh region,
 * `KG-T` Talas, `KG-Y` Issyk-Kul).
 *
 * Natural Earth provides one feature per division with current ISO codes, so no code fix
 * or dissolve step is needed. Two notes:
 * - The city of Osh (ISO 3166-2 code `KG-GO`) has no separate feature in the source; its
 *   area is part of Osh region (`KG-O`), so the map has 8 regions instead of 9.
 * - ISO 3166-2 spells `KG-Y` "Ysyk-Köl"; the display name uses the common English exonym
 *   "Issyk-Kul", which is also Natural Earth's English name.
 *
 * Keep this list in sync with
 * tesselmapper-backend/src/common/registries/kyrgyzstan.registry.ts.
 */
const REGIONS = {
  'KG-B': 'Batken',
  'KG-GB': 'Bishkek',
  'KG-C': 'Chuy',
  'KG-Y': 'Issyk-Kul',
  'KG-J': 'Jalal-Abad',
  'KG-N': 'Naryn',
  'KG-O': 'Osh',
  'KG-T': 'Talas',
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'KGZ');

for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!REGIONS[code]) {
    throw new Error(`Unmapped Kyrgyz region "${code}" (${entry.properties?.name}).`);
  }
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'KGZ' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 8) {
  throw new Error(`Expected 8 Kyrgyz regions, built ${features.length}.`);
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
  `Wrote ${features.length} Kyrgyz regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
