import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeArcs } from 'topojson-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * Builds public/topo/us-history-10m-usps.json for the US history map from the public-domain
 * us-states topology (us-atlas / US Census; see build-us-states-topo.mjs for the source and
 * credits). The source file's arcs and transform are reused as-is; this script adds one
 * geometry collection per era under `objects.eras`, so every era renders its own state set
 * with historic borders folded in:
 *   - Massachusetts includes Maine until Maine became a state (1820).
 *   - Virginia includes West Virginia until West Virginia became a state (1863), and in the
 *     1776–1783 era also Kentucky (a state from 1792).
 *   - 1776–1783 also folds Tennessee into North Carolina and Alabama + Mississippi into
 *     Georgia (North Carolina ceded Tennessee in 1790; Georgia ceded its western lands in 1802).
 * Merged shapes are dissolved with topojson's mergeArcs, so the shared border between e.g.
 * Virginia and West Virginia disappears instead of being drawn inside one state.
 *
 * Each era collection also carries the territories that existed at the end of that era
 * (Indian Territory, Dakota Territory, Alaska Territory, ...) as `TER-XX` features whose
 * shapes are the dissolved union of the present-day states the territory covered. Territory
 * lines often cut across modern state borders, so these shapes are documented approximations;
 * the frontend filters them out when the map's territories option is off.
 *
 * Keep the era ids, admission years, merges, and territories in sync with src/geo/usHistory.ts
 * and tesselmapper-backend/src/common/registries/us-history.registry.ts; src/test/usHistory.test.ts
 * checks the built file against the era table.
 */
const ADMITTED_THROUGH = {
  '1776-1783': 1783,
  '1783-1803': 1803,
  '1803-1818': 1818,
  '1818-1845': 1845,
  '1845-1848': 1848,
  '1848-1853': 1853,
  '1853-1861': 1861,
  '1861-1865': 1865,
  '1865-1867': 1867,
  '1867-1889': 1889,
  '1889-1912': 1912,
  '1912-1959': 1912,
  '1959-present': null,
};

/** Year each state joined the Union; the thirteen original states count from 1776. */
const ADMISSION_YEARS = {
  DE: 1776, PA: 1776, NJ: 1776, GA: 1776, CT: 1776, MA: 1776, MD: 1776,
  SC: 1776, NH: 1776, VA: 1776, NY: 1776, NC: 1776, RI: 1776,
  VT: 1791, KY: 1792, TN: 1796, OH: 1803, LA: 1812, IN: 1816, MS: 1817,
  IL: 1818, AL: 1819, ME: 1820, MO: 1821, AR: 1836, MI: 1837, FL: 1845,
  TX: 1845, IA: 1846, WI: 1848, CA: 1850, MN: 1858, OR: 1859, KS: 1861,
  WV: 1863, NV: 1864, NE: 1867, CO: 1876, ND: 1889, SD: 1889, MT: 1889,
  WA: 1889, ID: 1890, WY: 1890, UT: 1896, OK: 1907, NM: 1912, AZ: 1912,
  AK: 1959, HI: 1959,
};

/** target state code -> codes folded into its shape for the era (historic borders). */
const ERA_MERGES = {
  '1776-1783': { VA: ['WV', 'KY'], NC: ['TN'], GA: ['AL', 'MS'], MA: ['ME'] },
  '1783-1803': { VA: ['WV'], MA: ['ME'] },
  '1803-1818': { VA: ['WV'], MA: ['ME'] },
  '1818-1845': { VA: ['WV'] },
  '1845-1848': { VA: ['WV'] },
  '1848-1853': { VA: ['WV'] },
  '1853-1861': { VA: ['WV'] },
};

/** Territories shown per era (snapshot at the era's end): id, name, and the present-day states dissolved into it. */
const ERA_TERRITORIES = {
  '1783-1803': [
    { id: 'TER-IN', name: 'Indiana Territory', states: ['IN', 'IL', 'MI', 'WI'] },
    { id: 'TER-MS', name: 'Mississippi Territory', states: ['MS', 'AL'] },
  ],
  '1803-1818': [
    { id: 'TER-MI', name: 'Michigan Territory', states: ['MI', 'WI'] },
    { id: 'TER-AL', name: 'Alabama Territory', states: ['AL'] },
  ],
  '1818-1845': [
    { id: 'TER-WI', name: 'Wisconsin Territory', states: ['WI'] },
    { id: 'TER-IA', name: 'Iowa Territory', states: ['IA'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1845-1848': [
    { id: 'TER-OR', name: 'Oregon Territory', states: ['OR', 'WA', 'ID'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1848-1853': [
    { id: 'TER-OR', name: 'Oregon Territory', states: ['OR'] },
    { id: 'TER-WA', name: 'Washington Territory', states: ['WA', 'ID'] },
    { id: 'TER-MN', name: 'Minnesota Territory', states: ['MN'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT', 'NV'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM', 'AZ'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1853-1861': [
    { id: 'TER-WA', name: 'Washington Territory', states: ['WA', 'ID', 'MT'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM', 'AZ'] },
    { id: 'TER-NE', name: 'Nebraska Territory', states: ['NE', 'WY'] },
    { id: 'TER-DK', name: 'Dakota Territory', states: ['ND', 'SD'] },
    { id: 'TER-CO', name: 'Colorado Territory', states: ['CO'] },
    { id: 'TER-NV', name: 'Nevada Territory', states: ['NV'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1861-1865': [
    { id: 'TER-WA', name: 'Washington Territory', states: ['WA'] },
    { id: 'TER-ID', name: 'Idaho Territory', states: ['ID', 'WY'] },
    { id: 'TER-MT', name: 'Montana Territory', states: ['MT'] },
    { id: 'TER-DK', name: 'Dakota Territory', states: ['ND', 'SD'] },
    { id: 'TER-NE', name: 'Nebraska Territory', states: ['NE'] },
    { id: 'TER-CO', name: 'Colorado Territory', states: ['CO'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM'] },
    { id: 'TER-AZ', name: 'Arizona Territory', states: ['AZ'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1865-1867': [
    { id: 'TER-WA', name: 'Washington Territory', states: ['WA'] },
    { id: 'TER-ID', name: 'Idaho Territory', states: ['ID', 'WY'] },
    { id: 'TER-MT', name: 'Montana Territory', states: ['MT'] },
    { id: 'TER-DK', name: 'Dakota Territory', states: ['ND', 'SD'] },
    { id: 'TER-CO', name: 'Colorado Territory', states: ['CO'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM'] },
    { id: 'TER-AZ', name: 'Arizona Territory', states: ['AZ'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1867-1889': [
    { id: 'TER-ID', name: 'Idaho Territory', states: ['ID'] },
    { id: 'TER-WY', name: 'Wyoming Territory', states: ['WY'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM'] },
    { id: 'TER-AZ', name: 'Arizona Territory', states: ['AZ'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
    { id: 'TER-AK', name: 'District of Alaska', states: ['AK'] },
  ],
  '1889-1912': [
    { id: 'TER-AK', name: 'Alaska Territory', states: ['AK'] },
    { id: 'TER-HI', name: 'Hawaii Territory', states: ['HI'] },
  ],
  '1912-1959': [
    { id: 'TER-AK', name: 'Alaska Territory', states: ['AK'] },
    { id: 'TER-HI', name: 'Hawaii Territory', states: ['HI'] },
  ],
};

const sourcePath = path.join(rootDir, 'public', 'topo', 'us-states-10m-usps.json');
const outputPath = path.join(rootDir, 'public', 'topo', 'us-history-10m-usps.json');

const topo = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
const baseGeoms = topo.objects.states.geometries;
const byCode = new Map(baseGeoms.map((geometry) => [geometry.id, geometry]));
if (baseGeoms.length !== 50 || byCode.size !== 50) {
  throw new Error(`Expected 50 states in ${sourcePath}, found ${baseGeoms.length}.`);
}

const eras = {};
for (const [eraId, through] of Object.entries(ADMITTED_THROUGH)) {
  const codes = new Set(
    Object.keys(ADMISSION_YEARS).filter(
      (code) => through === null || ADMISSION_YEARS[code] <= through,
    ),
  );
  const merges = ERA_MERGES[eraId] ?? {};
  for (const [target, absorbed] of Object.entries(merges)) {
    if (!codes.has(target)) throw new Error(`${eraId}: merged target ${target} is not in the era.`);
    for (const code of absorbed) {
      if (codes.has(code)) {
        throw new Error(`${eraId}: ${code} is folded into ${target} but is also a state then.`);
      }
      if (!byCode.has(code)) throw new Error(`${eraId}: unknown state ${code}.`);
    }
  }

  const geometries = [];
  for (const geometry of baseGeoms) {
    const code = geometry.id;
    if (!codes.has(code)) continue;
    const absorbed = merges[code];
    if (absorbed) {
      const merged = mergeArcs(topo, [geometry, ...absorbed.map((c) => byCode.get(c))]);
      geometries.push({ ...merged, id: code, properties: geometry.properties });
    } else {
      geometries.push(geometry);
    }
  }
  const built = new Set(geometries.map((geometry) => geometry.id));
  if (built.size !== codes.size || [...codes].some((code) => !built.has(code))) {
    throw new Error(`${eraId}: built ${built.size} features for ${codes.size} states.`);
  }

  // Territory regions: dissolved unions of the present-day states each territory covered.
  // They may never overlap the era's states, a merged-into state, or another territory.
  const absorbedStates = new Set(Object.values(merges).flat());
  const claimed = new Set();
  const territories = ERA_TERRITORIES[eraId] ?? [];
  for (const territory of territories) {
    if (!/^TER-[A-Z]{2}$/.test(territory.id)) {
      throw new Error(`${eraId}: territory id ${territory.id} must look like TER-XX.`);
    }
    if (built.has(territory.id)) throw new Error(`${eraId}: duplicate feature ${territory.id}.`);
    for (const code of territory.states) {
      if (!byCode.has(code)) throw new Error(`${eraId}: unknown territory state ${code}.`);
      if (codes.has(code)) {
        throw new Error(`${eraId}: ${code} is a state then and cannot sit in ${territory.id}.`);
      }
      if (absorbedStates.has(code)) {
        throw new Error(`${eraId}: ${code} is merged into a state and cannot be in ${territory.id}.`);
      }
      if (claimed.has(code)) {
        throw new Error(`${eraId}: ${code} appears in two territories.`);
      }
      claimed.add(code);
    }
    const merged = mergeArcs(topo, territory.states.map((code) => byCode.get(code)));
    geometries.push({
      ...merged,
      id: territory.id,
      properties: { iso3: territory.id, name: territory.name, parentIso3: 'USA' },
    });
  }
  const expected = codes.size + territories.length;
  const builtAll = new Set(geometries.map((geometry) => geometry.id));
  if (builtAll.size !== expected) {
    throw new Error(`${eraId}: built ${builtAll.size} features, expected ${expected}.`);
  }
  eras[eraId] = { type: 'GeometryCollection', geometries };
}

const output = {
  type: 'Topology',
  transform: topo.transform,
  arcs: topo.arcs,
  objects: {
    states: topo.objects.states,
    eras,
  },
};

fs.writeFileSync(outputPath, JSON.stringify(output));
const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
const counts = Object.entries(eras)
  .map(([eraId, collection]) => {
    const territories = collection.geometries.filter((geometry) =>
      String(geometry.id).startsWith('TER-'),
    ).length;
    const states = collection.geometries.length - territories;
    return `${eraId}:${states}+${territories}`;
  })
  .join(' ');
console.log(`Wrote ${Object.keys(eras).length} eras to ${path.relative(rootDir, outputPath)} (${sizeKb} KB)`);
console.log(`States+territories — ${counts}`);
