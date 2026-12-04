# ona-guest-frontend

The **guest invitation** for **Ona** (from the Yoruba Ọ̀nà: pathway, pattern, design), a wedding invitation and guest management product. A Next.js app on **`my-ona.link`**: the page a guest opens from a WhatsApp link, the animated opening, the details, and the RSVP. Guests never sign in and never install anything.

Owner: Niel, a senior frontend engineer (Angular, React, React Native) with a UX background. Talk to him as a peer: concise, lead with the recommendation, push back on anything that hurts guests' speed, accessibility, privacy or security.

@AGENTS.md
@docs/BUILD-PLAN.md

## What is and isn't in this repo
- **In:** every page a guest (or a link-preview crawler) reaches on `my-ona.link`:
  - `/i/{weddingSlug}/{invSlug}` open link (and `?l={code}` for a group's link), `/i/{weddingSlug}/p/{token}` personal link
  - `/r/{editToken}` an open-link guest changing their reply
  - `/preview/{invitationId}?t=` the draft, framed by the couple's builder (web app and phone app)
  - `/h/{token}` a helper's invite: the WhatsApp preview card, then on to the web app
  - the states: locked ("Code to open"), ended (thank-you), after the retention purge, "This invitation isn't available" (one 404 for every dead link), "This number has already replied", replies paused (maintenance)
  - the link preview: per-guest and per-invitation `og:*` tags and a generated 1200×630 image
- **Not in:**
  - the **API** (`../ona-api`): it owns every rule, the page model and the RSVP. This app renders what the API returns and never decides anything itself.
  - the **couple web app** and public website (`../ona-frontend`, `APP_BASE_URL`), the **couple phone app** (`../ona-app`), the **admin portal** (`../ona-admin`)
  - notices, update prompts and maintenance screens: guests never see Ona's operations (DESIGN §19.23)

## Reference docs (read the relevant part when a task needs it)
- `docs/DESIGN.md`: **the source of truth for the guest side.** §1–§16 are the guest invitation: theme model and tokens (§2–§3), type and the couple's name style (§4), space (§5), layout and the seam (§6), motifs, dividers, icons and emblems (§7), motion and reduced motion (§8), audio (§9), components (§10), RSVP (§11, song search §11.5), sections (§12), voice (§13), accessibility (§14), **performance budget (§15)**, internationalisation (§16). Then §19.16 (link preview image and edge states) and §19.17 (ended pages).
- `docs/reference/ona-guest-invite.html`: **the locked guest prototype.** Port it; don't redesign it. Open it in a browser: the theme panel switches Woven / Indigo × Clay / Forest, personal and open links, and replays the opening.
- `docs/reference/ona-guest-states.html`: the ended (thank-you) page and the 404 page.
- `docs/reference/ona-keepsake.html`: also holds the "already replied" state and the link preview image (DESIGN §19.16).
- **The current implementation to port from** (it works today, rendered by the API): `../ona-api/src/domains/guest/invite-render/template/` (`invite-page.ts`, `status-page.ts`, `format.ts`, `icons.ts`) and the client bundle `../ona-api/public/invite/src/` (`main.ts`, `invite.css`). Read these before writing a component: the behaviour (validation, focus, error copy, the opening, music, song search) is already right there.
- `docs/API-SPEC.md` §5 Public, §6 Guest flows, §7 Songs and §8 Invite page rendering: the API as built. The exact reference is the guest OpenAPI document (see Stack).
- `docs/API-REQUESTS.md`: what this app needs from `ona-api` that isn't there yet.
- `docs/STACK.md`: stack decisions across all repos. `docs/ona-backlog.md`: parked ideas (don't build them unless asked).

## Stack
- **Next.js 16** (App Router, `cacheComponents`, React Compiler) and **React 19**, TypeScript strict. **Read `AGENTS.md`: this Next.js has breaking changes; check `node_modules/next/dist/docs/` before using any Next API** (for example, middleware is now `proxy.ts`).
- **Server first.** Pages are Server Components that fetch the page JSON on the server. Client components only where a guest interacts (the opening, music, RSVP, song search, the code box), kept small. Settled in milestone 0 against the budget (below).
- **API:** `ona-api`.
  - **Page data:** `GET /api/v1/public/pages/{personal|open|edit|preview}/…` (the same model the API renders today, including `state: 'live'|'ended'`, `locked`, `movedTo` and the `og` block).
  - **Guest actions:** `POST /api/v1/public/rsvp`, `GET /api/v1/public/rsvp/:editToken`, `POST /api/v1/public/opened`, `POST /api/v1/public/unlock`, `GET /api/v1/songs/search`, `GET /api/v1/songs/artwork/…`, `GET /api/v1/public/helpers/:token`.
  - **Types** are generated from the **guest OpenAPI document**, `/guest-api-docs/swagger/api-json` (non-production only); never hand-write response types or edit the generated folder.
  - Responses are wrapped `{ success, statusCode, message, data }`; errors `{ success: false, statusCode, code, message, field? }`. Unwrap in one place. Show the API's `message` as is.
  - **Same origin for the guest's browser:** the browser calls `/api/v1/public/*` and `/api/v1/songs/*` on `my-ona.link`, proxied to the API (so the unlock cookie lands on this domain, there's no CORS, and the API's address stays private). Server-side fetches go straight to the API's internal address and forward the guest's unlock cookie, `User-Agent` and client IP. See BUILD-PLAN milestone 0.
- **Styling:** the prototype's CSS and its token system (`data-ona-theme` × `data-ona-palette` on the root, `--bg`, `--surface`, `--accent`, `--st1`…`--st6`, …), ported as plain CSS. Decide in milestone 0 whether Tailwind (installed by the template) stays; the prototype doesn't need it.
- **Fonts:** self-hosted, never a request to Google from a guest's phone. Fraunces from **ona-app's patched files** (`../ona-app/assets/fonts`, converted to woff2, as ona-frontend did): stock Fraunces drops the tone mark on Ọ̀ and Ẹ́. Manrope, and the three name styles (Great Vibes default, Pinyon Script, Fraunces italic). Subset to the scripts needed; only the invitation's chosen name style loads.
- **Images:** no raster art in the opening (DESIGN §15). Song artwork comes through the API's cache.

## Invariants (never break these)
1. **The page renders before the opening finishes.** The invitation is in the HTML underneath the cover; the opening never waits on the network. No dead frame.
2. **Previews and crawlers never count as opens.** The opened beacon fires from the client after render, never on the server, never on `/preview`, never for a link-preview crawler.
3. **No autoplay audio.** Music starts on the opening tap; "Open without music" is always there; audio bytes are 0 until that tap.
4. **Respect reduced motion** (DESIGN §8.4) and keep everything readable at 200% text zoom and 320px wide.
5. **Personal pages are private:** `Cache-Control: private, no-store`, `Referrer-Policy: no-referrer`, tokens never logged, never in analytics (there is none), never in an error report. Open-link pages may be cached briefly (60 s) and purged on publish.
6. **Every dead link is the same 404**, "This invitation isn't available": same page, status and size whether it's mistyped, removed, unpublished, suspended or another wedding's. Never say which.
7. **Never reveal a reply that isn't yours.** "Already replied" says where a fresh edit link went, never the reply itself.
8. **Zero third-party scripts and requests** on a guest page: no analytics, no Google Fonts, no song-catalogue calls from the browser.
9. **The invite never follows the OS dark mode.** Light or dark comes from the couple's theme.
10. **Performance budget (DESIGN §15):** first readable paint ≤ 2.5 s on a mid-range Android over 3G, the opening at 60 fps. Measure on a throttled profile before calling a milestone done.
11. **Show the API's error `message` as is,** inline under the step, saying what to do.

## Conventions
- Copy comes from DESIGN and the prototype word for word. Where a string isn't there, write it in the same voice (warm, plain, the couple talking to the guest) and flag it.
- CSS logical properties (`padding-inline-start`, not `padding-left`): RTL is coming (DESIGN §16).
- Small components, one job each; no abstraction before the second use. Don't add a dependency without saying why.
- Real `<button>`, `<a href>`, `<input>` + `<label>`; the cover is a modal dialog (focus on the medallion, Escape opens without music, focus to the names after opening).

## Commands
```bash
npm install
npm run dev        # http://localhost:3001 (the API is on 3000; set the port in milestone 0)
npm run build && npm start
npm run lint
```
- The API must be running (`../ona-api`: `npm run start:dev`) with demo data (`npm run seed-demo` there: the Tolu & Marco wedding).
- `npm run generate:sdk:local` (also `:staging`, `:prod`): regenerates `src/api/sdk/` from the guest OpenAPI document (gitignored; CI runs it before `next build`). Run it after `npm install` and whenever the API changes.
- `generate:sdk:prod` reads the spec from the API's Vercel preview, which has deployment protection on: set `API_DOCS_BYPASS` (the API project's Protection Bypass for Automation secret) in the environment, and in Vercel's env vars for the build.
- `API_INTERNAL_URL` (default `http://localhost:3000`): the API's address for server calls and the browser proxy.
