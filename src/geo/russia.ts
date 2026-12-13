/**
 * Russia's 83 internationally recognized federal subjects: 46 oblasts, 21 republics,
 * 9 krais, 4 autonomous okrugs, 2 federal cities, and the Jewish Autonomous Oblast.
 * Crimea and Sevastopol are excluded (internationally recognized as Ukraine).
 */
export const RUSSIA_REGION_COUNT = 83;

/**
 * Rotation that centers the map near the 100°E meridian so Chukotka's antimeridian
 * span stays on one canvas instead of splitting across the edges.
 */
export const RUSSIA_MAP_ROTATION = [-100, 0] as const;
