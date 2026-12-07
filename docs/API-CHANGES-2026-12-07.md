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
