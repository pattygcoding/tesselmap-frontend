import type { MessageKey } from '@/i18n';
import {
  GALLERY_SECTIONS,
  type GalleryCardDefinition,
  type GallerySectionDefinition,
  type GallerySectionId,
} from './gallerySections';

export type GalleryTypeFilter = 'all' | 'country' | 'regional' | 'historical';

export interface GalleryFilterState {
  query: string;
  section: GallerySectionId | 'all';
  type: GalleryTypeFilter;
}

export interface GalleryFilteredSection {
  section: GallerySectionDefinition;
  cards: readonly GalleryCardDefinition[];
}

export interface GalleryFilterResult {
  sections: GalleryFilteredSection[];
  visibleCount: number;
  totalCount: number;
}

/** Country-level maps carry a flag code; regional and world maps do not. */
export function isCountryGalleryCard(card: GalleryCardDefinition): boolean {
  return Boolean(card.flagCode);
}

/** Historical maps (the US history map today) form their own filter category. */
export function isHistoricalGalleryCard(card: GalleryCardDefinition): boolean {
  return card.historical === true;
}

/**
 * Filters the gallery cards by search text, region section, and map type while keeping the
 * MapChart section order. Search matches the displayed name, description, section title, card
 * id, and flag code, case-insensitively.
 */
export function filterGallerySections(
  state: GalleryFilterState,
  translate: (key: MessageKey) => string,
): GalleryFilterResult {
  const query = state.query.trim().toLowerCase();
  const sections: GalleryFilteredSection[] = [];
  let visibleCount = 0;
  let totalCount = 0;

  for (const section of GALLERY_SECTIONS) {
    totalCount += section.cards.length;
    if (state.section !== 'all' && section.id !== state.section) continue;

    const sectionTitle = translate(section.titleKey);
    const cards = section.cards.filter((card) => {
      const historical = isHistoricalGalleryCard(card);
      if (state.type === 'country' && (!isCountryGalleryCard(card) || historical)) return false;
      if (state.type === 'regional' && (isCountryGalleryCard(card) || historical)) return false;
      if (state.type === 'historical' && !historical) return false;
      if (!query) return true;
      const haystack = [
        translate(card.nameKey),
        translate(card.descriptionKey),
        sectionTitle,
        card.id,
        card.flagCode ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    if (cards.length > 0) {
      sections.push({ section, cards });
      visibleCount += cards.length;
    }
  }

  return { sections, visibleCount, totalCount };
}
