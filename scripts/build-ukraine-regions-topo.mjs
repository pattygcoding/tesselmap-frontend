import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'ukraine-regions-10m-iso3166.json');

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Ukraine's 27 regions — 24 oblasts, the Autonomous Republic of Crimea, and the cities of
 * Kyiv and Sevastopol — sorted alphabetically by display name. Region ids are ISO 3166-2
 * codes (`UA-05` Vinnytsia … `UA-77` Chernivtsi); Kyiv city is `UA-30` and Kyiv Oblast is
 * `UA-32`.
 *
 * Natural Earth's admin-1 layer files Crimea (`UA-43`) and Sevastopol (`UA-40`) under
 * `adm0_a3 = RUS` (as a "Federal City" / "Autonomous Republic"). This build selects every
 * `UA-*` region by its ISO 3166-2 code regardless of `adm0_a3`, so the map shows Ukraine at
 * its internationally recognized borders — matching the Russia map, which excludes Crimea and
 * Sevastopol as `UA-43`/`UA-40`. Natural Earth's names are older transliterations ("Kiev",
 * "Odessa", "Dnipropetrovs'k", "Transcarpathia"); the display names use current official
 * English spellings. Keep this list in sync with
 * tesselmapper-backend/src/common/registries/ukraine.registry.ts.
 */
const REGIONS = {
  'UA-71': 'Cherkasy',
  'UA-74': 'Chernihiv',
  'UA-77': 'Chernivtsi',
  'UA-43': 'Crimea',
  'UA-12': 'Dnipropetrovsk',
  'UA-14': 'Donetsk',
  'UA-26': 'Ivano-Frankivsk',
  'UA-63': 'Kharkiv',
  'UA-65': 'Kherson',
  'UA-68': 'Khmelnytskyi',
  'UA-35': 'Kirovohrad',
  'UA-30': 'Kyiv',
  'UA-32': 'Kyiv Oblast',
  'UA-09': 'Luhansk',
  'UA-46': 'Lviv',
  'UA-48': 'Mykolaiv',
  'UA-51': 'Odesa',
  'UA-53': 'Poltava',
  'UA-56': 'Rivne',
  'UA-40': 'Sevastopol',
  'UA-59': 'Sumy',
  'UA-61': 'Ternopil',
  'UA-05': 'Vinnytsia',
  'UA-07': 'Volyn',
  'UA-21': 'Zakarpattia',
  'UA-23': 'Zaporizhzhia',
  'UA-18': 'Zhytomyr',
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
// Select by ISO 3166-2 code: Crimea and Sevastopol carry adm0_a3 RUS in the source.
const source = naturalEarth.features.filter((entry) =>
  String(entry.properties?.iso_3166_2 ?? '').startsWith('UA-'),
);

for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!REGIONS[code]) {
    throw new Error(`Unmapped Ukrainian region "${code}" (${entry.properties?.name}).`);
  }
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'UKR' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 27) {
  throw new Error(`Expected 27 Ukrainian regions, built ${features.length}.`);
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
  `Wrote ${features.length} Ukrainian regions to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
