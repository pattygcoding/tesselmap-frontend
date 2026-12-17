/**
 * Ukraine's 27 regions — 24 oblasts, the Autonomous Republic of Crimea, and the cities of
 * Kyiv and Sevastopol — shipped by Natural Earth (ISO 3166-2 codes UA-05 Vinnytsia … UA-77
 * Chernivtsi; Kyiv city is UA-30 and Kyiv Oblast is UA-32). Natural Earth files Crimea
 * (UA-43) and Sevastopol (UA-40) under Russia; the build selects every UA-* region by its
 * ISO 3166-2 code, so the map shows Ukraine at its internationally recognized borders
 * (matching the Russia map, which excludes Crimea and Sevastopol as UA-43/UA-40).
 */
export const UKRAINE_REGION_COUNT = 27;

/** Covers the whole of Ukraine, from Zakarpattia in the west to Luhansk in the east, including Crimea. */
export const UKRAINE_MAP_FRAME = { west: 21.7, south: 44.0, east: 40.6, north: 52.7 } as const;
