import type { CreateClientConfig } from './sdk/client.gen';

// On the server calls go straight to the API's internal address; in the browser they stay on this
// origin (`/api/v1/public/*`, `/api/v1/songs/*`), proxied by next.config.ts, so the unlock cookie lands
// on this domain and the API's address never reaches a guest.
export const createClientConfig: CreateClientConfig = (config) => ({
  ...config,
  baseUrl: typeof window === 'undefined' ? (process.env.API_INTERNAL_URL ?? 'http://localhost:3000') : '',
});

/**
 * The OpenAPI document lists `@Headers()` parameters (cookie, user-agent, authorization) as required, so
 * the SDK demands them. The browser sets its own; the server forwards the guest's (guestHeaders).
 * docs/API-REQUESTS.md §7: the API should not list them.
 */
export const noHeaders = {} as never;
