import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'russia-regions-50m-iso3166.json');

const NE_ADMIN1_50M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces.geojson';

/**
 * Russia's 83 internationally recognized federal subjects: 46 oblasts, 21 republics,
 * 9 krais, 4 autonomous okrugs, 2 federal cities, and the Jewish Autonomous Oblast,
 * sorted by display name. Codes are ISO 3166-2. Natural Earth attaches Crimea (UA-43)
 * and Sevastopol (UA-40) to its Russia admin layer; both carry Ukrainian ISO codes and
 * are excluded here, matching the internationally recognized border. Keep this list in
 * sync with tesselmapper-backend/src/common/registries/russia.registry.ts.
 */
const UNITS_A = {
  'RU-AD': 'Adygea',
  'RU-ALT': 'Altai Krai',
  'RU-AL': 'Altai Republic',
  'RU-AMU': 'Amur Oblast',
  'RU-ARK': 'Arkhangelsk Oblast',
  'RU-AST': 'Astrakhan Oblast',
  'RU-BA': 'Bashkortostan',
  'RU-BEL': 'Belgorod Oblast',
  'RU-BRY': 'Bryansk Oblast',
  'RU-BU': 'Buryatia',
  'RU-CE': 'Chechnya',
  'RU-CHE': 'Chelyabinsk Oblast',
  'RU-CHU': 'Chukotka Autonomous Okrug',
  'RU-CU': 'Chuvashia',
  'RU-DA': 'Dagestan',
  'RU-IN': 'Ingushetia',
  'RU-IRK': 'Irkutsk Oblast',
  'RU-IVA': 'Ivanovo Oblast',
  'RU-YEV': 'Jewish Autonomous Oblast',
  'RU-KB': 'Kabardino-Balkaria',
  'RU-KGD': 'Kaliningrad Oblast',
  'RU-KL': 'Kalmykia',
  'RU-KLU': 'Kaluga Oblast',
  'RU-KAM': 'Kamchatka Krai',
  'RU-KC': 'Karachay-Cherkessia',
  'RU-KEM': 'Kemerovo Oblast',
  'RU-KHA': 'Khabarovsk Krai',
  'RU-KK': 'Khakassia',
  'RU-KHM': 'Khanty-Mansi Autonomous Okrug',
  'RU-KIR': 'Kirov Oblast',
  'RU-KO': 'Komi Republic',
  'RU-KOS': 'Kostroma Oblast',
  'RU-KDA': 'Krasnodar Krai',
  'RU-KYA': 'Krasnoyarsk Krai',
  'RU-KGN': 'Kurgan Oblast',
  'RU-KRS': 'Kursk Oblast',
  'RU-LEN': 'Leningrad Oblast',
  'RU-LIP': 'Lipetsk Oblast',
  'RU-MAG': 'Magadan Oblast',
  'RU-ME': 'Mari El',
  'RU-MO': 'Mordovia',
  'RU-MOW': 'Moscow',
  'RU-MOS': 'Moscow Oblast',
  'RU-MUR': 'Murmansk Oblast',
  'RU-NEN': 'Nenets Autonomous Okrug',
  'RU-NIZ': 'Nizhny Novgorod Oblast',
  'RU-SE': 'North Ossetia-Alania',
  'RU-NGR': 'Novgorod Oblast',
  'RU-NVS': 'Novosibirsk Oblast',
  'RU-OMS': 'Omsk Oblast',
  'RU-ORE': 'Orenburg Oblast',
  'RU-ORL': 'Oryol Oblast',
};

const UNITS_B = {
  'RU-PNZ': 'Penza Oblast',
  'RU-PER': 'Perm Krai',
  'RU-PRI': 'Primorsky Krai',
  'RU-PSK': 'Pskov Oblast',
  'RU-KR': 'Republic of Karelia',
  'RU-ROS': 'Rostov Oblast',
  'RU-RYA': 'Ryazan Oblast',
  'RU-SPE': 'Saint Petersburg',
  'RU-SA': 'Sakha Republic',
  'RU-SAK': 'Sakhalin Oblast',
  'RU-SAM': 'Samara Oblast',
  'RU-SAR': 'Saratov Oblast',
  'RU-SMO': 'Smolensk Oblast',
  'RU-STA': 'Stavropol Krai',
  'RU-SVE': 'Sverdlovsk Oblast',
  'RU-TAM': 'Tambov Oblast',
  'RU-TA': 'Tatarstan',
  'RU-TOM': 'Tomsk Oblast',
  'RU-TUL': 'Tula Oblast',
  'RU-TY': 'Tuva',
  'RU-TVE': 'Tver Oblast',
  'RU-TYU': 'Tyumen Oblast',
  'RU-UD': 'Udmurtia',
  'RU-ULY': 'Ulyanovsk Oblast',
  'RU-VLA': 'Vladimir Oblast',
  'RU-VGG': 'Volgograd Oblast',
  'RU-VLG': 'Vologda Oblast',
  'RU-VOR': 'Voronezh Oblast',
  'RU-YAN': 'Yamalo-Nenets Autonomous Okrug',
  'RU-YAR': 'Yaroslavl Oblast',
  'RU-ZAB': 'Zabaykalsky Krai',
};

const UNITS = { ...UNITS_A, ...UNITS_B };

/**
 * Natural Earth attaches the Moscow city and Moscow Oblast names/codes to the opposite
 * polygons: the large oblast geometry carries RU-MOW while the city carries RU-MOS.
 * Swap the source codes so each region matches its real ISO 3166-2 code.
 */
const SOURCE_CODE = {
  'RU-MOW': 'RU-MOS',
  'RU-MOS': 'RU-MOW',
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
  NE_ADMIN1_50M,
  'ne_50m_admin_1_states_provinces.geojson',
);
const source = naturalEarth.features.filter((feature) => feature.properties?.adm0_a3 === 'RUS');

const features = [];
for (const [code, name] of Object.entries(UNITS)) {
  const sourceCode = SOURCE_CODE[code] ?? code;
  const feature = source.find((entry) => entry.properties?.iso_3166_2 === sourceCode);
  if (!feature) throw new Error(`Missing geometry for ${code} (${name}).`);
  features.push({
    type: 'Feature',
    id: code,
    properties: { iso3: code, name, parentIso3: 'RUS' },
    geometry: rewindGeometry(feature.geometry),
  });
}

const expected = Object.keys(UNITS).length;
if (features.length !== expected) {
  throw new Error(`Expected ${expected} federal subjects, built ${features.length}.`);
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
  `Wrote ${features.length} Russian federal subjects to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
