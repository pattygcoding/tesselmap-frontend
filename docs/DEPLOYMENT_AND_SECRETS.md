# Deployment, Hosting, Secrets & Billing Runbook

This document captures the hosting strategy, Infisical secrets workflow, Render deployment configuration, and Paddle Billing integration checklist across `tesselmapper-frontend` and `tesselmapper-backend`.

---

## 1. Frontend Hosting Recommendation: Render Static Sites vs. Firebase Hosting (vs. GitHub Pages Beta)

### Current Pre-Alpha / Beta Hosting
- **`https://tesselmapper.com`** is served by GitHub Pages from `tesselmapper-frontend` via GitHub Actions. Because the custom domain is an apex domain, it uses GitHub Pages A records (or a flattened CNAME, depending on the DNS provider).
- Ideal for zero-cost pre-alpha previews on your existing domain.

### Production Recommendation: **Firebase Hosting** (Preferred over Render Static Sites)

| Criterion | **Firebase Hosting** (Recommended) | **Render Static Sites** |
| :--- | :--- | :--- |
| **Global CDN & Rollbacks** | Global CDN with instant atomic rollbacks & preview channels | Global CDN (Cloudflare), solid static performance |
| **Firebase Auth Synergy** | **Key advantage:** Hosting on the same domain or using `/__/auth/*` eliminates third-party cookie / Safari ITP issues during Google OAuth redirects/popups | Requires custom auth domain DNS workaround or third-party auth domain |
| **SPA Rewrites & Headers** | Native `firebase.json` rewrites (`** -> /index.html`) and fine-grained `Cache-Control` per path (`immutable` for `/assets/*` & `/topo/*`, `no-cache` for `index.html`) | Supports redirect/rewrite and header rules |
| **PR Previews** | First-class preview channels via `FirebaseExtended/action-hosting-deploy` | Built-in PR previews |
| **Operational Footprint** | Already running Firebase Auth + Firestore — keeps frontend, auth domain, and DB in one Firebase project | Consolidates frontend + backend under Render |

**Verdict:**
- **Current hosting (`tesselmapper.com`):** GitHub Pages serves the app while Phase 1 is built. No separate beta subdomain is used.
- **Production (same `tesselmapper.com` domain):** Move the frontend to **Firebase Hosting** and keep `tesselmapper-backend` on **Render Web Service** (`api.tesselmapper.com`).
- **Viral Public Map Snapshots (`maps.tesselmapper.com`):** Store immutable published map JSON files on **Cloudflare R2** behind a custom CDN domain (**$0 egress fees** even at 1M+ Reddit views).

---

## 2. Environment Variables Matrix

### A. Frontend (`tesselmapper-frontend`) — Build-Time Public Variables (`VITE_*`)
> Never store private keys, Firebase Admin JSON, LLM API keys, or Paddle webhook secrets in `tesselmapper-frontend`. Every `VITE_*` variable is bundled into client JS.

| Variable | Example / Format | Purpose |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `https://api.tesselmapper.com` | NestJS backend origin |
| `VITE_INFISICAL_ENVIRONMENT` | `dev` / `prod` | Informational footer badge marker: `dev` renders **B** (localhost dev server), `prod` renders **A** (published build); unknown values render **?** |
| `VITE_PUBLIC_MAPS_CDN_URL` | `https://maps.tesselmapper.com` | CDN base URL for viral-safe public map JSON snapshots |
| `VITE_FIREBASE_API_KEY` | `AIza...` | Firebase Web SDK key (HTTP-referrer restricted in GCP) |
| `VITE_FIREBASE_AUTH_DOMAIN` | `tesselmapper.com` | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | `tesselmapper-prod` | Firebase project ID |
| `VITE_FIREBASE_APP_ID` | `1:...:web:...` | Firebase Web App ID |
| `VITE_PADDLE_ENV` | `sandbox` \| `production` | Paddle.js environment |
| `VITE_PADDLE_CLIENT_TOKEN` | `test_...` / `live_...` | Paddle.js client-side token |
| `VITE_PADDLE_PRICE_PRO_MONTHLY` | `pri_...` | Pro monthly subscription Price ID |
| `VITE_PADDLE_PRICE_PRO_ANNUAL` | `pri_...` | Pro annual subscription Price ID |
| `VITE_PADDLE_PRICE_CREDITS_PACK` | `pri_...` | Optional one-time credit pack Price ID |
| `VITE_APP_ENV` | `development` \| `staging` \| `production` | Diagnostics & feature flags |

### B. Backend (`tesselmapper-backend`) — Runtime Server Variables (Infisical-Injected)

| Variable | Secret? | Purpose |
| :--- | :---: | :--- |
| `NODE_ENV`, `PORT`, `CORS_ALLOWED_ORIGINS` | No | Server runtime & strict origin allowlist |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` | Partial | Firebase Admin project identity |
| `FIREBASE_PRIVATE_KEY` | **Yes** | Firebase Admin PEM key |
| `LLM_PROVIDER`, `LLM_MODEL`, `LLM_TIMEOUT_MS`, `LLM_MAX_OUTPUT_TOKENS` | No | LLM provider config & token caps |
| `LLM_API_KEY` | **Yes** | LLM API key |
| `PADDLE_ENV`, `PADDLE_PRICE_PRO_MONTHLY`, `PADDLE_PRICE_PRO_ANNUAL`, `PADDLE_PRICE_CREDITS_PACK` | No | Paddle product/price mapping |
| `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET` | **Yes** | Paddle server API & HMAC webhook signing secret |
| `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `PUBLIC_MAPS_CDN_URL` | **Yes** | Cloudflare R2 public snapshot publishing |
| `FREE_SIGNUP_CREDITS`, `PRO_MONTHLY_CREDITS`, `RATE_LIMIT_AI_PER_MINUTE`, `RATE_LIMIT_AI_PER_DAY_FREE` | No | Quota & abuse guardrails |


---

## 3. Infisical Integration Workflow

### Project & Layout
One Infisical project (`Tesselmapper`, id `736fa135-021a-4d66-94e6-c7ad2c8200e9`) holds one root
secret set per environment, mirroring Takeoff Engine:
- `dev` — local development, tests, and Playwright e2e
- `prod` — production frontend builds and backend deploys
- `staging` — exists in the project but is currently unused

Both the public `VITE_*` values and the backend secrets live at the project root. Committed
`.infisical.json` files in `tesselmapper-frontend/` and `tesselmapper-backend/` point at the project
(no secrets inside).

### Local Development (No `.env` Files)
1. Authenticate once locally: `infisical login`.
2. Run services with injected secrets:
   - Frontend: `npm run dev` (`infisical run --env=dev -- vite`) — localhost always uses the
     **dev** values; the footer badge shows **B**.
   - Backend: `npm run start:dev` (`infisical run --env=dev -- nest start --watch`)
3. No `.env` file is ever loaded: Nest's `ConfigModule` runs with `ignoreEnvFile: true`, the seed
   scripts read only `process.env`, and Vite runs with `envDir: false`. `.env.example` in each app
   is a reference inventory of keys, not an input.
4. Local production build: `npm run build` runs `build:env` inside `infisical run --env=prod`
   (footer badge **A**). `build:env` is the raw `tsc --noEmit` + bundle step for environments where
   the variables are already exported (CI runs it after `Infisical/secrets-action`). The published
   site is built by GitHub Actions with the `prod` secrets only, so `tesselmapper.com` always runs
   with prod values.
5. The footer environment badge reads `VITE_INFISICAL_ENVIRONMENT` (`dev` in the dev environment,
   `prod` in prod) and mirrors Takeoff Engine: **B** = dev values, **A** = prod values, **?** =
   marker missing or unrecognized.

### Production Injection on Render (`tesselmapper-backend`)
- **Option A (Recommended) — Infisical Native Render Sync:** Connect the `prod` environment
  (root secrets) to the Render Web Service. Secrets sync automatically into Render's encrypted env
  store with full Infisical audit logs and zero runtime dependency on Infisical API availability
  during cold starts.
- **Option B — Machine Identity at Boot:** Store only `INFISICAL_CLIENT_ID`,
  `INFISICAL_CLIENT_SECRET`, and the project id in Render and start via
  `infisical run --env=prod --token ... -- node dist/main.js`.

### Frontend CI/CD (GitHub Actions)
`.github/workflows/deploy.yml` loads the `prod` secrets with the official
`Infisical/secrets-action` (pinned by commit SHA) using Universal Auth, then runs
`npm run build:env` with those values in the job environment. Add two repository secrets from a
read-only machine identity with access to the Tesselmapper project:
- `INFISICAL_CLIENT_ID`
- `INFISICAL_CLIENT_SECRET`

The `dev`/`prod` secret values stay single-sourced in Infisical; GitHub only stores the machine
identity credentials.

---

## 4. Render Backend Checklist (`tesselmapper-backend`)

- [ ] Provision a **Render Web Service** connected to private repo `pattygcoding/tesselmapper-backend`.
- [ ] Place Render in the same region as Firestore (`us-east` / `us-central`).
- [ ] Use **Starter (`$7/mo`, always-on)** in production so Paddle webhooks and AI generation never time out on free-tier 50s spin-ups.
- [ ] Build command: `npm ci && npm run build`; Start command: `node dist/main.js`; Health check: `GET /healthz`.
- [ ] Custom domain: `api.tesselmapper.com` (Render-managed TLS).
- [ ] Boot NestJS with `{ rawBody: true }` (required for Paddle HMAC verification) and `app.set('trust proxy', 1)` (required for accurate IP rate limiting behind Render's proxy).

---

## 5. Paddle Billing Integration Checklist

### Webhook Signature Verification (`POST /api/billing/webhooks/paddle`)
1. Decorate handler `@Public()` (no Firebase JWT).
2. Parse `Paddle-Signature` header (`ts=<unix_seconds>;h1=<hex_hmac_sha256>`).
3. Reject if `|now - ts| > 300` seconds (replay protection).
4. Compute `HMAC-SHA256(PADDLE_WEBHOOK_SECRET, "${ts}:${rawBodyString}")`.
5. Compare using `crypto.timingSafeEqual`; return `401` on mismatch.

### Idempotency & Ordering
1. Extract Paddle `event_id` (`evt_...`) and `occurred_at`.
2. Inside one **Firestore transaction**:
   - Check `paddleWebhookEvents/{event_id}`. If already `processed`, return `200 OK` (no-op).
   - Resolve user via `custom_data.firebaseUid` (attached at Paddle.js checkout open) or fallback by `paddleCustomerId`.
   - For subscription state events, compare `occurred_at` vs. `user.subscriptionLastEventAt` so out-of-order events never revert newer state.
   - Apply entitlement mutation (`subscription.activated`/`updated` → `tier: 'pro'`; `transaction.completed` → increment `creditsBalance` + append `creditLedger`; `subscription.canceled` → retain Pro until `currentPeriodEnd`, then downgrade).
   - Record `paddleWebhookEvents/{event_id}` in the **same transaction**.
3. Return `200 OK` within 5 seconds.
