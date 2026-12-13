import type { MessageKey } from '../i18n';

/** Six inhabited-continent buckets used by the world editor bulk-color controls. */
export type ContinentId =
  | 'africa'
  | 'asia'
  | 'europe'
  | 'north-america'
  | 'oceania'
  | 'south-america';

export interface ContinentOption {
  id: ContinentId;
  labelKey: MessageKey;
}

export const CONTINENTS: readonly ContinentOption[] = [
  { id: 'africa', labelKey: 'editor.continents.africa' },
  { id: 'asia', labelKey: 'editor.continents.asia' },
  { id: 'europe', labelKey: 'editor.continents.europe' },
  { id: 'north-america', labelKey: 'editor.continents.northAmerica' },
  { id: 'oceania', labelKey: 'editor.continents.oceania' },
  { id: 'south-america', labelKey: 'editor.continents.southAmerica' },
];

/**
 * Canonical ISO-3 region ID groups. Covers every country and microstate in the bundled
 * world topology. Derived from the ISO 3166 regional-codes dataset
 * (github.com/lukes/ISO-3166-Countries-with-Regional-Codes): the Americas split follows
 * the UN South America sub-region, so Central America and the Caribbean count as North
 * America. Kosovo (XKX) is assigned to Europe manually; Taiwan (TWN) is assigned to Asia
 * because the source leaves its region field blank.
 */
const REGION_IDS_BY_CONTINENT: Record<ContinentId, readonly string[]> = {
  'africa': [
    'AGO', 'BDI', 'BEN', 'BFA', 'BWA', 'CAF', 'CIV', 'CMR',
    'COD', 'COG', 'COM', 'CPV', 'DJI', 'DZA', 'EGY', 'ERI',
    'ESH', 'ETH', 'GAB', 'GHA', 'GIN', 'GMB', 'GNB', 'GNQ',
    'KEN', 'LBR', 'LBY', 'LSO', 'MAR', 'MDG', 'MLI', 'MOZ',
    'MRT', 'MUS', 'MWI', 'MYT', 'NAM', 'NER', 'NGA', 'RWA',
    'REU', 'SDN', 'SEN', 'SLE', 'SOM', 'SSD', 'STP', 'SWZ',
    'SYC', 'TCD',
    'TGO', 'TUN', 'TZA', 'UGA', 'ZAF', 'ZMB', 'ZWE',
  ],
  'asia': [
    'AFG', 'ARE', 'ARM', 'AZE', 'BGD', 'BHR', 'BRN', 'BTN',
    'CHN', 'CYP', 'GEO', 'HKG', 'IDN', 'IND', 'IRN', 'IRQ',
    'ISR', 'JOR', 'JPN', 'KAZ', 'KGZ', 'KHM', 'KOR', 'KWT',
    'LAO', 'LBN', 'LKA', 'MAC', 'MDV', 'MMR', 'MNG', 'MYS',
    'NPL', 'OMN', 'PAK', 'PHL', 'PRK', 'PSE', 'QAT', 'SAU',
    'SGP', 'SYR', 'THA', 'TJK', 'TKM', 'TLS', 'TUR', 'TWN',
    'UZB', 'VNM', 'YEM',
  ],
  'europe': [
    'ALA', 'ALB', 'AND', 'AUT', 'BEL', 'BGR', 'BIH', 'BLR',
    'CHE', 'CZE', 'DEU', 'DNK', 'ESP', 'EST', 'FIN', 'FRA',
    'FRO', 'GBR', 'GGY', 'GIB', 'GRC', 'HRV', 'HUN', 'IMN',
    'IRL', 'ISL', 'ITA', 'JEY', 'LIE', 'LTU', 'LUX', 'LVA',
    'MCO', 'MDA', 'MKD', 'MLT', 'MNE', 'NLD', 'NOR', 'POL',
    'PRT', 'ROU', 'RUS', 'SMR', 'SRB', 'SVK', 'SVN', 'SWE',
    'UKR', 'VAT', 'XKX',
  ],
  'north-america': [
    'ABW', 'AIA', 'ATG', 'BES', 'BHS', 'BLM', 'BLZ', 'BMU',
    'BRB', 'CAN', 'CRI', 'CUB', 'CUW', 'CYM', 'DMA', 'DOM',
    'GLP', 'GRD', 'GRL', 'GTM', 'HND', 'HTI', 'JAM', 'KNA',
    'LCA', 'MAF', 'MEX', 'MSR', 'MTQ', 'NIC', 'PAN', 'PRI',
    'SLV', 'SPM', 'SXM', 'TCA', 'TTO', 'USA', 'VCT', 'VGB',
    'VIR',
  ],
  'oceania': [
    'ASM', 'AUS', 'COK', 'FJI', 'FSM', 'GUM', 'KIR', 'MHL',
    'MNP', 'NCL', 'NFK', 'NIU', 'NRU', 'NZL', 'PLW', 'PNG',
    'PYF', 'SLB', 'TON', 'TUV', 'VUT', 'WLF', 'WSM',
  ],
  'south-america': [
    'ARG', 'BOL', 'BRA', 'CHL', 'COL', 'ECU', 'FLK', 'GUF',
    'GUY', 'PER', 'PRY', 'SUR', 'URY', 'VEN',
  ],
};

export const CONTINENT_BY_ISO3: ReadonlyMap<string, ContinentId> = new Map(
  CONTINENTS.flatMap(({ id }) =>
    REGION_IDS_BY_CONTINENT[id].map((regionId) => [regionId, id] as const),
  ),
);

export function continentForIso3(iso3: string): ContinentId | null {
  return CONTINENT_BY_ISO3.get(iso3.toUpperCase()) ?? null;
}

const CONTINENT_BY_MICROSTATE_GROUP: Readonly<Record<string, ContinentId>> = {
  Europe: 'europe',
  'Asia & Middle East': 'asia',
  'Africa & Indian Ocean': 'africa',
  Caribbean: 'north-america',
  Pacific: 'oceania',
};

export function continentForMicrostateGroup(group: string | undefined): ContinentId | null {
  return group ? (CONTINENT_BY_MICROSTATE_GROUP[group] ?? null) : null;
}
