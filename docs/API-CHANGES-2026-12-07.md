# API changes, 7 Dec 2026: the edit link on the confirmation

From the ona-api session. Regenerate the SDK.

## `editLink` on a new open-link reply

`POST /public/rsvp` with `openLinkCode` now answers with `editLink`, the full link to change that reply. In production there is no WhatsApp or SMS provider yet, so for a guest who gives only a phone number **this is the only time they get it**.

In `Confirmation.tsx`, when `reply.editLink` is there:
- show it, with a Copy button and: "Save this private link to change your reply later. We only show it here."
- keep the "We've sent a link to…" line only for what is in `editLinkSentTo` (it can be empty);
- "Change my response" can go to `editLink` instead of saying "open the link we sent you".

It is a credential: don't log it, send it to analytics, put it in a URL of your own or store it on the server.

## `409 ALREADY_REPLIED` when nothing was sent

The body then has neither `sentTo` (and may have `retryAfter`). `AlreadyReplied.tsx` currently says "We've already sent a link" in that case, which may be untrue. Show the API's `message` instead, and drop "check your messages".

## Helper card for used and expired invites (8 Dec 2026)

`GET /api/v1/public/helpers/{token}/card` used to answer `404` once an invite was used or expired, so `/h/{token}` showed a dead link instead of sending the person to the web app, which explains what happened. It now answers `200` with `nameA` and `nameB`, `firstName: null` and `events: []`. The response shape is unchanged, and the redirect needs no change.

**Optional copy fix:** with no `firstName`, the preview text reads "You, you've been asked to help. No app needed." (`src/app/h/[token]/page.tsx`). When `firstName` is null and `events` is empty, show something neutral such as "Open this to see your invite." An open invite can also have no events (a co-host or planner with no events yet), so keep that wording true for both.
