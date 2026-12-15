import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COUNTY_MAPS, TERRITORY_MAPS } from '../geo/usCounties';
import { GALLERY_SECTIONS } from '../lib/gallerySections';

const PREVIEW_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/previews');

/** Every base map rendered as a gallery card must ship a static JPEG preview. */
const PREVIEW_IDS = new Set<string>([
  ...GALLERY_SECTIONS.flatMap((section) =>
    section.cards.map((card) => card.previewBaseMap),
  ),
  'us_counties',
  ...COUNTY_MAPS.map((map) => map.baseMap),
  ...TERRITORY_MAPS.map((map) => map.baseMap),
]);

describe('gallery preview images', () => {
  it('ships a JPEG preview for every gallery base map', () => {
    const missing = [...PREVIEW_IDS].filter(
      (id) => !existsSync(resolve(PREVIEW_DIR, `${id}.jpg`)),
    );
    expect(missing).toEqual([]);
  });

  it('ships non-trivial JPEG files with the JPEG signature', () => {
    for (const id of PREVIEW_IDS) {
      const bytes = readFileSync(resolve(PREVIEW_DIR, `${id}.jpg`));
      expect(bytes.length, `${id}.jpg size`).toBeGreaterThan(1000);
      expect([bytes[0], bytes[1], bytes[2]], `${id}.jpg signature`).toEqual([0xff, 0xd8, 0xff]);
    }
  });
});