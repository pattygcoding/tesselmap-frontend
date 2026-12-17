/**
 * Norway's 15 counties (fylker) as re-established on 1 January 2024, dissolved from
 * Natural Earth's pre-2018 county layer. Region ids follow the official Norwegian county
 * numbers in ISO 3166-2 form (NO-03 Oslo, NO-31 Østfold … NO-56 Finnmark); ISO 3166-2:NO
 * still lists the 2020–2023 counties (NO-30 Viken, NO-38 Vestfold og Telemark, NO-54
 * Troms og Finnmark) because it has not been updated for the 2024 split.
 */
export const NORWAY_REGION_COUNT = 15;

/** Covers mainland Norway; Jan Mayen (filed inside Nordland by Natural Earth) is clipped out. */
export const NORWAY_MAP_FRAME = { west: 4.2, south: 57.6, east: 31.6, north: 71.5 } as const;
