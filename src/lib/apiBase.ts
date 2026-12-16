/**
 * Backend origin for `/api/*` calls. Empty locally so the Vite dev proxy forwards to
 * localhost:3001; deployments set `VITE_API_BASE_URL` to the API origin.
 */
export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  return configured ? configured.replace(/\/+$/, '') : '';
}
