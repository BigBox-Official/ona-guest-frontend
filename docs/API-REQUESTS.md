# Requests for ona-api from ona-guest-frontend

Written 3 Dec 2026, before milestone 0, from DESIGN §1–§16, §19.16–§19.17 and a read of `API-SPEC.md` and the API's guest code. The API already does almost everything: the page JSON (`/v1/public/pages/*`) comes from the same model as the HTML it renders today, the guest routes have their own OpenAPI document (`/guest-api-docs`), and the `og` block is in the page JSON. What's left is about the guest pages moving to another app.

---

## 1. The unlock cookie and the guest's identity through a proxy (needed for milestone 1)

The guest's browser will call `/api/v1/public/*` and `/api/v1/songs/*` on `my-ona.link`, and this app forwards them to the API (a same-origin proxy). Server-side, this app fetches the page JSON and forwards the guest's cookie.

- **Unlock cookie:** `POST /public/unlock` sets it today for the API's own origin. Through the proxy it must land on `my-ona.link`: please confirm the `Set-Cookie` has **no `Domain` attribute**, `Path=/`, `HttpOnly`, `Secure` in production, `SameSite=Lax`. The page JSON endpoints already read it from the `Cookie` header, so nothing else changes. (The alternative, `unlock` returning a token the page sends back, isn't needed with the proxy.)
- **Client IP:** every request reaches the API from this app's server, so rate limits (pages, RSVP, unlock attempts, song search) would all count against one address. Set `TRUST_PROXY` to this app's address in each environment and check the limits key on the forwarded client IP.
- **User-Agent:** the opened beacon's crawler check (`crawlers.ts`) reads the `User-Agent`; this app forwards the guest's own. Nothing to change if the API already reads it from the request as now.

## 2. Purge on change (needed for milestone 1; open links refresh every 60 s until then)

Open-link pages are cached here for 60 s and tagged per invitation and per wedding. When something a guest sees changes, the API should tell this app:

`POST {GUEST_FRONTEND_URL}/api/revalidate` with a shared secret header (`x-ona-revalidate: <GUEST_REVALIDATE_SECRET>`) and `{ tags: string[] }`, for example `["invitation:<id>"]` or `["wedding:<id>"]`.

When: publish, unpublish, a wedding name or link name change (all its invitations), suspend and lift (wedding), the retention purge, the open link's settings (paused, closed, removed). Fire and forget, with a short timeout; a failure is logged, never retried forever (the 60 s cache is the backstop).

## 3. Preview framing moves here (milestone 3)

`/preview/{invitationId}?t=` will be served by this app, which sends `frame-ancestors` itself (the web app's origin only). The API's page JSON for previews (`/v1/public/pages/preview/:invitationId?t=`) already checks the token. Nothing to build; noting it so the API's own preview headers aren't the ones being debugged.

## 4. Helper invite links (milestone 3)

`my-ona.link/h/{token}` will be served here: the preview card from `GET /v1/public/helpers/:token`, then a redirect to `APP_BASE_URL/h/{token}`. Please confirm that endpoint returns everything the card needs (the couple's names, the helper's first name, the events) and nothing else, and that an unknown token answers the same 404 as every dead link.

## 5. The cut-over (milestone 5)

Today the API renders the guest pages on `PUBLIC_BASE_URL` (`my-ona.link`). At launch:
- `my-ona.link` points at this app. `PUBLIC_BASE_URL` stays `https://my-ona.link`, so every link the API builds (personal, open, edit, helper, preview) stays the same and nothing already sent breaks.
- The API moves to its own address (proposed `api.` on the main domain), reached by this app's proxy and by the couple's apps.
- The API's HTML routes (`i/*`, `r/*`, `h/*`, `preview/*`, `assets/invite/*`) and the Vite bundle can then be removed, or kept until this app has run a while. Decide then.
- New settings on the API: `GUEST_FRONTEND_URL` and `GUEST_REVALIDATE_SECRET` (§2).

---

## 6. Found in milestone 0 (3 Dec 2026): DONE by ona-api on 3 Dec 2026 (SDK regenerated and checked)

Result: cookie is `Path=/`; page endpoints typed (`GuestPageEntity | GuestPageMovedEntity` for personal and open; most fields optional when locked or ended); artwork and error responses documented (`ErrorResponseDto`, `code` narrowed per route); the helper card is `GET /api/v1/public/helpers/{token}/card` (`HelperInviteCardEntity`: nameA, nameB, firstName, events), not `/helpers/{token}`; Swagger is currently served in production too (their choice for now, pre-launch decision: do not rely on it long term). The cookie only reaches this app's server because the browser talks to `my-ona.link` (the rewrites), so the API must never be called from the browser on its own origin.

Original request:

Checked against the running API's guest document (`/guest-api-docs/swagger/api-json`) and the code.

1. **Unlock cookie path (blocker for "Code to open").** `unlock.service.ts` sets `Path=/api`. The browser only sends it to `/api/*`, never to `/i/…`, where this app's server fetches the page JSON and needs it. Set `Path=/` (no `Domain`, `HttpOnly`, `SameSite=Lax`, `Secure` in production). Check the cookie name and signing still work for the page endpoints and the unlock endpoint.
2. **Response schemas for the page endpoints.** These four 200s are `{"description": ""}` with no schema, so the generated SDK types them `unknown`: `GET /public/pages/personal/{weddingSlug}/{token}`, `.../open/{weddingSlug}/{invitationSlug}`, `.../edit/{editToken}`, `.../preview/{invitationId}`. Add `@ApiOkResponse` with the envelope (`BaseResponseDto` + `data`, as the RSVP and songs controllers already do) and a DTO for the page model: `mode`, `state`, `api`, `invitationId`, `locked`, `greeting`, `closedMessage`, `og`, `invitation` (content, theme, palette, emblem, name style, music, events, sections, rsvp settings, `movedTo`, and whatever else the renderer reads). Nested types must be real classes, not `object`, so the SDK gets them.
3. **`GET /songs/artwork/{provider}/{providerId}`:** document its response (binary image, with the content type and cache headers).
4. **Error responses.** Document the error envelope (`{ success: false, statusCode, code, message, field?, retryAfter? }`) and the codes the guest app handles, per operation: `NOT_FOUND`, `VALIDATION_FAILED` (with `field`), `ALREADY_REPLIED` (409, with `retryAfter` and where the fresh edit link went, never the reply), `RSVP_CLOSED` (409), `TOO_MANY_REQUESTS` (429), `MAINTENANCE` (503).
5. **`GET /public/helpers/{token}` is missing from the guest document** (10 paths today, no helpers). Add it to the guest document with its response schema (§4): the couple's names, the helper's first name, the events, nothing else; unknown token = the same 404 as every dead link.
6. **Staging and prod documents.** `generate:sdk:staging|prod` use `https://test.ona.app` and `https://api.onarsvp.com` (`/guest-api-docs/swagger/api-json`). The document is non-production only. Tell us how CI should get it for the Vercel build: expose it on staging, or commit a copy to a known path or URL.

Please reply when done, listing what changed, so the guest app can regenerate (`npm run generate:sdk:local`) and drop its hand-written page type.

---

## 7. Found in milestone 1 (3 Dec 2026): rules the guest app should not own. Items 1–4 DONE by ona-api (SDK regenerated, `temp-rules.ts` deleted). Item 5 (purge): wired by ona-api (3 Dec 2026, tested against a fake receiver); end-to-end test pending.

The guest app copies these from `ona-api` for now, in one file (`src/lib/temp-rules.ts`), to be deleted when the API sends the result.

1. **Section readiness.** Return only the sections a guest should see (drop a section from `invitation.content` when it is off or not ready), or a `ready` flag per section. Today the app re-implements `sectionReady()`. `rsvp` and `thanks` stay.
2. **Dress swatches.** Add `dress.swatches: [{ hex, name }]` (the palette's colours, then the custom ones, names resolved). Today the app copies `DRESS_PALETTES`, `COLOUR_NAMES` and `colourName()`.
3. **Event label.** `invitation.event.label` (the name, else the kind's label). Today: `eventLabel()` copied.
4. **Generated types.** Every `@Headers()` parameter (`cookie`, `user-agent`, `authorization`) is listed as a required header in the OpenAPI document (page routes, `/opened`, `/rsvp`), so the SDK demands them from a browser that can't set them: mark them not required or exclude them. `query.l` on the open page is marked required in the OpenAPI document but are optional. `GuestPageEventEntity.startsAt` is typed `string | null`, the JSON is a number. Confirm which `event` fields exist (`date` is in the type, not in the JSON).
5. **Purge hook** (§2): the tags are `open:{weddingSlug}:{invitationSlug}` (one invitation) and `wedding:{weddingSlug}` (every invitation of a wedding); the cache key is the slugs, so the id isn't known before the fetch. Send on `POST {GUEST_FRONTEND_URL}/api/revalidate` with header `x-ona-revalidate`.

## 8. Helper card needs the role (milestone 3)
`GET /public/helpers/{token}/card` returns names, first name and events, but not the role. The API's old page titled contributors "Help with {couple}'s guest list" and co-hosts and planners "Join {couple}'s wedding on Ona". Please add `role` (`contributor | planner | cohost`) to `HelperInviteCardEntity` so the preview card can say the right thing. Until then `/h/{token}` says "Help with {couple}'s wedding" for everyone.

## 9. Purge hook: what ona-api sends (3 Dec 2026)
POST to `GUEST_REVALIDATE_URL` with `x-ona-revalidate: <GUEST_REVALIDATE_SECRET>` and `{ "tags": string[] }`; best effort, 2 s timeout, no redirects, non-2xx only logged. `open:{wedding}:{inv}` on publish, delete, access switch, and open-link create, change or delete. `wedding:{wedding}` on name or link-name change and suspend or lift, carrying the current slug and every old link name in one call. Not covered, so the 60 s cache stays: the event date passing, a party limit filling through replies, and an owner's account deletion or restore. Needs both env vars set (secret at least 32 characters; https in production).
**To check end to end (Niel):** restart the guest dev server so it reads `.env.local`, restart the API so it reads `GUEST_REVALIDATE_*`, then publish or switch an access code and watch `POST /api/revalidate` answer 204.
