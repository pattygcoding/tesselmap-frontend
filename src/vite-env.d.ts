/// <reference types="vite/client" />

// Vite injects these at dev/build time from Infisical (`VITE_*` values are public and embedded in
// the browser bundle — never put secrets here). See docs/DEPLOYMENT_AND_SECRETS.md.
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  /** Informational footer badge marker: "dev" on localhost, "prod" in the published build. */
  readonly VITE_INFISICAL_ENVIRONMENT?: string;
  /** Paddle.js billing; blank until the Paddle products exist in the sandbox/production account. */
  readonly VITE_PADDLE_ENV?: string;
  readonly VITE_PADDLE_CLIENT_TOKEN?: string;
  readonly VITE_PADDLE_PRICE_PRO_MONTHLY?: string;
  readonly VITE_PADDLE_PRICE_CREDITS_400?: string;
  readonly VITE_PADDLE_PRICE_CREDITS_700?: string;
  /** Reserved names: the plans catalog has no annual plan and two packs, not one generic pack. */
  readonly VITE_PADDLE_PRICE_PRO_ANNUAL?: string;
  readonly VITE_PADDLE_PRICE_CREDITS_PACK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

