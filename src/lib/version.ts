/**
 * Release identifier rendered in the site footer.
 *
 * Format: `v<YY>.<MMDD>.<build>`
 * - `YY`    two-digit year
 * - `MMDD`  release month and day
 * - `build` incremental release number for that day
 *
 * Bump this constant with every shipped change (same convention as the Takeoff Engine footer).
 * The channel word ("alpha") is UI copy and lives in `en.json` under `app.versionLabel`.
 */
export const APP_VERSION = 'v26.1212.13';
