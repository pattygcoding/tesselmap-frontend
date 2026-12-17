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
  'indonesia-provinces-10m-iso3166.json',
);

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Indonesia's 33 provinces shipped by Natural Earth, sorted alphabetically by display name.
 * Region ids are ISO 3166-2 codes (`ID-AC` Aceh … `ID-YO` Yogyakarta). Natural Earth's
 * admin-1 layer already ships one feature per province, so no dissolve step is needed.
 *
 * The boundary source predates two later splits: North Kalimantan (`ID-KU`) is still part of
 * East Kalimantan's polygon, and the four Papua provinces created in 2022 — Southwest Papua
 * (`ID-PD`), Central Papua (`ID-PT`), Highland Papua (`ID-PE`), and South Papua (`ID-PS`) —
 * are shown inside Papua and West Papua. Keep this list in sync with
 * tesselmapper-backend/src/common/registries/indonesia.registry.ts.
 */
const REGIONS = {
  'ID-AC': 'Aceh',
  'ID-BA': 'Bali',
  'ID-BB': 'Bangka Belitung Islands',
  'ID-BT': 'Banten',
  'ID-BE': 'Bengkulu',
  'ID-JT': 'Central Java',
  'ID-KT': 'Central Kalimantan',
  'ID-ST': 'Central Sulawesi',
  'ID-JI': 'East Java',
  'ID-KI': 'East Kalimantan',
  'ID-NT': 'East Nusa Tenggara',
  'ID-GO': 'Gorontalo',
  'ID-JK': 'Jakarta',
  'ID-JA': 'Jambi',
  'ID-LA': 'Lampung',
  'ID-MA': 'Maluku',
  'ID-MU': 'North Maluku',
  'ID-SA': 'North Sulawesi',
  'ID-SU': 'North Sumatra',
  'ID-PA': 'Papua',
  'ID-RI': 'Riau',
  'ID-KR': 'Riau Islands',
  'ID-KS': 'South Kalimantan',
  'ID-SN': 'South Sulawesi',
  'ID-SS': 'South Sumatra',
  'ID-SG': 'Southeast Sulawesi',
  'ID-JB': 'West Java',
  'ID-KB': 'West Kalimantan',
  'ID-NB': 'West Nusa Tenggara',
  'ID-PB': 'West Papua',
  'ID-SR': 'West Sulawesi',
  'ID-SB': 'West Sumatra',
  'ID-YO': 'Yogyakarta',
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'IDN');

const sourceCodes = new Set(source.map((entry) => entry.properties?.iso_3166_2));
for (const code of sourceCodes) {
  if (!REGIONS[code]) {
    throw new Error(`Unmapped Indonesian province "${code}". Update REGIONS.`);
  }
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'IDN' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 33) {
  throw new Error(`Expected 33 Indonesian provinces, built ${features.length}.`);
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
  `Wrote ${features.length} Indonesian provinces to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
