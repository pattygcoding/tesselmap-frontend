import type { MessageKey } from '@/i18n';
import type { BaseMapId } from './contract/mapContract';

/** Stable identifiers for every card on the map gallery. */
export type GalleryCardId =
  | 'world'
  | 'africa'
  | 'egypt'
  | 'south_africa'
  | 'asia'
  | 'bangladesh'
  | 'china'
  | 'india'
  | 'indonesia'
  | 'japan'
  | 'kyrgyzstan'
  | 'middle_east'
  | 'north_korea'
  | 'pakistan'
  | 'south_korea'
  | 'turkey'
  | 'europe'
  | 'france'
  | 'germany'
  | 'italy'
  | 'netherlands'
  | 'norway'
  | 'poland'
  | 'russia'
  | 'spain'
  | 'sweden'
  | 'uk'
  | 'ukraine'
  | 'north_america'
  | 'bahamas'
  | 'canada'
  | 'caribbean'
  | 'mexico'
  | 'us_states'
  | 'us_history'
  | 'us_canada'
  | 'us_counties'
  | 'us_territories'
  | 'oceania'
  | 'australia'
  | 'new_zealand'
  | 'south_america'
  | 'argentina'
  | 'brazil'
  | 'chile'
  | 'colombia';

export interface GalleryCardDefinition {
  id: GalleryCardId;
  /** Base map drawn in the card preview. */
  previewBaseMap: BaseMapId;
  nameKey: MessageKey;
  /** ISO 3166-1 alpha-2 flag for single-country maps; omit for regional/global maps. */
  flagCode?: string;
  /** Part of the gallery's Historical maps filter category. */
  historical?: boolean;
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
        descriptionKey: 'maps.africaDescription',
        actionKey: 'maps.openAfrica',
        previewAriaKey: 'maps.previewAfricaAria',
      },
      {
        id: 'egypt',
        previewBaseMap: 'egypt',
        flagCode: 'eg',
        nameKey: 'maps.egyptName',
        descriptionKey: 'maps.egyptDescription',
        actionKey: 'maps.openEgypt',
        previewAriaKey: 'maps.previewEgyptAria',
      },
      {
        id: 'south_africa',
        previewBaseMap: 'south_africa',
        flagCode: 'za',
        nameKey: 'maps.southAfricaName',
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
        descriptionKey: 'maps.asiaDescription',
        actionKey: 'maps.openAsia',
        previewAriaKey: 'maps.previewAsiaAria',
      },
      {
        id: 'bangladesh',
        previewBaseMap: 'bangladesh',
        flagCode: 'bd',
        nameKey: 'maps.bangladeshName',
        descriptionKey: 'maps.bangladeshDescription',
        actionKey: 'maps.openBangladesh',
        previewAriaKey: 'maps.previewBangladeshAria',
      },
      {
        id: 'china',
        previewBaseMap: 'china',
        flagCode: 'cn',
        nameKey: 'maps.chinaName',
        descriptionKey: 'maps.chinaDescription',
        actionKey: 'maps.openChina',
        previewAriaKey: 'maps.previewChinaAria',
      },
      {
        id: 'india',
        previewBaseMap: 'india',
        flagCode: 'in',
        nameKey: 'maps.indiaName',
        descriptionKey: 'maps.indiaDescription',
        actionKey: 'maps.openIndia',
        previewAriaKey: 'maps.previewIndiaAria',
      },
      {
        id: 'indonesia',
        previewBaseMap: 'indonesia',
        flagCode: 'id',
        nameKey: 'maps.indonesiaName',
        descriptionKey: 'maps.indonesiaDescription',
        actionKey: 'maps.openIndonesia',
        previewAriaKey: 'maps.previewIndonesiaAria',
      },
      {
        id: 'japan',
        previewBaseMap: 'japan',
        flagCode: 'jp',
        nameKey: 'maps.japanName',
        descriptionKey: 'maps.japanDescription',
        actionKey: 'maps.openJapan',
        previewAriaKey: 'maps.previewJapanAria',
      },
      {
        id: 'kyrgyzstan',
        previewBaseMap: 'kyrgyzstan',
        flagCode: 'kg',
        nameKey: 'maps.kyrgyzstanName',
        descriptionKey: 'maps.kyrgyzstanDescription',
        actionKey: 'maps.openKyrgyzstan',
        previewAriaKey: 'maps.previewKyrgyzstanAria',
      },
      {
        id: 'middle_east',
        previewBaseMap: 'middle_east',
        nameKey: 'maps.middleEastName',
        descriptionKey: 'maps.middleEastDescription',
        actionKey: 'maps.openMiddleEast',
        previewAriaKey: 'maps.previewMiddleEastAria',
      },
      {
        id: 'north_korea',
        previewBaseMap: 'north_korea',
        flagCode: 'kp',
        nameKey: 'maps.northKoreaName',
        descriptionKey: 'maps.northKoreaDescription',
        actionKey: 'maps.openNorthKorea',
        previewAriaKey: 'maps.previewNorthKoreaAria',
      },
      {
        id: 'pakistan',
        previewBaseMap: 'pakistan',
        flagCode: 'pk',
        nameKey: 'maps.pakistanName',
        descriptionKey: 'maps.pakistanDescription',
        actionKey: 'maps.openPakistan',
        previewAriaKey: 'maps.previewPakistanAria',
      },
      {
        id: 'south_korea',
        previewBaseMap: 'south_korea',
        flagCode: 'kr',
        nameKey: 'maps.southKoreaName',
        descriptionKey: 'maps.southKoreaDescription',
        actionKey: 'maps.openSouthKorea',
        previewAriaKey: 'maps.previewSouthKoreaAria',
      },
      {
        id: 'turkey',
        previewBaseMap: 'turkey',
        flagCode: 'tr',
        nameKey: 'maps.turkeyName',
        descriptionKey: 'maps.turkeyDescription',
        actionKey: 'maps.openTurkey',
        previewAriaKey: 'maps.previewTurkeyAria',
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
        descriptionKey: 'maps.europeDescription',
        actionKey: 'maps.openEurope',
        previewAriaKey: 'maps.previewEuropeAria',
      },
      {
        id: 'france',
        previewBaseMap: 'france',
        flagCode: 'fr',
        nameKey: 'maps.franceName',
        descriptionKey: 'maps.franceDescription',
        actionKey: 'maps.openFrance',
        previewAriaKey: 'maps.previewFranceAria',
      },
      {
        id: 'germany',
        previewBaseMap: 'germany',
        flagCode: 'de',
        nameKey: 'maps.germanyName',
        descriptionKey: 'maps.germanyDescription',
        actionKey: 'maps.openGermany',
        previewAriaKey: 'maps.previewGermanyAria',
      },
      {
        id: 'italy',
        previewBaseMap: 'italy',
        flagCode: 'it',
        nameKey: 'maps.italyName',
        descriptionKey: 'maps.italyDescription',
        actionKey: 'maps.openItaly',
        previewAriaKey: 'maps.previewItalyAria',
      },
      {
        id: 'netherlands',
        previewBaseMap: 'netherlands',
        flagCode: 'nl',
        nameKey: 'maps.netherlandsName',
        descriptionKey: 'maps.netherlandsDescription',
        actionKey: 'maps.openNetherlands',
        previewAriaKey: 'maps.previewNetherlandsAria',
      },
      {
        id: 'norway',
        previewBaseMap: 'norway',
        flagCode: 'no',
        nameKey: 'maps.norwayName',
        descriptionKey: 'maps.norwayDescription',
        actionKey: 'maps.openNorway',
        previewAriaKey: 'maps.previewNorwayAria',
      },
      {
        id: 'poland',
        previewBaseMap: 'poland',
        flagCode: 'pl',
        nameKey: 'maps.polandName',
        descriptionKey: 'maps.polandDescription',
        actionKey: 'maps.openPoland',
        previewAriaKey: 'maps.previewPolandAria',
      },
      {
        id: 'russia',
        previewBaseMap: 'russia',
        flagCode: 'ru',
        nameKey: 'maps.russiaName',
        descriptionKey: 'maps.russiaDescription',
        actionKey: 'maps.openRussia',
        previewAriaKey: 'maps.previewRussiaAria',
      },
      {
        id: 'spain',
        previewBaseMap: 'spain',
        flagCode: 'es',
        nameKey: 'maps.spainName',
        descriptionKey: 'maps.spainDescription',
        actionKey: 'maps.openSpain',
        previewAriaKey: 'maps.previewSpainAria',
      },
      {
        id: 'sweden',
        previewBaseMap: 'sweden',
        flagCode: 'se',
        nameKey: 'maps.swedenName',
        descriptionKey: 'maps.swedenDescription',
        actionKey: 'maps.openSweden',
        previewAriaKey: 'maps.previewSwedenAria',
      },
      {
        id: 'uk',
        previewBaseMap: 'uk',
        flagCode: 'gb',
        nameKey: 'maps.ukName',
        descriptionKey: 'maps.ukDescription',
        actionKey: 'maps.openUk',
        previewAriaKey: 'maps.previewUkAria',
      },
      {
        id: 'ukraine',
        previewBaseMap: 'ukraine',
        flagCode: 'ua',
        nameKey: 'maps.ukraineName',
        descriptionKey: 'maps.ukraineDescription',
        actionKey: 'maps.openUkraine',
        previewAriaKey: 'maps.previewUkraineAria',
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
        descriptionKey: 'maps.northAmericaDescription',
        actionKey: 'maps.openNorthAmerica',
        previewAriaKey: 'maps.previewNorthAmericaAria',
      },
      {
        id: 'bahamas',
        previewBaseMap: 'bahamas',
        flagCode: 'bs',
        nameKey: 'maps.bahamasName',
        descriptionKey: 'maps.bahamasDescription',
        actionKey: 'maps.openBahamas',
        previewAriaKey: 'maps.previewBahamasAria',
      },
      {
        id: 'canada',
        previewBaseMap: 'canada',
        flagCode: 'ca',
        nameKey: 'maps.canadaName',
        descriptionKey: 'maps.canadaDescription',
        actionKey: 'maps.openCanada',
        previewAriaKey: 'maps.previewCanadaAria',
      },
      {
        id: 'caribbean',
        previewBaseMap: 'caribbean',
        nameKey: 'maps.caribbeanName',
        descriptionKey: 'maps.caribbeanDescription',
        actionKey: 'maps.openCaribbean',
        previewAriaKey: 'maps.previewCaribbeanAria',
      },
      {
        id: 'mexico',
        previewBaseMap: 'mexico',
        flagCode: 'mx',
        nameKey: 'maps.mexicoName',
        descriptionKey: 'maps.mexicoDescription',
        actionKey: 'maps.openMexico',
        previewAriaKey: 'maps.previewMexicoAria',
      },
      {
        id: 'us_states',
        previewBaseMap: 'us_states',
        flagCode: 'us',
        nameKey: 'maps.usName',
        descriptionKey: 'maps.usDescription',
        actionKey: 'maps.openUsStates',
        previewAriaKey: 'maps.previewUsAria',
      },
      {
        id: 'us_history',
        previewBaseMap: 'us_history',
        flagCode: 'us',
        historical: true,
        nameKey: 'maps.usHistoryName',
        descriptionKey: 'maps.usHistoryDescription',
        actionKey: 'maps.openUsHistory',
        previewAriaKey: 'maps.previewUsHistoryAria',
      },
      {
        id: 'us_canada',
        previewBaseMap: 'us_canada',
        nameKey: 'maps.usCanadaName',
        descriptionKey: 'maps.usCanadaDescription',
        actionKey: 'maps.openUsCanada',
        previewAriaKey: 'maps.previewUsCanadaAria',
      },
      {
        id: 'us_counties',
        previewBaseMap: 'us_counties_ca',
        flagCode: 'us',
        nameKey: 'maps.countiesName',
        descriptionKey: 'maps.countiesDescription',
        actionKey: 'maps.openCounties',
        previewAriaKey: 'maps.previewCountiesAria',
      },
      {
        id: 'us_territories',
        previewBaseMap: 'us_territories_pr',
        flagCode: 'us',
        nameKey: 'maps.territoriesName',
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
        descriptionKey: 'maps.oceaniaDescription',
        actionKey: 'maps.openOceania',
        previewAriaKey: 'maps.previewOceaniaAria',
      },
      {
        id: 'australia',
        previewBaseMap: 'australia',
        flagCode: 'au',
        nameKey: 'maps.australiaName',
        descriptionKey: 'maps.australiaDescription',
        actionKey: 'maps.openAustralia',
        previewAriaKey: 'maps.previewAustraliaAria',
      },
      {
        id: 'new_zealand',
        previewBaseMap: 'new_zealand',
        flagCode: 'nz',
        nameKey: 'maps.newZealandName',
        descriptionKey: 'maps.newZealandDescription',
        actionKey: 'maps.openNewZealand',
        previewAriaKey: 'maps.previewNewZealandAria',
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
        descriptionKey: 'maps.southAmericaDescription',
        actionKey: 'maps.openSouthAmerica',
        previewAriaKey: 'maps.previewSouthAmericaAria',
      },
      {
        id: 'argentina',
        previewBaseMap: 'argentina',
        flagCode: 'ar',
        nameKey: 'maps.argentinaName',
        descriptionKey: 'maps.argentinaDescription',
        actionKey: 'maps.openArgentina',
        previewAriaKey: 'maps.previewArgentinaAria',
      },
      {
        id: 'brazil',
        previewBaseMap: 'brazil',
        flagCode: 'br',
        nameKey: 'maps.brazilName',
        descriptionKey: 'maps.brazilDescription',
        actionKey: 'maps.openBrazil',
        previewAriaKey: 'maps.previewBrazilAria',
      },
      {
        id: 'chile',
        previewBaseMap: 'chile',
        flagCode: 'cl',
        nameKey: 'maps.chileName',
        descriptionKey: 'maps.chileDescription',
        actionKey: 'maps.openChile',
        previewAriaKey: 'maps.previewChileAria',
      },
      {
        id: 'colombia',
        previewBaseMap: 'colombia',
        flagCode: 'co',
        nameKey: 'maps.colombiaName',
        descriptionKey: 'maps.colombiaDescription',
        actionKey: 'maps.openColombia',
        previewAriaKey: 'maps.previewColombiaAria',
      },
    ],
  },
];
