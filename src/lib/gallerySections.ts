import type { MessageKey } from '../i18n';
import type { BaseMapId } from './contract/mapContract';

/** Stable identifiers for every card on the map gallery. */
export type GalleryCardId =
  | 'world'
  | 'africa'
  | 'south_africa'
  | 'asia'
  | 'china'
  | 'india'
  | 'japan'
  | 'middle_east'
  | 'europe'
  | 'italy'
  | 'russia'
  | 'uk'
  | 'north_america'
  | 'canada'
  | 'caribbean'
  | 'mexico'
  | 'us_states'
  | 'us_canada'
  | 'us_counties'
  | 'us_territories'
  | 'oceania'
  | 'australia'
  | 'south_america'
  | 'argentina'
  | 'brazil';

export interface GalleryCardDefinition {
  id: GalleryCardId;
  /** Base map drawn in the card preview. */
  previewBaseMap: BaseMapId;
  nameKey: MessageKey;
  metaKey: MessageKey;
  descriptionKey: MessageKey;
  actionKey: MessageKey;
  previewAriaKey: MessageKey;
}

export type GallerySectionId =
  | 'world'
  | 'africa'
  | 'asia'
  | 'europe'
  | 'north_america'
  | 'oceania'
  | 'south_america';

export interface GallerySectionDefinition {
  id: GallerySectionId;
  titleKey: MessageKey;
  cards: readonly GalleryCardDefinition[];
}

/**
 * The map gallery grouped the way MapChart organizes its sidebar: continents
 * alphabetically with the world map first, and each country's map listed under its
 * continent. Within a section the continent's regional map comes first, then country
 * maps alphabetically. Russia sits under Europe, matching the continent registry, and
 * the Middle East under Asia. Every gallery card must appear exactly once; the gallery
 * test pins the full membership so maps cannot silently drop out.
 */
export const GALLERY_SECTIONS: readonly GallerySectionDefinition[] = [
  {
    id: 'world',
    titleKey: 'maps.sectionWorld',
    cards: [
      {
        id: 'world',
        previewBaseMap: 'world',
        nameKey: 'maps.worldName',
        metaKey: 'maps.worldMeta',
        descriptionKey: 'maps.worldDescription',
        actionKey: 'maps.openWorld',
        previewAriaKey: 'maps.previewAria',
      },
    ],
  },
  {
    id: 'africa',
    titleKey: 'maps.sectionAfrica',
    cards: [
      {
        id: 'africa',
        previewBaseMap: 'africa',
        nameKey: 'maps.africaName',
        metaKey: 'maps.africaMeta',
        descriptionKey: 'maps.africaDescription',
        actionKey: 'maps.openAfrica',
        previewAriaKey: 'maps.previewAfricaAria',
      },
      {
        id: 'south_africa',
        previewBaseMap: 'south_africa',
        nameKey: 'maps.southAfricaName',
        metaKey: 'maps.southAfricaMeta',
        descriptionKey: 'maps.southAfricaDescription',
        actionKey: 'maps.openSouthAfrica',
        previewAriaKey: 'maps.previewSouthAfricaAria',
      },
    ],
  },
  {
    id: 'asia',
    titleKey: 'maps.sectionAsia',
    cards: [
      {
        id: 'asia',
        previewBaseMap: 'asia',
        nameKey: 'maps.asiaName',
        metaKey: 'maps.asiaMeta',
        descriptionKey: 'maps.asiaDescription',
        actionKey: 'maps.openAsia',
        previewAriaKey: 'maps.previewAsiaAria',
      },
      {
        id: 'china',
        previewBaseMap: 'china',
        nameKey: 'maps.chinaName',
        metaKey: 'maps.chinaMeta',
        descriptionKey: 'maps.chinaDescription',
        actionKey: 'maps.openChina',
        previewAriaKey: 'maps.previewChinaAria',
      },
      {
        id: 'india',
        previewBaseMap: 'india',
        nameKey: 'maps.indiaName',
        metaKey: 'maps.indiaMeta',
        descriptionKey: 'maps.indiaDescription',
        actionKey: 'maps.openIndia',
        previewAriaKey: 'maps.previewIndiaAria',
      },
      {
        id: 'japan',
        previewBaseMap: 'japan',
        nameKey: 'maps.japanName',
        metaKey: 'maps.japanMeta',
        descriptionKey: 'maps.japanDescription',
        actionKey: 'maps.openJapan',
        previewAriaKey: 'maps.previewJapanAria',
      },
      {
        id: 'middle_east',
        previewBaseMap: 'middle_east',
        nameKey: 'maps.middleEastName',
        metaKey: 'maps.middleEastMeta',
        descriptionKey: 'maps.middleEastDescription',
        actionKey: 'maps.openMiddleEast',
        previewAriaKey: 'maps.previewMiddleEastAria',
      },
    ],
  },
  {
    id: 'europe',
    titleKey: 'maps.sectionEurope',
    cards: [
      {
        id: 'europe',
        previewBaseMap: 'europe',
        nameKey: 'maps.europeName',
        metaKey: 'maps.europeMeta',
        descriptionKey: 'maps.europeDescription',
        actionKey: 'maps.openEurope',
        previewAriaKey: 'maps.previewEuropeAria',
      },
      {
        id: 'italy',
        previewBaseMap: 'italy',
        nameKey: 'maps.italyName',
        metaKey: 'maps.italyMeta',
        descriptionKey: 'maps.italyDescription',
        actionKey: 'maps.openItaly',
        previewAriaKey: 'maps.previewItalyAria',
      },
      {
        id: 'russia',
        previewBaseMap: 'russia',
        nameKey: 'maps.russiaName',
        metaKey: 'maps.russiaMeta',
        descriptionKey: 'maps.russiaDescription',
        actionKey: 'maps.openRussia',
        previewAriaKey: 'maps.previewRussiaAria',
      },
      {
        id: 'uk',
        previewBaseMap: 'uk',
        nameKey: 'maps.ukName',
        metaKey: 'maps.ukMeta',
        descriptionKey: 'maps.ukDescription',
        actionKey: 'maps.openUk',
        previewAriaKey: 'maps.previewUkAria',
      },
    ],
  },
  {
    id: 'north_america',
    titleKey: 'maps.sectionNorthAmerica',
    cards: [
      {
        id: 'north_america',
        previewBaseMap: 'north_america',
        nameKey: 'maps.northAmericaName',
        metaKey: 'maps.northAmericaMeta',
        descriptionKey: 'maps.northAmericaDescription',
        actionKey: 'maps.openNorthAmerica',
        previewAriaKey: 'maps.previewNorthAmericaAria',
      },
      {
        id: 'canada',
        previewBaseMap: 'canada',
        nameKey: 'maps.canadaName',
        metaKey: 'maps.canadaMeta',
        descriptionKey: 'maps.canadaDescription',
        actionKey: 'maps.openCanada',
        previewAriaKey: 'maps.previewCanadaAria',
      },
      {
        id: 'caribbean',
        previewBaseMap: 'caribbean',
        nameKey: 'maps.caribbeanName',
        metaKey: 'maps.caribbeanMeta',
        descriptionKey: 'maps.caribbeanDescription',
        actionKey: 'maps.openCaribbean',
        previewAriaKey: 'maps.previewCaribbeanAria',
      },
      {
        id: 'mexico',
        previewBaseMap: 'mexico',
        nameKey: 'maps.mexicoName',
        metaKey: 'maps.mexicoMeta',
        descriptionKey: 'maps.mexicoDescription',
        actionKey: 'maps.openMexico',
        previewAriaKey: 'maps.previewMexicoAria',
      },
      {
        id: 'us_states',
        previewBaseMap: 'us_states',
        nameKey: 'maps.usName',
        metaKey: 'maps.usMeta',
        descriptionKey: 'maps.usDescription',
        actionKey: 'maps.openUsStates',
        previewAriaKey: 'maps.previewUsAria',
      },
      {
        id: 'us_canada',
        previewBaseMap: 'us_canada',
        nameKey: 'maps.usCanadaName',
        metaKey: 'maps.usCanadaMeta',
        descriptionKey: 'maps.usCanadaDescription',
        actionKey: 'maps.openUsCanada',
        previewAriaKey: 'maps.previewUsCanadaAria',
      },
      {
        id: 'us_counties',
        previewBaseMap: 'us_counties_ca',
        nameKey: 'maps.countiesName',
        metaKey: 'maps.countiesMeta',
        descriptionKey: 'maps.countiesDescription',
        actionKey: 'maps.openCounties',
        previewAriaKey: 'maps.previewCountiesAria',
      },
      {
        id: 'us_territories',
        previewBaseMap: 'us_territories_pr',
        nameKey: 'maps.territoriesName',
        metaKey: 'maps.territoriesMeta',
        descriptionKey: 'maps.territoriesDescription',
        actionKey: 'maps.openTerritories',
        previewAriaKey: 'maps.previewTerritoriesAria',
      },
    ],
  },
  {
    id: 'oceania',
    titleKey: 'maps.sectionOceania',
    cards: [
      {
        id: 'oceania',
        previewBaseMap: 'oceania',
        nameKey: 'maps.oceaniaName',
        metaKey: 'maps.oceaniaMeta',
        descriptionKey: 'maps.oceaniaDescription',
        actionKey: 'maps.openOceania',
        previewAriaKey: 'maps.previewOceaniaAria',
      },
      {
        id: 'australia',
        previewBaseMap: 'australia',
        nameKey: 'maps.australiaName',
        metaKey: 'maps.australiaMeta',
        descriptionKey: 'maps.australiaDescription',
        actionKey: 'maps.openAustralia',
        previewAriaKey: 'maps.previewAustraliaAria',
      },
    ],
  },
  {
    id: 'south_america',
    titleKey: 'maps.sectionSouthAmerica',
    cards: [
      {
        id: 'south_america',
        previewBaseMap: 'south_america',
        nameKey: 'maps.southAmericaName',
        metaKey: 'maps.southAmericaMeta',
        descriptionKey: 'maps.southAmericaDescription',
        actionKey: 'maps.openSouthAmerica',
        previewAriaKey: 'maps.previewSouthAmericaAria',
      },
      {
        id: 'argentina',
        previewBaseMap: 'argentina',
        nameKey: 'maps.argentinaName',
        metaKey: 'maps.argentinaMeta',
        descriptionKey: 'maps.argentinaDescription',
        actionKey: 'maps.openArgentina',
        previewAriaKey: 'maps.previewArgentinaAria',
      },
      {
        id: 'brazil',
        previewBaseMap: 'brazil',
        nameKey: 'maps.brazilName',
        metaKey: 'maps.brazilMeta',
        descriptionKey: 'maps.brazilDescription',
        actionKey: 'maps.openBrazil',
        previewAriaKey: 'maps.previewBrazilAria',
      },
    ],
  },
];
