# TesselMapper map-file format (`.tesselmapper.json`)

TesselMapper can save a map as JSON and import it again from the gallery or any editor. The
exported file is a **compact save format**, not the full canonical API document. It stores the
authored map (map type, text, styling, legend, region assignments) and omits anything that can
be rebuilt from the map type defaults: geometry, empty values, category IDs, and derived data
such as AI run metadata.

The importer does the expansion work: it fills defaults, regenerates category IDs, remaps
region assignments, validates/normalizes colors and text, and rejects files that do not belong
in the current editor.

Source of truth: [`src/lib/mapFile.ts`](../src/lib/mapFile.ts).

---

## Shape

```json
{
  "tm": 1,
  "m": "world",
  "p": "equalEarth",
  "t": "Custom map title",
  "s": "Subtitle",
  "c": "Historical caveat",
  "d": { "bg": "#101820", "nm": true, "lp": "top-right" },
  "l": [
    ["High", "#123456", "Category description"],
    ["Low", "#ABCDEF"]
  ],
  "r": {
    "FRA": [0, "Region note"],
    "BRA": [1]
  }
}
```

| Key | Required | Meaning |
| :--- | :--- | :--- |
| `tm` | Yes | Format version magic. Currently `1`. |
| `m` | Yes | Map type: `world`, `us_states`, or `europe`. |
| `p` | No | Projection, only when it differs from the map type default. |
| `e` | No | US history map only: the era id (`1776-1783`, `1783-1803`, `1803-1818`, `1818-1845`, `1845-1848`, `1848-1853`, `1853-1861`, `1861-1865`, `1865-1867`, `1867-1889`, `1889-1912`, `1912-1959`, `1959-present`); omitted for the default `1959-present`, rejected for an unknown era. |
| `t` | No | Title, only when it differs from the default title. An explicit `""` is preserved. |
| `s` | No | Subtitle; omitted means the default, `null` means no subtitle. |
| `c` | No | Caveat; omitted means none. |
| `d` | No | Only display settings that differ from the map type defaults (short keys below). |
| `l` | No | Legend entries as `[label, color, description?]`. Omitted means the default three categories; `[]` means an explicitly empty legend. |
| `r` | No | Region assignments keyed by canonical region code. Value is `[legendIndex, note?]`. |

### Display short keys (`d`)

| Key | Field | Type |
| :--- | :--- | :--- |
| `bg` | `backgroundColor` | hex color |
| `ua` | `unassignedColor` | hex color |
| `bd` | `borderColor` | hex color |
| `bw` | `borderWidth` | number (clamped to `0..3` on import) |
| `ti` | `showTitle` | boolean |
| `su` | `showSubtitle` | boolean |
| `le` | `showLegend` | boolean |
| `cv` | `showCaveat` | boolean |
| `mi` | `showMicrostates` | boolean |
| `nm` | `showCountryNames` | boolean |
| `us` | `showUsStates` | boolean |
| `cn` | `showCanadaProvinces` | boolean |
| `gb` | `showUkNations` | boolean |
| `au` | `showAustraliaStates` | boolean |
| `tr` | `showUsTerritories` | boolean |
| `lp` | `legendPosition` | `bottom-left`, `bottom-right`, `top-left`, or `top-right` |

### Why the file is small

- Short top-level keys and display keys.
- Defaults are omitted: a fresh world map exports as `{"tm":1,"m":"world"}`.
- The default legend is omitted, saving three objects and stable IDs.
- Legend colors/labels/descriptions are arrays, not objects.
- Regions reference legend **indices**, so category UUID-like IDs are not stored. The importer
  generates `cat_1`, `cat_2`, … and remaps every region.
- Empty maps, empty notes, empty descriptions, and empty display maps are omitted.
- Geometry and AI metadata are never stored.

Title, subtitle, caveat, display colors/toggles, legend labels/colors/descriptions, and region
notes all round-trip.

---

## Import behavior

1. **Map type safety.** In an editor, a file whose `m` does not match the open map type is
   rejected before any state changes. The gallery accepts either type and routes to that map's
   editor.
2. **Defaults.** Missing title/subtitle/display/legend values come from
   `createDefaultMapDocument(m)`, so older or hand-trimmed files load with the current defaults.
3. **Legend repair.** Invalid/blank legend entries are dropped. Region indices are remapped to
   the surviving entries; assignments to dropped entries are dropped.
4. **Text hygiene.** Titles (120), subtitles (200), caveats (500), labels (80), descriptions
   (240), and notes (300) are trimmed, stripped of HTML tags/control characters, whitespace
   collapsed, and length-clamped.
5. **Color repair.** `#RGB`, `RRGGBB`, and `#RRGGBB` are accepted and normalized to uppercase
   `#RRGGBB`. Invalid legend colors fall back to the preset palette; invalid display colors keep
   the map-type default.
6. **Projection repair.** `us_states` always loads with `albersUsa`. World and Europe files
   cannot use the US composite projection.
7. **Region codes.** Codes are uppercased and must match `^[A-Z0-9-]{2,6}$` (ISO-3, USPS, or
   ISO 3166-2). The importer does not require the code to exist in the loaded geometry; unknown
   codes are harmless and simply never render.
8. **Full documents.** A full `CanonicalMapDocument` v1 (`schemaVersion: 1`, `baseMap`,
   `legend[]`, `regions`) is also accepted. Its category IDs are regenerated and remapped.
9. **Limits.** The UI refuses files larger than 2 MB. Invalid JSON, unknown versions, missing map
   types, and invalid top-level shapes get an inline error banner.

Imported maps replace the current map and its undo/redo history. Maps are session-only: nothing
about a map's colors is written to `localStorage`, and leaving an editor (for the gallery, the
landing page, or another map) resets the canvas to that map type's defaults. A file imported from a
gallery is the one exception: the editor adopts it once on open.
