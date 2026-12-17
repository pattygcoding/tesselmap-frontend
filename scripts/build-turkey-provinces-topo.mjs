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
  'turkey-provinces-10m-iso3166.json',
);

const NE_ADMIN1_10M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

/**
 * Turkey's 81 provinces (iller), sorted alphabetically by display name ignoring Turkish
 * diacritics. Region ids are the ISO 3166-2 numeric codes (`TR-01` Adana … `TR-81` Düzce).
 * Natural Earth's admin-1 layer already ships one feature per province with current ISO
 * codes, so no code fix or dissolve step is needed. Display names follow Natural Earth's
 * English name field (`name_en`), which carries correct Turkish diacritics (its `name`
 * field has typos such as "Zinguldak" and "Kinkkale"), with one override: `TR-34` uses
 * the official spelling "İstanbul" (Natural Earth's `name_en` drops the dotted İ).
 * Three provinces are MultiPolygons with islands (Balıkesir, Çanakkale, İstanbul); the
 * polygons are kept as shipped.
 * Keep this list in sync with
 * tesselmapper-backend/src/common/registries/turkey.registry.ts.
 */
const REGIONS = {
  'TR-01': 'Adana',
  'TR-02': 'Adıyaman',
  'TR-03': 'Afyonkarahisar',
  'TR-04': 'Ağrı',
  'TR-68': 'Aksaray',
  'TR-05': 'Amasya',
  'TR-06': 'Ankara',
  'TR-07': 'Antalya',
  'TR-75': 'Ardahan',
  'TR-08': 'Artvin',
  'TR-09': 'Aydın',
  'TR-10': 'Balıkesir',
  'TR-74': 'Bartın',
  'TR-72': 'Batman',
  'TR-69': 'Bayburt',
  'TR-11': 'Bilecik',
  'TR-12': 'Bingöl',
  'TR-13': 'Bitlis',
  'TR-14': 'Bolu',
  'TR-15': 'Burdur',
  'TR-16': 'Bursa',
  'TR-17': 'Çanakkale',
  'TR-18': 'Çankırı',
  'TR-19': 'Çorum',
  'TR-20': 'Denizli',
  'TR-21': 'Diyarbakır',
  'TR-81': 'Düzce',
  'TR-22': 'Edirne',
  'TR-23': 'Elazığ',
  'TR-24': 'Erzincan',
  'TR-25': 'Erzurum',
  'TR-26': 'Eskişehir',
  'TR-27': 'Gaziantep',
  'TR-28': 'Giresun',
  'TR-29': 'Gümüşhane',
  'TR-30': 'Hakkâri',
  'TR-31': 'Hatay',
  'TR-76': 'Iğdır',
  'TR-32': 'Isparta',
  'TR-34': 'İstanbul',
  'TR-35': 'İzmir',
  'TR-46': 'Kahramanmaraş',
  'TR-78': 'Karabük',
  'TR-70': 'Karaman',
  'TR-36': 'Kars',
  'TR-37': 'Kastamonu',
  'TR-38': 'Kayseri',
  'TR-79': 'Kilis',
  'TR-71': 'Kırıkkale',
  'TR-39': 'Kırklareli',
  'TR-40': 'Kırşehir',
  'TR-41': 'Kocaeli',
  'TR-42': 'Konya',
  'TR-43': 'Kütahya',
  'TR-44': 'Malatya',
  'TR-45': 'Manisa',
  'TR-47': 'Mardin',
  'TR-33': 'Mersin',
  'TR-48': 'Muğla',
  'TR-49': 'Muş',
  'TR-50': 'Nevşehir',
  'TR-51': 'Niğde',
  'TR-52': 'Ordu',
  'TR-80': 'Osmaniye',
  'TR-53': 'Rize',
  'TR-54': 'Sakarya',
  'TR-55': 'Samsun',
  'TR-63': 'Şanlıurfa',
  'TR-56': 'Siirt',
  'TR-57': 'Sinop',
  'TR-73': 'Şırnak',
  'TR-58': 'Sivas',
  'TR-59': 'Tekirdağ',
  'TR-60': 'Tokat',
  'TR-61': 'Trabzon',
  'TR-62': 'Tunceli',
  'TR-64': 'Uşak',
  'TR-65': 'Van',
  'TR-77': 'Yalova',
  'TR-66': 'Yozgat',
  'TR-67': 'Zonguldak',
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
const source = naturalEarth.features.filter((entry) => entry.properties?.adm0_a3 === 'TUR');

for (const entry of source) {
  const code = entry.properties?.iso_3166_2;
  if (!REGIONS[code]) {
    throw new Error(`Unmapped Turkish province "${code}" (${entry.properties?.name}).`);
  }
}

const features = [];
for (const [code, name] of Object.entries(REGIONS)) {
  const entry = source.find((feature) => feature.properties?.iso_3166_2 === code);
  if (!entry) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'TUR' },
    geometry: rewindGeometry(entry.geometry),
  });
}

if (features.length !== 81) {
  throw new Error(`Expected 81 Turkish provinces, built ${features.length}.`);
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
  `Wrote ${features.length} Turkish provinces to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);

