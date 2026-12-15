import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * Builds public/topo/us-states-10m-usps.json from us-atlas, keeping only the 50 states and
 * mapping FIPS ids to USPS codes. Keep this name table in sync with
 * tesselmapper-backend/src/common/registries/us-states.registry.ts.
 */
const USPS_BY_NAME = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA',
  Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', Florida: 'FL', Georgia: 'GA',
  Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA',
  Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD',
  Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO',
  Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ',
  'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND',
  Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI',
  'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT',
  Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV',
  Wisconsin: 'WI', Wyoming: 'WY',
};

const sourcePath = path.join(rootDir, 'node_modules', 'us-atlas', 'states-10m.json');
const outputPath = path.join(rootDir, 'public', 'topo', 'us-states-10m-usps.json');

const topo = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
const geometries = [];

for (const geometry of topo.objects.states.geometries) {
  const name = geometry.properties?.name;
  const code = USPS_BY_NAME[name];
  if (!code) continue; // DC, Puerto Rico, and other territories stay off the world map.
  geometries.push({
    ...geometry,
    id: code,
    properties: { iso3: code, name, parentIso3: 'USA' },
  });
}

if (geometries.length !== 50) {
  throw new Error(`Expected 50 states, built ${geometries.length}. Update the name table.`);
}

const output = {
  type: 'Topology',
  transform: topo.transform,
  arcs: topo.arcs,
  objects: {
    states: { type: 'GeometryCollection', geometries },
  },
};

fs.writeFileSync(outputPath, JSON.stringify(output));
const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
console.log(`Wrote ${geometries.length} states to ${path.relative(rootDir, outputPath)} (${sizeKb} KB)`);
