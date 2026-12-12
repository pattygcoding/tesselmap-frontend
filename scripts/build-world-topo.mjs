import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NUMERIC_TO_ISO3 } from './iso-numeric-map.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const NAME_FALLBACK_TO_ISO3 = {
  Kosovo: ['XKX', 'Kosovo'],
  'N. Cyprus': ['CYP', 'Cyprus'],
  Somaliland: ['SOM', 'Somalia'],
};

// Uninhabited reefs/glaciers/Antarctic territories omitted from default world choropleth
const EXCLUDED_NAMES = new Set(['Indian Ocean Ter.', 'Siachen Glacier', 'Ashmore and Cartier Is.']);
const EXCLUDED_ISO3 = new Set(['ATA', 'ATF', 'HMD', 'SGS', 'IOT', 'PCN', 'SHN']);

const rawPath = path.join(rootDir, 'node_modules', 'world-atlas', 'countries-50m.json');
const topo = JSON.parse(fs.readFileSync(rawPath, 'utf8'));

/** @type {Map<string, { iso3: string; name: string; geometries: any[] }>} */
const grouped = new Map();

for (const geom of topo.objects.countries.geometries) {
  const rawName = geom.properties?.name ?? '';
  if (EXCLUDED_NAMES.has(rawName)) continue;

  let resolved = geom.id ? NUMERIC_TO_ISO3[String(geom.id).padStart(3, '0')] : null;
  if (!resolved && rawName in NAME_FALLBACK_TO_ISO3) {
    resolved = NAME_FALLBACK_TO_ISO3[rawName];
  }
  if (!resolved) {
    throw new Error(`Unmapped geometry in world-atlas 50m: id=${geom.id}, name=${rawName}`);
  }

  const [iso3, canonicalName] = resolved;
  if (EXCLUDED_ISO3.has(iso3)) continue;

  if (!grouped.has(iso3)) {
    grouped.set(iso3, { iso3, name: canonicalName, geometries: [] });
  }
  grouped.get(iso3).geometries.push(geom);
}

const mergedGeometries = [];
for (const { iso3, name, geometries } of grouped.values()) {
  if (geometries.length === 1) {
    const g = geometries[0];
    mergedGeometries.push({
      ...g,
      id: iso3,
      properties: { iso3, name },
    });
  } else {
    const arcs = [];
    for (const g of geometries) {
      if (g.type === 'Polygon') {
        arcs.push(g.arcs);
      } else if (g.type === 'MultiPolygon') {
        arcs.push(...g.arcs);
      }
    }
    mergedGeometries.push({
      type: 'MultiPolygon',
      id: iso3,
      arcs,
      properties: { iso3, name },
    });
  }
}

mergedGeometries.sort((a, b) => a.properties.name.localeCompare(b.properties.name));

const outTopo = {
  type: 'Topology',
  bbox: topo.bbox,
  transform: topo.transform,
  arcs: topo.arcs,
  objects: {
    countries: {
      type: 'GeometryCollection',
      geometries: mergedGeometries,
    },
  },
};

const outDir = path.join(rootDir, 'public', 'topo');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'world-50m-iso3.json');
fs.writeFileSync(outFile, JSON.stringify(outTopo));

console.log(
  `Built ${outFile} (${mergedGeometries.length} regions, ${(fs.statSync(outFile).size / 1024).toFixed(1)} KB)`,
);
