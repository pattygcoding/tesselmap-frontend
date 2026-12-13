export type BaseMapId = 'world' | 'us_states' | 'europe';

export type ProjectionId = 'naturalEarth1' | 'equalEarth' | 'mercator' | 'albersUsa';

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
  /** Draw the five inhabited US territories as inset boxes below the 50 states. */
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
}

export interface MicrostateSpec {
  iso3: string;
  name: string;
  lon: number;
  lat: number;
  regionGroup: 'Europe' | 'Caribbean' | 'Asia & Middle East' | 'Africa & Indian Ocean' | 'Pacific';
}
