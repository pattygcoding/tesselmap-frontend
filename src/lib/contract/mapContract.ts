export type BaseMapId =
  | 'world'
  | 'us_states'
  | 'us_history'
  | 'us_counties'
  | 'us_canada'
  | 'canada'
  | 'brazil'
  | 'argentina'
  | 'china'
  | 'australia'
  | 'uk'
  | 'mexico'
  | 'india'
  | 'russia'
  | 'italy'
  | 'japan'
  | 'spain'
  | 'france'
  | 'chile'
  | 'bahamas'
  | 'bangladesh'
  | 'indonesia'
  | 'egypt'
  | 'colombia'
  | 'germany'
  | 'ukraine'
  | 'kyrgyzstan'
  | 'pakistan'
  | 'north_korea'
  | 'south_korea'
  | 'turkey'
  | 'norway'
  | 'netherlands'
  | 'sweden'
  | 'new_zealand'
  | 'poland'
  | 'south_africa'
  | 'europe'
  | 'south_america'
  | 'north_america'
  | 'caribbean'
  | 'africa'
  | 'asia'
  | 'middle_east'
  | 'oceania'
  | 'us_counties_ak'
  | 'us_counties_al'
  | 'us_counties_az'
  | 'us_counties_ar'
  | 'us_counties_ca'
  | 'us_counties_co'
  | 'us_counties_ct'
  | 'us_counties_de'
  | 'us_counties_fl'
  | 'us_counties_ga'
  | 'us_counties_hi'
  | 'us_counties_id'
  | 'us_counties_il'
  | 'us_counties_in'
  | 'us_counties_ia'
  | 'us_counties_ks'
  | 'us_counties_ky'
  | 'us_counties_la'
  | 'us_counties_me'
  | 'us_counties_md'
  | 'us_counties_ma'
  | 'us_counties_mi'
  | 'us_counties_mn'
  | 'us_counties_ms'
  | 'us_counties_mo'
  | 'us_counties_mt'
  | 'us_counties_ne'
  | 'us_counties_nv'
  | 'us_counties_nh'
  | 'us_counties_nj'
  | 'us_counties_nm'
  | 'us_counties_ny'
  | 'us_counties_nc'
  | 'us_counties_nd'
  | 'us_counties_oh'
  | 'us_counties_ok'
  | 'us_counties_or'
  | 'us_counties_pa'
  | 'us_counties_ri'
  | 'us_counties_sc'
  | 'us_counties_sd'
  | 'us_counties_tn'
  | 'us_counties_tx'
  | 'us_counties_ut'
  | 'us_counties_vt'
  | 'us_counties_va'
  | 'us_counties_wa'
  | 'us_counties_wv'
  | 'us_counties_wi'
  | 'us_counties_wy'
  | 'us_territories_pr'
  | 'us_territories_gu'
  | 'us_territories_as'
  | 'us_territories_vi'
  | 'us_territories_mp';

export type ProjectionId = 'naturalEarth1' | 'equalEarth' | 'mercator' | 'albersUsa';

/**
 * Eras of the US history map. Each era shows the states admitted to the Union by the end
 * of its year span (the thirteen original states count from 1776).
 */
export type UsHistoryEraId =
  | '1776-1783'
  | '1783-1803'
  | '1803-1818'
  | '1818-1845'
  | '1845-1848'
  | '1848-1853'
  | '1853-1861'
  | '1861-1865'
  | '1865-1867'
  | '1867-1889'
  | '1889-1912'
  | '1912-1959'
  | '1959-present';

export type LegendPosition =
  | 'bottom-left'
  | 'bottom-right'
  | 'top-left'
  | 'top-right';

export interface LegendCategory {
  id: string;
  label: string;
  color: string; // #RRGGBB uppercase
  description: string | null;
}

export interface RegionAssignment {
  categoryId: string;
  note: string | null;
}

export interface MapDisplaySettings {
  backgroundColor: string;
  unassignedColor: string;
  borderColor: string;
  borderWidth: number;
  showTitle: boolean;
  showSubtitle: boolean;
  showLegend: boolean;
  showCaveat: boolean;
  showMicrostates: boolean;
  /** Draw readable region names on the map (and in exports). */
  showCountryNames: boolean;
  /** Draw the 50 US state polygons instead of the single United States country shape. */
  showUsStates: boolean;
  /** Draw Canada's 13 provinces and territories instead of the single country shape. */
  showCanadaProvinces: boolean;
  /** Draw England, Scotland, Wales, and Northern Ireland instead of the UK shape. */
  showUkNations: boolean;
  /** Draw Australia's 6 states and 2 mainland territories instead of the country shape. */
  showAustraliaStates: boolean;
  /**
   * Draw the map type's US territory regions: the five inhabited territories as inset
   * boxes on the US states map, or the territories that existed in the selected era on the
   * US history map.
   */
  showUsTerritories: boolean;
  legendPosition: LegendPosition;
}

export interface AiMapMetadata {
  prompt: string;
  model: string;
  modelVersion: string;
  generatedAt: string;
  confidence: 'high' | 'medium' | 'low';
  scope: 'countries' | 'all_regions';
  totalCountries: number;
  completedCountries: number;
  webSearchEnabled: boolean;
  durationMs: number;
  /** Planning model when a research-heavy prompt used the stronger research model. */
  researchModel?: string;
}

export interface CanonicalMapDocument {
  schemaVersion: 1;
  baseMap: BaseMapId;
  projection: ProjectionId;
  title: string;
  subtitle: string | null;
  caveat: string | null;
  display: MapDisplaySettings;
  legend: LegendCategory[];
  regions: Record<string, RegionAssignment>;
  aiMetadata?: AiMapMetadata | null;
  /** US history map only: the era whose states are drawn and populated. */
  usHistoryEra?: UsHistoryEraId | null;
}

export interface MicrostateSpec {
  iso3: string;
  name: string;
  lon: number;
  lat: number;
  regionGroup: 'Europe' | 'Caribbean' | 'Asia & Middle East' | 'Africa & Indian Ocean' | 'Pacific';
}
