import { describe, expect, it } from 'vitest';
import en from '@/i18n/en.json';
import {
  GALLERY_SECTIONS,
  type GalleryCardId,
  type GallerySectionId,
} from '@/lib/gallerySections';

function flattenKeys(node: unknown, prefix = ''): string[] {
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : flattenKeys(value, `${prefix}${key}.`),
  );
}

const LOCALE_KEYS = new Set(flattenKeys(en));

/** MapChart's sidebar order, world first, continents alphabetical. */
const EXPECTED_SECTION_ORDER: GallerySectionId[] = [
  'world',
  'africa',
  'asia',
  'europe',
  'north_america',
  'oceania',
  'south_america',
];

const EXPECTED_CARDS: GalleryCardId[] = [
  'world',
  'africa',
  'egypt',
  'south_africa',
  'asia',
  'bangladesh',
  'china',
  'india',
  'indonesia',
  'japan',
  'kyrgyzstan',
  'middle_east',
  'north_korea',
  'pakistan',
  'south_korea',
  'turkey',
  'europe',
  'france',
  'germany',
  'italy',
  'netherlands',
  'norway',
  'poland',
  'russia',
  'spain',
  'sweden',
  'uk',
  'ukraine',
  'north_america',
  'bahamas',
  'canada',
  'caribbean',
  'mexico',
  'us_states',
  'us_history',
  'us_canada',
  'us_counties',
  'us_territories',
  'oceania',
  'australia',
  'new_zealand',
  'south_america',
  'argentina',
  'brazil',
  'chile',
  'colombia',
];

describe('map gallery sections', () => {
  it('groups every card into continent sections in MapChart order', () => {
    expect(GALLERY_SECTIONS.map((section) => section.id)).toEqual(EXPECTED_SECTION_ORDER);
    const cardIds = GALLERY_SECTIONS.flatMap((section) =>
      section.cards.map((card) => card.id),
    );
    // No card appears twice and none is silently dropped.
    expect(new Set(cardIds).size).toBe(cardIds.length);
    expect([...cardIds].sort()).toEqual([...EXPECTED_CARDS].sort());
  });

  it('places each map on its home continent', () => {
    const sectionOf = (id: GalleryCardId): GallerySectionId | null =>
      GALLERY_SECTIONS.find((section) => section.cards.some((card) => card.id === id))?.id ??
      null;
    expect(sectionOf('us_counties')).toBe('north_america');
    expect(sectionOf('us_history')).toBe('north_america');
    expect(sectionOf('us_territories')).toBe('north_america');
    expect(sectionOf('middle_east')).toBe('asia');
    expect(sectionOf('indonesia')).toBe('asia');
    expect(sectionOf('pakistan')).toBe('asia');
    expect(sectionOf('kyrgyzstan')).toBe('asia');
    expect(sectionOf('turkey')).toBe('asia');
    expect(sectionOf('norway')).toBe('europe');
    expect(sectionOf('sweden')).toBe('europe');
    expect(sectionOf('netherlands')).toBe('europe');
    expect(sectionOf('poland')).toBe('europe');
    expect(sectionOf('north_korea')).toBe('asia');
    expect(sectionOf('south_korea')).toBe('asia');
    expect(sectionOf('bangladesh')).toBe('asia');
    expect(sectionOf('egypt')).toBe('africa');
    expect(sectionOf('colombia')).toBe('south_america');
    expect(sectionOf('south_africa')).toBe('africa');
    expect(sectionOf('russia')).toBe('europe');
    expect(sectionOf('spain')).toBe('europe');
    expect(sectionOf('france')).toBe('europe');
    expect(sectionOf('germany')).toBe('europe');
    expect(sectionOf('ukraine')).toBe('europe');
    expect(sectionOf('chile')).toBe('south_america');
    expect(sectionOf('bahamas')).toBe('north_america');
    expect(sectionOf('australia')).toBe('oceania');
    expect(sectionOf('new_zealand')).toBe('oceania');
    expect(sectionOf('brazil')).toBe('south_america');
    expect(sectionOf('world')).toBe('world');
  });

  it('references only existing locale keys', () => {
    const missing: string[] = [];
    for (const section of GALLERY_SECTIONS) {
      const keys = [
        section.titleKey,
        ...section.cards.flatMap((card) => [
          card.nameKey,
          card.descriptionKey,
          card.actionKey,
          card.previewAriaKey,
        ]),
      ];
      for (const key of keys) {
        if (!LOCALE_KEYS.has(key)) missing.push(key);
      }
    }
    expect(missing).toEqual([]);
  });
});
