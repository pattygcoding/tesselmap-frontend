# TesselMapper

[![Preview](https://img.shields.io/badge/Beta_Preview-tesselmapper.com-38BDF8)](https://tesselmapper.com)
[![Status](https://img.shields.io/badge/Phase-Architecture_%26_Planning-818CF8)](#current-status)
[![React](https://img.shields.io/badge/React-TypeScript_%2B_Vite-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![D3-geo](https://img.shields.io/badge/D3--geo-TopoJSON-F9A03C?logo=d3dotjs&logoColor=white)](https://d3js.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Paddle](https://img.shields.io/badge/Paddle-Billing-FFD836?logo=paddle&logoColor=black)](https://www.paddle.com/)
[![Infisical](https://img.shields.io/badge/Infisical-Secrets-10B981?logo=infisical&logoColor=white)](https://infisical.com/)

**TesselMapper** is a web-based AI-powered map builder (similar to MapChart) where users auto-populate a canonical world map — optionally broken up into US states, Canadian provinces, UK nations, or Australian states — using natural-language prompts (for example, *"Map the legality of alcohol by country in 1914"*), then click regions to manually refine colors, edit legend labels, attach contextual notes, and export high-resolution PNG/SVG images.

The public landing page lives at `/`; the map gallery lives at `/maps` with cards for the World Map, a United States map, a Europe map, and the other regional, country, county, and territory maps. The editors live at `/map/world`, `/map/us-states`, and `/map/europe`; maps are session-only (colored regions are never written to `localStorage`, and leaving an editor and coming back resets the map to that map type's defaults). The United States map uses an **Albers USA composite projection**, with Alaska and Hawaii inset at the bottom-left instead of stretched across a world projection; an optional territories mode adds the five inhabited territories as inset boxes below the states. The Europe map reuses the world topology, keeps the 51-country Europe bucket plus Cyprus, Turkey, the Caucasus (Armenia, Azerbaijan, Georgia), and Kazakhstan, crops Russia and Kazakhstan at 60°E, and can split the UK into England, Scotland, Wales, and Northern Ireland (57 or 60 regions). Path routing (History API) keeps deep links, reloads, and browser back/forward navigation working on static hosting; the production build copies `index.html` to `404.html` so deep links resolve to the app.

Maps can be saved as compact `.tesselmapper.json` files from the editor and imported from either the gallery or an editor. A file carries its map type, title/subtitle/caveat, display colors/toggles, legend labels/descriptions/colors, and per-region assignments/notes. The importer expands defaults and category IDs, sanitizes text/colors, and refuses a mismatched map type in an editor (the gallery accepts either and opens the right map). See [`docs/MAP_FILE_FORMAT.md`](./docs/MAP_FILE_FORMAT.md).

The world editor also supports bulk painting from the **Regions** tab: choose **Select all** or one of six continents, then apply the active legend category to the whole scope in one undoable step. Continent metadata covers every canonical world shape and microstate; when a country is broken into states, provinces, or nations, its subdivisions inherit that country's continent. See [`src/geo/continents.ts`](./src/geo/continents.ts).

This is the **public frontend repository** (`tesselmapper-frontend`). The API, LLM orchestration, and Paddle webhook backend lives in the private companion repository (`pattygcoding/tesselmapper-backend`).

---

## Current Status

- **Phase:** Interactive World Map MVP (countries, microstate callout pins, custom legend builder, PNG/SVG export).
- **Live Beta Deployment:** [`https://tesselmapper.com`](https://tesselmapper.com) (automatically built and deployed via GitHub Actions → GitHub Pages).
- **Companion Backend Repo:** `pattygcoding/tesselmapper-backend` *(private)*.

### Local Development

Secrets and public build-time config are single-sourced in the **Tesselmapper** Infisical project
(`dev` and `prod`); the default scripts inject them with `infisical run`. Run `infisical login` once
per machine, then:

```bash
npm install
npm run dev         # Vite dev server through `infisical run --env=dev` (footer badge B)
npm run typecheck   # TypeScript check
npm test            # Vitest unit suite
npm run build       # Infisical `prod` secrets + typecheck + bundle + SPA 404.html copy (badge A)
npm run build:env   # Typecheck + bundle using the env already exported (CI and `npm run build`)
npm run build:topo  # Regenerate public/topo/world-50m-iso3.json from world-atlas
```

No `.env` files are read: Vite runs with `envDir: false`, so only `VITE_*` variables already in the
process environment reach the bundle. `.env.example` is a reference inventory of keys and is never
loaded.

See [`docs/DEPLOYMENT_AND_SECRETS.md`](./docs/DEPLOYMENT_AND_SECRETS.md) for the project layout and
the GitHub Actions machine-identity setup (`INFISICAL_CLIENT_ID` / `INFISICAL_CLIENT_SECRET`).

---

## Architecture & Planning Documentation

Start here before writing any code:

| Document | Contents |
| :--- | :--- |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Complete full-stack architecture: system flows, frontend/backend design, Firestore security, viral-traffic protection, phased roadmap, risks & open questions |
| [`docs/CANONICAL_CONTRACT.md`](./docs/CANONICAL_CONTRACT.md) | Shared canonical map JSON contract (`schemaVersion: 1`), base map registry (`world`, `us_states`, `europe`), validation invariants, and the 1914 alcohol legality reference example |
| [`docs/MAP_FILE_FORMAT.md`](./docs/MAP_FILE_FORMAT.md) | Compact `.tesselmapper.json` save/export format, short display keys, default omission, and importer normalization/map-type rules |
| [`docs/DEPLOYMENT_AND_SECRETS.md`](./docs/DEPLOYMENT_AND_SECRETS.md) | Frontend hosting decision (Firebase Hosting vs. Render Static Sites vs. GitHub Pages beta), Infisical secret injection, Render backend config, and Paddle integration checklist |
| [`docs/UI_QUALITY_SPEC.md`](./docs/UI_QUALITY_SPEC.md) | Normative UI contract: banned "vibe-coded" patterns, design tokens, states, accessibility, localization, verification matrix, and the review checklist agents must satisfy |

---

## Core Product Pillars

1. **Prompt-to-Map Auto-Population** — Natural-language prompts map canonical region IDs (`ISO-3` for countries, `USPS` 2-letter codes for US states, `ISO 3166-2` for Canadian provinces, UK nations, and Australian states) to legend categories, hex colors, and per-region hover notes. The LLM never generates geometry. AI runs are hard-capped at **500 regions**: above that the Generate button is disabled (and the backend rejects the request), because classifying hundreds of tiny shapes is unreliable and expensive.
2. **Historical & Ambiguous Prompt Support** — Built-in map-level `caveat` banner + per-region `note` metadata explain modern-border vs. historical-entity mismatches (e.g., 1914 Russian/Ottoman/Austro-Hungarian Empires mapped onto modern ISO-3 borders) without hallucinating invalid region IDs.
3. **Hybrid Click-to-Paint Manual Editing** — Instant local click/drag painting, legend CRUD, title/subtitle/caveat toggles, and command-based undo/redo with zero server round-trips during painting. Legend colors and canvas colors (background, unassigned areas, borders) use the same in-app gradient picker (saturation/brightness field + hue strip + hex entry) with a "recent colors" row persisted in `localStorage`. An optional **Show country names** layer labels regions with collision-aware placement: names stay a constant screen size, split apart as the map zooms, skip overlapping regions, and carry into PNG/SVG exports. Optional **Break up countries** modes replace the United States (50 states, `us-states-10m-usps.json`), Canada (13 provinces and territories), the United Kingdom (4 nations), and/or Australia (8 states and territories) with their own paintable shapes from `subdivisions-50m-iso3166.json`, and the AI classifies each part separately. The United States map can also append the five inhabited territories (Puerto Rico, Guam, American Samoa, U.S. Virgin Islands, Northern Mariana Islands) as inset boxes below the states.
4. **Tiered High-Resolution Export** — Client-side SVG serialization and high-DPI PNG rasterization (`2x`/`3x`) with a subtle `made with tesselmapper.com` watermark on the Free tier and watermark-free PNG + clean SVG on Pro.
5. **Viral-Traffic-Safe Public Sharing** — Published maps are written as immutable versioned JSON snapshots to CDN-backed object storage (Cloudflare R2 / Firebase Storage + CDN) so viral Reddit/social spikes never hit Firestore.

---

## Planned Tech Stack

- **Frontend (`tesselmapper-frontend`):** React, TypeScript, Vite, D3-geo, `topojson-client`, Zustand (+ Zundo/custom history ring), Tailwind CSS
- **Backend (`tesselmapper-backend`):** NestJS, TypeScript, strict `class-validator` / Zod pipelines, Firebase Admin SDK
- **Auth & Persistence:** Firebase Authentication (Email/Google) + Cloud Firestore
- **Secrets:** Infisical (CLI for local dev; native Infisical Render integration / Machine Identity in production)
- **Billing:** Paddle Billing (Merchant of Record — Pro subscriptions and/or one-time AI credit packs via verified webhooks)
- **Hosting:** Render Web Service for `tesselmapper-backend`; GitHub Pages (`tesselmapper.com`) for pre-alpha placeholder, transitioning to Firebase Hosting (recommended) or Cloudflare Pages / Render Static Sites for production

---

## Roadmap Summary

1. **Phase 1 — Core Map Canvas + LLM Auto-Population:** Bundled TopoJSON (`world`, `us_states`, `europe`), D3-geo canvas with zoom/pan/tooltips, NestJS `AiModule` with strict JSON schema validation + canonical region allowlist enforcement.
2. **Phase 2 — Manual Editing, Export, Auth & Firestore Persistence:** Click/drag painting, legend editor, undo/redo, PNG/SVG export, Firebase Auth login, save/load/delete user maps in Firestore.
3. **Phase 3 — Paddle Billing, Watermarking & Viral-Safe Public Sharing:** Paddle checkout overlay + verified idempotent webhooks, credit ledger & Pro entitlements, conditional watermark enforcement, immutable CDN-hosted public map snapshots at `/m/:slug`.

---

## Deploying the Beta Placeholder

Pushes to `main` trigger [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml), which packages `index.html`, `404.html`, `CNAME`, and `.nojekyll` and publishes to GitHub Pages at **`https://tesselmapper.com`**.
