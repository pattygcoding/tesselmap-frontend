import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cacheDir = path.join(rootDir, 'node_modules', '.cache', 'tesselmapper-admin1');
const outputPath = path.join(rootDir, 'public', 'topo', 'subdivisions-50m-iso3166.json');

const NE_ADMIN1_50M =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces.geojson';
const GEOBOUNDARIES_GBR_META =
  'https://www.geoboundaries.org/api/current/gbOpen/GBR/ADM1/';

/**
 * Subdivisions shown when a "break up" option is enabled. Codes are ISO 3166-2 and
 * must stay in sync with tesselmapper-backend/src/common/registries/subdivisions.registry.ts.
 * Canada and Australia come from Natural Earth 50m admin-1 (public domain), which
 * matches the 50m world basemap. The UK comes from geoBoundaries ADM1 (CC BY 4.0,
 * https://www.geoboundaries.org) because Natural Earth only has UK local districts.
 */
const GROUPS = [
  {
    parentIso3: 'CAN',
    units: {
      'CA-ON': 'Ontario',
      'CA-QC': 'Quebec',
      'CA-NS': 'Nova Scotia',
      'CA-NB': 'New Brunswick',
      'CA-MB': 'Manitoba',
      'CA-BC': 'British Columbia',
      'CA-PE': 'Prince Edward Island',
      'CA-SK': 'Saskatchewan',
      'CA-AB': 'Alberta',
      'CA-NL': 'Newfoundland and Labrador',
      'CA-YT': 'Yukon',
      'CA-NT': 'Northwest Territories',
      'CA-NU': 'Nunavut',
    },
  },
  {
    parentIso3: 'GBR',
    units: {
      'GB-ENG': 'England',
      'GB-SCT': 'Scotland',
      'GB-WLS': 'Wales',
      'GB-NIR': 'Northern Ireland',
    },
  },
  {
    parentIso3: 'AUS',
    units: {
      'AU-NSW': 'New South Wales',
      'AU-VIC': 'Victoria',
      'AU-QLD': 'Queensland',
      'AU-WA': 'Western Australia',
      'AU-SA': 'South Australia',
      'AU-TAS': 'Tasmania',
      'AU-ACT': 'Australian Capital Territory',
      'AU-NT': 'Northern Territory',
    },
  },
];

async function download(url, fileName) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const target = path.join(cacheDir, fileName);
  const cached = fs.existsSync(target);
  if (!cached) {
    console.log(`Downloading ${url}…`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
    fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()));
  }
  return JSON.parse(fs.readFileSync(target, 'utf8'));
}

async function loadGbrNations() {
  const meta = await download(GEOBOUNDARIES_GBR_META, 'gbr-adm1-meta.json');
  const url = meta.simplifiedGeometryGeoJSON ?? meta.gjDownloadURL;
  if (!url) throw new Error('geoBoundaries metadata did not include a download URL.');
  return download(url, 'gbr-adm1.geojson');
}

const naturalEarth = await download(NE_ADMIN1_50M, 'ne_50m_admin_1_states_provinces.geojson');
const gbr = await loadGbrNations();

const codesByParent = new Map(GROUPS.map((g) => [g.parentIso3, g]));

function sourceFeatures(parentIso3) {
  if (parentIso3 === 'GBR') return gbr.features;
  return naturalEarth.features.filter((f) => f.properties?.adm0_a3 === parentIso3);
}

function codeOf(parentIso3, feature) {
  if (parentIso3 === 'GBR') return feature.properties?.shapeISO;
  return feature.properties?.iso_3166_2;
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
 * D3-geo treats clockwise exterior rings as the polygon interior. Sources differ:
 * Natural Earth is already clockwise, while geoBoundaries follows RFC 7946
 * (counterclockwise exteriors), which d3 would render as the whole globe minus the shape.
 * Normalize every polygon: clockwise exterior, counterclockwise holes.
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

const features = [];
for (const group of GROUPS) {
  const source = sourceFeatures(group.parentIso3);
  for (const [code, name] of Object.entries(group.units)) {
    // Natural Earth repeats AU-NSW for Lord Howe Island; the mainland shape comes first.
    const feature = source.find(
      (f) => codeOf(group.parentIso3, f) === code && f.properties?.name !== 'Lord Howe Island',
    );
    if (!feature) throw new Error(`Missing geometry for ${code} (${name}).`);
    features.push({
      type: 'Feature',
      id: code,
      properties: { iso3: code, name, parentIso3: group.parentIso3 },
      geometry: rewindGeometry(feature.geometry),
    });
  }
}

const expected = GROUPS.reduce((sum, group) => sum + Object.keys(group.units).length, 0);
if (features.length !== expected) {
  throw new Error(`Expected ${expected} subdivisions, built ${features.length}.`);
}

const topo = topology({ subdivisions: { type: 'FeatureCollection', features } }, 10000);
const output = {
  type: 'Topology',
  transform: topo.transform,
  arcs: topo.arcs,
  objects: {
    subdivisions: topo.objects.subdivisions,
  },
};

fs.writeFileSync(outputPath, JSON.stringify(output));
const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
console.log(
  `Wrote ${features.length} subdivisions for ${codesByParent.size} countries to ` +
    `${path.relative(rootDir, outputPath)} (${sizeKb} KB)`,
);
