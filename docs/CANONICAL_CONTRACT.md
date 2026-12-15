# Canonical Map JSON Contract (`schemaVersion: 1`)

This contract defines the shared conceptual data model exchanged between **`tesselmapper-frontend`** (React + D3-geo + TopoJSON) and **`tesselmapper-backend`** (NestJS + LLM structured-output validator + Firestore/CDN persistence).

Because the frontend and backend live in separate repositories, this contract is treated as a **versioned boundary**. Any breaking change increments `schemaVersion` and adds a pure migration step on read.

---

## 1. Design Principles

1. **Zero Geometry in the Contract:** Neither the backend nor the LLM ever transmits GeoJSON/TopoJSON coordinates. Regions are referenced exclusively by **canonical string IDs** matching the bundled TopoJSON feature `id` property.
2. **Normalized Category References:** Regions reference legend categories via `categoryId` (foreign key into `legend[]`) rather than duplicating hex colors on every country. Changing a legend color instantly repaints every region in that category in $O(1)$ lookup time.
3. **Explicit Historical / Ambiguous Modeling:** Maps support a top-level `caveat` (e.g., modern borders representing 1914 empires) and optional per-region `note` strings shown in hover tooltips and inspector panels.
4. **Separate Presentation Toggles from Data:** Visibility toggles (`showTitle`, `showSubtitle`, `showLegend`, `showCaveat`) live under `display` so users can toggle chrome without losing authored text.
5. **Deterministic Defaults:** Unlisted regions in `regions` automatically render using `display.unassignedColor` (default `#E2E8F0`) and belong to no legend category.

---

## 2. Canonical Base Map Registry (MVP)

| `baseMap` | Canonical Region ID Scheme | Canonical Count | Examples | TopoJSON Source Basis |
| :--- | :--- | :--- | :--- | :--- |
| `world` | **ISO 3166-1 alpha-3** (`^[A-Z]{3}$`) + explicit territory exceptions (`XKX` Kosovo, `TWN` Taiwan, `PSE` Palestine) normalized at build time | ~177–195 polygons (exact allowlist pinned in `world-v1` registry) | `USA`, `FRA`, `RUS`, `TUR`, `POL`, `BRA` | Natural Earth 110m (50m optional later), pre-processed so every feature `id` is ISO-3 uppercase |
| `europe` | **ISO 3166-1 alpha-3** for the 51-country Europe bucket plus `CYP`, `TUR`, `ARM`, `AZE`, `GEO`, and `KAZ` | 57 (Europe bucket plus Cyprus, Turkey, the Caucasus, and Kazakhstan; 60 when the UK is split into four nations; Russia and Kazakhstan are cropped at 60°E) | `FRA`, `DEU`, `GBR`, `TUR`, `KAZ`, `CYP` | `world-50m-iso3.json`, filtered to European region IDs and fitted to a Europe lon/lat frame |
| `us_states` | **USPS / ISO 3166-2 US 2-letter code** (`^[A-Z]{2}$`) | 50 states (55 with `includeUsTerritories`: adds `AS`, `GU`, `MP`, `PR`, `VI`) | `CA`, `TX`, `NY`, `FL`, `PR` | States: US Census Cartographic Boundary (`us-atlas` `states-10m.json`), filtered to the 50 states and pre-processed with `id: "CA"`. Territories: `world-50m-iso3.json` features drawn in bottom inset boxes |

> **Why USPS codes over raw FIPS strings for `us_states`?** LLMs have near-100% accuracy on USPS 2-letter state codes (`NY`, `FL`, `CA`) and occasionally confuse leading-zero FIPS codes (`06` vs `6`). The backend uses USPS codes as the canonical key and maintains a deterministic FIPS-to-USPS normalizer during LLM sanitization.

---

## 3. Canonical JSON Structure (`CanonicalMapDocument`)

```json
{
  "schemaVersion": 1,
  "baseMap": "world",
  "projection": "naturalEarth1",
  "title": "Legality of Alcohol by Country (1914)",
  "subtitle": "National prohibition and major wartime restrictions at the outbreak of WWI",
  "caveat": "Displayed on modern national borders. In 1914, many territories shown belonged to the Russian, Ottoman, Austro-Hungarian, German, or European colonial empires; hover over regions for historical context.",
  "display": {
    "backgroundColor": "#F8FAFC",
    "unassignedColor": "#E2E8F0",
    "borderColor": "#FFFFFF",
    "borderWidth": 0.5,
    "showTitle": true,
    "showSubtitle": true,
    "showLegend": true,
    "showCaveat": true,
    "showCountryNames": false,
    "legendPosition": "bottom-left"
  },
  "legend": [
    {
      "id": "cat_prohibited",
      "label": "Nationwide Prohibition / Wartime Ban",
      "color": "#B91C1C",
      "description": "General ban on sale or production of spirits/alcohol in 1914"
    },
    {
      "id": "cat_restricted",
      "label": "Heavy Restrictions / Sub-national Prohibition",
      "color": "#F59E0B",
      "description": "Strict state monopoly, partial dry states, or religious restrictions"
    },
    {
      "id": "cat_legal",
      "label": "Generally Legal (Regulated)",
      "color": "#2563EB",
      "description": "Alcohol production and sale broadly legal under licensing or taxation"
    },
    {
      "id": "cat_no_data",
      "label": "Uncertain / Colonial Mixed Jurisdiction",
      "color": "#94A3B8",
      "description": "Varied local/colonial ordinances without uniform national law"
    }
  ],
  "regions": {
    "RUS": {
      "categoryId": "cat_prohibited",
      "note": "Russian Empire enacted a wartime ban on vodka/spirits sales in July 1914 at mobilization."
    },
    "UKR": {
      "categoryId": "cat_prohibited",
      "note": "Part of the Russian Empire in 1914 (western Galicia under Austria-Hungary); subject to the July 1914 imperial spirits ban."
    },
    "POL": {
      "categoryId": "cat_prohibited",
      "note": "Partitioned in 1914 among the Russian, German, and Austro-Hungarian Empires; Congress Poland fell under the Russian wartime ban."
    },
    "USA": {
      "categoryId": "cat_restricted",
      "note": "Federal Prohibition (18th Amendment) did not take effect until 1920, though roughly a dozen US states were already dry by 1914."
    },
    "ISL": {
      "categoryId": "cat_prohibited",
      "note": "Iceland passed prohibition in 1908; import ban took effect in 1912 and full sales ban began Jan 1, 1915."
    },
    "TUR": {
      "categoryId": "cat_restricted",
      "note": "Core of the Ottoman Empire in 1914; Islamic restrictions applied alongside licensed production/sale largely among non-Muslim communities."
    },
    "FRA": {
      "categoryId": "cat_legal",
      "note": "Wine, beer, and most spirits were legal; absinthe sales were restricted in August 1914 and banned in 1915."
    }
  },
  "aiMetadata": {
    "prompt": "Map the legality of alcohol by country in 1914",
    "model": "gpt-4.1-mini",
    "generatedAt": "2026-12-11T22:30:00.000Z",
    "confidence": "medium",
    "droppedRegionCount": 0
  }
}
```

`aiMetadata.model` / `modelVersion` describe the classification model that generated the region
assignments. `aiMetadata.researchModel` is optional: it records the stronger planning model when a
research-heavy prompt upgraded the plan, while every region still comes from the classification model.



---

## 4. Field-by-Field Specification & Validation Rules

| Field | Type | Required | Constraints |
| :--- | :--- | :--- | :--- |
| `schemaVersion` | `1` (literal integer) | Yes | Must equal `1` for MVP |
| `baseMap` | `"world" \| "us_states" \| "europe"` | Yes | Enum validated against pinned map registry |
| `projection` | `"naturalEarth1" \| "mercator" \| "equalEarth" \| "albersUsa"` | Yes | `naturalEarth1` default for world and Europe maps; `albersUsa` for the 50-state map (Alaska/Hawaii insets) |
| `title` | `string` | Yes | `1..120` chars, trimmed plain text (no raw HTML) |
| `subtitle` | `string \| null` | No | `0..200` chars |
| `caveat` | `string \| null` | No | `0..500` chars; populated for historical, disputed, or estimated prompts |
| `display.backgroundColor` | `#RRGGBB` | Yes | Uppercase 6-digit hex |
| `display.unassignedColor` | `#RRGGBB` | Yes | Uppercase 6-digit hex |
| `display.borderColor` | `#RRGGBB` | Yes | Uppercase 6-digit hex |
| `display.borderWidth` | `number` | Yes | `0..3` (SVG user units) |
| `display.showTitle` / `showSubtitle` / `showLegend` / `showCaveat` | `boolean` | Yes | Controls canvas & export rendering |
| `display.showCountryNames` | `boolean` | No (default `false`) | Collision-aware region name labels on the canvas and in exports |
| `display.legendPosition` | `"bottom-left" \| "bottom-right" \| "top-left" \| "top-right" \| "bottom-center"` | Yes | Anchor for legend card in canvas & export |
| `legend` | `LegendCategory[]` | Yes | `1..12` categories from AI; up to `24` during manual editing |
| `legend[].id` | `string` | Yes | `^[a-z0-9_-]{1,40}$`, unique within `legend[]` |
| `legend[].label` | `string` | Yes | `1..80` chars |
| `legend[].color` | `#RRGGBB` | Yes | Valid 6-digit hex; normalized uppercase |
| `legend[].description` | `string \| null` | No | `0..240` chars |
| `regions` | `Record<RegionId, RegionAssignment>` | Yes | Keys must exist in the canonical allowlist for `baseMap` |
| `regions[id].categoryId` | `string` | Yes | Must reference an existing `legend[].id` |
| `regions[id].note` | `string \| null` | No | `0..300` chars; shown on hover / inspector |
| `aiMetadata` | `object \| null` | No | Present when map originated from AI (`prompt`, `model`, `generatedAt`, `confidence`, `droppedRegionCount`) |

---

## 5. LLM Wire Output vs. Canonical Map Document

To maximize LLM JSON-Schema compliance and minimize token overhead, the LLM emits a **tight array-based generation payload** (`AiMapGenerationPayload`), which NestJS deterministically upgrades into a full `CanonicalMapDocument`:

- **LLM outputs:** `title`, `subtitle`, `caveat`, `confidence`, `legend[]` (`id`, `label`, `color`, `description`), and `regions[]` (array of `{ regionId, categoryId, note }` — arrays work far more reliably than arbitrary dynamic object keys with JSON Schema Structured Outputs).
- **NestJS validates & upgrades:**
  1. Verifies every `legend[].color` matches `^#[0-9A-Fa-f]{6}$` (replaces malformed colors from a curated colorblind-safe fallback palette).
  2. Builds a `Set` of valid `legend[].id` values.
  3. Iterates `regions[]`: normalizes `regionId` (trim, uppercase, optional FIPS→USPS or ISO-2→ISO-3 synonym fallback), drops any ID outside the pinned `baseMap` allowlist, drops any entry referencing an unknown `categoryId`, deduplicates by `regionId`, and strips HTML/control chars from `note`.
  4. Converts `regions[]` into `Record<RegionId, RegionAssignment>` for $O(1)$ client lookup.
  5. Attaches `schemaVersion: 1`, canonical `projection`, default `display` styling, and `aiMetadata` (including `droppedRegionCount` for telemetry).

---

## 6. Envelope Types (Firestore vs. CDN Public Snapshot)

- **Saved Map (`SavedMapRecord` in Firestore):** Wraps `mapData: CanonicalMapDocument` alongside `{ id, ownerId, createdAt, updatedAt, isPublic, publicSlug, publicVersion, publishedAt }`.
- **Public Snapshot (`PublicMapSnapshot` on R2/CDN):** Contains `{ slug, version, publishedAt, authorDisplayName?, mapData: CanonicalMapDocument }` — strips `ownerId`, internal IDs, emails, and billing state.

---

## 7. Local Map File Export/Import (`.tesselmapper.json`)

Separate from this API/document contract, the editor can save a map as a compact local file and import it later. This is a client-side interchange format; it is never sent to the backend and does not change `schemaVersion`.

- The file always includes the map type (`m`: `world`, `us_states`, or `europe`) plus authored content: title/subtitle/caveat, non-default display settings (colors/toggles/legend position), legend entries (`label`, `color`, optional `description`), and region assignments (`categoryId` by legend index, optional `note`).
- Defaults, geometry, category IDs, and AI metadata are omitted. The importer expands defaults, regenerates category IDs, remaps regions, sanitizes/clamps text and colors, and enforces the correct projection.
- An editor rejects a file for a different map type before changing any state. The gallery accepts any type and opens that map's editor.

Full key-by-key reference: [`MAP_FILE_FORMAT.md`](./MAP_FILE_FORMAT.md).
