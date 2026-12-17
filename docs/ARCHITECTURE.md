# TesselMapper — Full-Stack Architecture & Implementation Plan

> **Scope:** Complete architectural blueprint across `tesselmapper-frontend` (public) and `tesselmapper-backend` (private). No application code or framework scaffolding is included in this planning milestone.

---

## 1. High-Level System Architecture & Request Flows

```text
                       ┌──────────────────────────────────────┐
                       │     Browser (tesselmapper-frontend)  │
                       │  React + TS + Vite + D3-geo/TopoJSON │
                       └───┬────────────┬────────────────┬────┘
                           │            │                │
         Firebase Auth SDK │   HTTPS +  │       GET      │ (Public /m/:slug)
          (ID Token JWT)   │ Bearer JWT │   Static JSON  │
                           ▼            ▼                ▼
                  ┌────────────┐ ┌────────────────┐  ┌──────────────────────────┐
                  │  Firebase  │ │ tesselmapper-  │  │ Cloudflare R2 + Edge CDN │
                  │    Auth    │ │ backend        │  │  maps.tesselmapper.com    │
                  └────────────┘ │ (NestJS/Render)│  │  (0 Firestore reads!)    │
                                 └─┬─────┬──────┬─┘  └────────────▲─────────────┘
                                   │     │      │                 │ PutObject on
                 Admin SDK (Txns)  │     │      └─────────────────┘ Publish / Edit
                                   ▼     │
                         ┌────────────┐  │ Structured JSON Call   ┌────────────────┐
                         │ Firestore  │  └───────────────────────►│  LLM Provider  │
                         │ (Private   │                           │  (OpenAI / etc)│
                         │  State)    │  ┌──────────────────────┐ └────────────────┘
                         └────────────┘  │  Paddle Billing      │
                                         │  (Checkout + HMAC    │
                                         │   Webhooks) ─────────┼──► POST /api/billing/
                                         └──────────────────────┘    webhooks/paddle
```

### Flow A: Auth + Prompt-to-Map Generation
1. User authenticates in React via Firebase Auth (Google or Email/Password) and acquires a Firebase ID Token (`user.getIdToken()`).
2. User chooses a base map (`world`, `us_states`, or `europe`), enters a natural-language prompt (e.g., *"Map the legality of alcohol by country in 1914"*), and calls `POST /api/ai/generate-map` with `Authorization: Bearer <idToken>`.
3. `FirebaseAuthGuard` verifies the JWT signature, expiry, and audience via Firebase Admin `auth.verifyIdToken(token)`.
4. `AiService` enforces rate limits and executes a **Firestore transaction** that atomically decrements `users/{uid}.creditsBalance` by `1` (or rejects with `402 Payment Required`), recording a pending `aiGenerations/{genId}` entry and `creditLedger` debit.
5. `AiService` calls the LLM with strict JSON Schema Structured Outputs, requesting canonical region IDs only, a map-level `caveat` for historical/border mismatches, and concise per-region `note` context.
6. If the LLM errors, times out, or produces zero valid regions, a compensating Firestore transaction **refunds the 1 credit** (`ai_generation_refund`).
7. `MapOutputValidator` normalizes codes, drops unrecognized region IDs, validates hex colors and `categoryId` links, sanitizes text, and upgrades the payload into `CanonicalMapDocument` v1.
8. Frontend loads `mapData` into the editor store as one undoable command so the user can immediately paint manual edits.

### Flow B: Saving & Loading a User Map
1. Interactive painting happens **100% locally in browser state** (zero Firestore or backend writes per click).
2. On Save (explicit button or debounced autosave when signed in), frontend calls `POST /api/maps` or `PUT /api/maps/:mapId`.
3. `MapsModule` verifies ownership, validates against canonical DTO + region allowlist, enforces Free-tier saved-map cap, and writes `users/{uid}/maps/{mapId}` via Admin SDK.
4. On load, frontend retrieves list summaries (`GET /api/maps`) and full map documents (`GET /api/maps/:mapId`).

### Flow C: Viral-Safe Public Sharing (0 Firestore Reads per View)
1. Owner clicks **Share / Publish** → `POST /api/maps/:mapId/publish`.
2. `PublishingModule` generates/reuses a slug (e.g., `alcohol-1914-7k3m9p`), increments `publicVersion`, strips all PII (`ownerId`, email), and compiles a `PublicMapSnapshot` JSON (~30–50 KB).
3. Backend writes to **Cloudflare R2** (`https://maps.tesselmapper.com`):
   - Immutable snapshot: `/v/{slug}/{version}.json` (`Cache-Control: public, max-age=31536000, immutable`)
   - Active pointer: `/m/{slug}.json` (`Cache-Control: public, max-age=60, stale-while-revalidate=86400`)
4. Backend updates `publicMaps/{slug}` and `users/{uid}/maps/{mapId}` (1 Firestore write on publish).
5. When `https://tesselmapper.com/m/{slug}` goes viral on Reddit (500k+ hits), viewers download static assets + cached R2 JSON at the CDN edge: **0 Firestore reads, 0 Render hits, $0 R2 egress**.

### Flow D: Paddle Checkout & Webhook Credit/Tier Updates
1. Frontend opens Paddle.js overlay checkout passing `customData: { firebaseUid: user.uid }`.
2. After checkout completes, frontend listens to `users/{uid}` via Firestore `onSnapshot` (owner read-only rule) to reflect upgrades instantly.
3. Paddle delivers signed webhooks to `POST /api/billing/webhooks/paddle`.
4. `BillingModule` verifies raw-body HMAC-SHA256 `Paddle-Signature`, runs a Firestore transaction guarded by `paddleWebhookEvents/{event_id}`, updates `tier` / `creditsBalance` / `currentPeriodEnd`, and appends `creditLedger`.


---

## 2. Canonical Map JSON Contract

Full schema, field validation rules, LLM wire format, and the 1914 alcohol legality reference payload live in [`docs/CANONICAL_CONTRACT.md`](./CANONICAL_CONTRACT.md). Key highlights:
- `schemaVersion: 1`, `baseMap: "world" | "us_states" | "europe"`, `projection`, `title`, `subtitle`, `caveat`, `display` toggles/colors, `legend[]` (`id`, `label`, `color`, `description`), `regions` keyed by canonical region ID (`ISO-3`, `USPS` for US states, or `ISO 3166-2` for Canadian/UK/Australian subdivisions) with `{ categoryId, note }`, and optional `aiMetadata`.
- Zero geometry ever crosses the API; region colors derive dynamically from `legend[].color` via `categoryId`.

---

## 3. Frontend Architecture (`tesselmapper-frontend`)

### Folder Structure
```text
src/
├── app/
│   ├── router.tsx                  # Routes: / (editor), /m/:slug (public viewer), /maps, /pricing
│   └── providers.tsx               # AuthProvider, QueryClientProvider, ToastProvider
├── features/
│   ├── auth/                       # Firebase Auth client, login modal, user profile/credit listener
│   ├── editor/
│   │   ├── components/
│   │   │   ├── MapCanvas.tsx       # D3-geo SVG renderer, zoom/pan, click/drag paint, hover tooltip
│   │   │   ├── PromptBar.tsx       # Base map selector + natural-language prompt + credit pill
│   │   │   ├── LegendPanel.tsx     # Active brush selector, category CRUD, hex color picker
│   │   │   ├── RegionInspector.tsx # Inspect/edit region category + historical note
│   │   │   ├── StylePanel.tsx      # Title/subtitle/caveat/legend toggles, projection & border controls
│   │   │   └── ExportModal.tsx     # PNG (1x/2x/3x) & SVG export, watermark preview / Pro upsell
│   │   ├── store/
│   │   │   ├── useMapEditorStore.ts # Zustand store + bounded command undo/redo stack (cap 50)
│   │   │   └── selectors.ts         # Per-region selectors so painting 1 country re-renders 1 path
│   │   └── export/
│   │       ├── composeExportSvg.ts  # Pure standalone SVG composer (map + title + legend + caveat + watermark)
│   │       └── rasterizePng.ts      # SVG Blob -> Image -> offscreen Canvas -> PNG Blob download
│   ├── maps-library/               # Saved maps dashboard (open, duplicate, rename, publish, delete)
│   ├── public-viewer/              # Zero-auth /m/:slug viewer fetching from R2 CDN + "Remix" CTA
│   └── billing/                    # Paddle.js loader, pricing modal, checkout trigger, portal link
├── geo/
│   ├── topo/                       # Pre-processed static TopoJSON (world-50m-iso3.json, us-states-10m-usps.json, subdivisions-50m-iso3166.json)
│   ├── mapRegistry.ts              # Base map metadata, default projections, region names, canonical ID sets
│   └── useBaseMapGeometry.ts       # Lazy-loads TopoJSON, converts via topojson-client, memoizes paths
├── lib/
│   ├── apiClient.ts                # Fetch wrapper attaching Firebase ID Token + typed error envelopes
│   ├── firebase.ts                 # Firebase Web SDK init (Auth + Firestore owner-read listener)
│   └── contract/                   # CanonicalMapDocument v1 TS interfaces & Zod runtime validator
└── main.tsx
```

### State Management, Interactive Painting & Undo/Redo
- **Separate Geometry from Painting State:** D3-geo `d` path strings are memoized once per `(baseMap, projection, viewport)`. Painting a region never recalculates geometry—it only updates one `<path fill>`.
- **Fine-Grained Subscriptions:** Wrap each `<RegionPath id={id} />` in `React.memo` subscribed only to its own `regions[id]` and matching legend color. Clicking 1 country re-renders **1 SVG path**, not 195.
- **Drag-to-Paint Coalescing:** Pointer-drag updates a live draft during `pointermove` and pushes **one** undo snapshot on `pointerup` so sweeping across 15 states is 1 undo step.
- **World Bulk Coloring:** The Regions tab offers a **Select all** or single-continent scope and applies the active legend category to that entire scope in one `paintRegionsWithCategory` commit, which also preserves existing region notes and records one undo entry. Continent membership lives in `src/geo/continents.ts` for every world country/microstate; subdivision shapes inherit their parent country's continent by `parentIso3`.
- **Bounded History Ring (cap 50):** Tracks `paintRegions`, `clearRegions`, `upsertLegendCategory`, `deleteLegendCategory`, `updateMetadata`, and `applyAiGeneration` (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`).

### TopoJSON Sourcing, D3-geo Projections & Export
- **TopoJSON Normalization:**
  - `world-110m-iso3.json` (~55 KB gz): Natural Earth 110m normalized at build time so every feature has canonical `ISO-3` `id` (fixing Natural Earth `-99` quirks for France `FRA`, Norway `NOR`, Kosovo `XKX`) with Antarctica omitted by default.
  - `us-states-10m-usps.json` (~25 KB gz): US Census `us-atlas` 10m mapped from FIPS to USPS 2-letter `id` (`CA`, `TX`, `DC`, …) while preserving `properties.fips` & `properties.name`.
  - `subdivisions-50m-iso3166.json`: Canada (13 provinces and territories) and Australia (8 states and mainland territories) from Natural Earth 50m admin-1 (public domain), plus the UK's 4 constituent countries from geoBoundaries ADM1 (CC BY 4.0, https://www.geoboundaries.org). Features use ISO 3166-2 ids (`CA-ON`, `GB-SCT`, `AU-NSW`) and `properties.parentIso3`, so the canvas can hide a country while drawing its parts. Regenerate with `npm run build:subdivisions-topo`.
  - **Data licensing and credits:** every boundary source is public domain except the UK's geoBoundaries ADM1 (CC BY 4.0, simplified). The credit lives in `src/lib/dataCredits.ts` + `credits.*` in `en.json`, renders in the app footer and landing footer (`DataCreditLinks`), and travels with every SVG/PNG/JPEG export as a visible credit line plus `<metadata>` (`composeExportSvg.ts`). Package and data notices are in `THIRD_PARTY_NOTICES.md`; the policy and per-source rules are AGENTS.md §7, enforced by `src/test/dataCredits.test.ts`.

### Local JSON Save & Import
- The editor header exports a compact `.tesselmapper.json` (`src/lib/mapFile.ts`). It stores map type, authored text, non-default display settings, legend labels/colors/descriptions, and region assignments/notes; default values, geometry, category IDs, and AI metadata are omitted. Legend references are saved as indices and expanded on import.
- The gallery (`/`) and both editors expose an import control. The importer fills map-type defaults, sanitizes/clamps text and colors, remaps categories, handles full `CanonicalMapDocument` v1 files, and rejects an editor import whose `baseMap` differs from the open map. The gallery routes an imported file to its matching editor. Files are limited to 2 MB and errors surface inline. See [`MAP_FILE_FORMAT.md`](./MAP_FILE_FORMAT.md).

---

## 4. Backend Architecture (`tesselmapper-backend`) Summary

Full NestJS details live in `tesselmapper-backend/docs/ARCHITECTURE.md`:
- **Modules:** `FirebaseModule` (global Admin SDK), `AuthModule` (global `FirebaseAuthGuard` + `@Public()` + `@CurrentUser()`), `UsersModule` (idempotent bootstrap & profile/credits), `AiModule` (atomic credit reservation + refund-on-fail + strict JSON Schema LLM call + allowlist/hex/text validator), `MapsModule` (owned CRUD + tier caps), `PublishingModule` (PII-stripped R2 snapshot publisher), `BillingModule` (raw-body HMAC-SHA256 Paddle webhooks + idempotent transaction guard), and `HealthModule`.
- **LLM Validation:** Enforces pinned canonical allowlists (`world` ISO-3, `us_states` USPS, subdivisions ISO 3166-2), normalizes ISO-2/FIPS fallbacks, validates `#RRGGBB` colors, strips invalid/hallucinated region IDs (`SUN`, `OTT`, etc.), and refunds credits automatically if `validRegionsCount === 0` or the upstream provider fails.

---

## 5. Firestore Schema & Security Rules Summary

Full collection shapes, composite indexes, and `firestore.rules` live in `tesselmapper-backend/docs/FIRESTORE_SCHEMA_AND_RULES.md`:
- Collections: `users/{uid}`, `users/{uid}/maps/{mapId}`, `publicMaps/{slug}`, `creditLedger/{entryId}`, `aiGenerations/{genId}`, `paddleWebhookEvents/{eventId}`.
- **Anti-Spoofing Rule:** Every collection sets **`allow write: if false`** for client SDKs. Clients may read only their own `users/{uid}`, `users/{uid}/maps/{mapId}`, and `creditLedger` rows (enabling instant real-time UI updates after Paddle checkout). All credit deductions, tier upgrades, saves, and publishes flow exclusively through NestJS Admin SDK transactions.

---

## 6. Infisical, Render & Paddle Integration Summary

Full checklists and environment matrices live in [`docs/DEPLOYMENT_AND_SECRETS.md`](./DEPLOYMENT_AND_SECRETS.md) and `tesselmapper-backend/docs/ENV_AND_SECRETS.md`:
- **Hosting:** GitHub Pages currently serves `tesselmapper.com`; production can move the same domain to **Firebase Hosting** (first-party `/__/auth` compatibility + CDN) with `tesselmapper-backend` on **Render Web Service** (Starter always-on plan), and public map JSON snapshots from **Cloudflare R2** (`$0` egress).
- **Infisical:** Single project `Tesselmapper` (`736fa135-021a-4d66-94e6-c7ad2c8200e9`) with root-level secrets in `dev`/`prod` (`staging` unused), shared by both apps via committed `.infisical.json`; npm dev/seed/e2e scripts and the prod build run through `infisical run`, GitHub Actions loads `prod` via `Infisical/secrets-action`, and production injects into Render via native sync or a machine identity. No `.env` files are read (Nest `ignoreEnvFile: true`, Vite `envDir: false`); each app's `.env.example` is a reference inventory of keys only.
- **Paddle:** Raw-body HMAC-SHA256 `Paddle-Signature` verification with 5-minute replay window + Firestore transactional idempotency keyed on `paddleWebhookEvents/{event_id}` + `occurred_at` out-of-order guard.


---

## 7. Phased Implementation Roadmap

### Phase 1 — Core Map Canvas + LLM Auto-Population
- **Frontend:** Vite + React + TS + Tailwind setup; build-time normalized `world-110m-iso3.json` & `us-states-10m-usps.json`; D3-geo `MapCanvas` with zoom/pan, hover tooltips (region name, category, historical `note`), base-map switcher, prompt input bar, and caveat banner.
- **Backend:** NestJS scaffold, Infisical local dev, Firebase Admin + global `FirebaseAuthGuard`, canonical region registries, `AiModule` with strict JSON Schema structured outputs + validator + mocked unit tests.
- **Acceptance Criteria:**
  - Submitting *"Map the legality of alcohol by country in 1914"* on `world` paints ≥100 valid ISO-3 countries, displays a non-empty modern-border `caveat`, and surfaces per-region notes (e.g., `UKR`, `POL`, `TUR`) on hover.
  - Zero invalid region IDs or malformed hex colors reach the client (verified by unit tests).
  - Unauthenticated calls to `POST /api/ai/generate-map` return `401`.

### Phase 2 — Manual Editing, High-Res Export, Auth & Firestore Persistence
- **Frontend:** Zustand editor store with memoized per-region painting, drag-to-paint coalescing, bounded undo/redo (`Ctrl/Cmd+Z`), Legend CRUD + hex picker, Region Inspector (edit notes manually), title/subtitle/caveat/legend visibility toggles, standalone SVG composer + `2x` PNG export, Firebase Auth login UI, and My Maps dashboard.
- **Backend:** `UsersModule` bootstrap (signup credits), `MapsModule` CRUD + canonical validation + Free-tier map cap, atomic credit reservation + refund-on-fail in `AiModule`, deployed Firestore rules + indexes.
- **Acceptance Criteria:**
  - Click-painting 20 regions feels instantaneous (<16ms frame time) and undoes cleanly with `Ctrl+Z`.
  - Reloading and reopening a saved map restores exact colors, legend, notes, and display toggles.
  - Firestore emulator rules tests prove a signed-in client cannot modify `users/{uid}.creditsBalance` or `tier`.
  - Exported PNG renders crisp text, fitted map, legend, and caveat regardless of current canvas pan/zoom.

### Phase 3 — Paddle Billing, Watermarking & Viral-Safe Public Sharing
- **Frontend:** Pricing & credit-pack modal with Paddle.js overlay checkout (`customData.firebaseUid`), real-time Firestore `onSnapshot` entitlement sync, conditional `made with tesselmapper.com` watermark on Free PNG exports vs. watermark-free `2x`/`3x` PNG + SVG export on Pro, Share dialog, and read-only `/m/:slug` viewer with **"Remix in Editor"**.
- **Backend:** `BillingModule` (HMAC guard, idempotent webhook transactions, `creditLedger`, Paddle customer portal), `PublishingModule` (Cloudflare R2 immutable versioned snapshot publishing + unpublish/takedown), Render Starter production deploy + `api.tesselmapper.com`.
- **Acceptance Criteria:**
  - Sandbox Paddle checkout upgrades user to `pro`, logs `creditLedger`, and removes export watermark within seconds without page reload.
  - Replaying identical Paddle `event_id` grants credits once; tampered signature returns `401`.
  - Loading `/m/:slug` in incognito renders the interactive map + hover notes with **0 Firestore reads** and **0 NestJS API requests**.

---

## 8. Risks, Edge Cases & Clarifying Questions

### Key Risks & Mitigations
1. **Natural Earth ISO-3 Quirks (`-99` IDs & Disputed Borders):** Natural Earth 110m sets `ISO_A3 = "-99"` for France, Norway, Kosovo, and Somaliland. **Mitigation:** Pin a deterministic build-time normalization script and mirror the canonical allowlist JSON + golden fixture across both repos' test suites.
2. **Client-Side Watermark Bypass:** Because exports run client-side for zero server compute cost, determined users can inspect client code. **Mitigation:** Treat watermark as a clean UX boundary while anchoring Pro value on server-enforced features (monthly AI credits, unlimited saved maps, higher daily limits, unbranded share pages).
3. **LLM Historical Accuracy & Refusals:** Models can make historical errors or refuse sensitive geopolitical topics. **Mitigation:** Display an editable `caveat`, allow editing any region `note`, and auto-refund credits if `validRegionsCount === 0` or the model refuses.
4. **Tiny Regions & Click Ergonomics:** Microstates (`SGP`, `LUX`) and `DC` are tiny at default zoom. **Mitigation:** Smooth `d3-zoom` + searchable region selector inside `RegionInspector`.
5. **Dual-Repo Contract Drift:** Separate repos risk type divergence. **Mitigation:** Version `schemaVersion: 1`, enforce Zod + `class-validator` parity against shared golden JSON fixtures.

### Clarifying Questions to Lock In Before Phase 1
1. **Billing Mix:** Launch MVP with **Pro Subscription (monthly/annual + included monthly credits) + One-Time Credit Packs**, or **Subscription-only** initially?
2. **Guest Mode:** Should logged-out visitors be able to **manually paint & export (watermarked PNG)** immediately, requiring sign-in only for **AI generation, saving, and sharing**? *(Recommended: Yes.)*
3. **Default LLM Provider:** Prefer **OpenAI** (`gpt-4.1-mini` / `gpt-4o-mini` native Structured Outputs), **Google Gemini** (`gemini-2.5-flash`), or **Anthropic Claude**?
4. **Public Snapshot Storage:** Confirm **Cloudflare R2** (`maps.tesselmapper.com`, $0 egress) vs. **Firebase Storage + Cloud CDN**.
5. **World Base Map Defaults:** Omit Antarctica by default (with optional toggle) and expose `TWN`, `XKX`, `PSE`, `ESH` as distinct selectable polygons in `world-v1`?

- **Projections & Zoom:** `geoNaturalEarth1()` default for `world` and `europe` (+ optional `geoEqualEarth` / clamped `geoMercator`); the Europe map fits a lon/lat frame (`-25..60`, `33..72`) and clips the world topology down to European regions; `geoAlbersUsa()` for `us_states` (built-in Alaska/Hawaii insets; optional five-territory inset band below the states); `d3-zoom` on an inner `<g>` with `vector-effect="non-scaling-stroke"`.
- **Export & Conditional Watermarking:** Do **not** use `html2canvas`. Build a pure standalone `<svg viewBox="0 0 1600 960">` (`composeExportSvg`) containing background, title/subtitle, fitted paths, vector legend, optional caveat footer, and (when `tier !== 'pro'`) a subtle bottom-right `made with tesselmapper.com` pill. Pro downloads raw SVG or watermark-free `2x`/`3x` PNG via offscreen `<canvas>`; Free downloads watermarked `2x` PNG.
