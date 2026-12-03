import 'server-only';
import { cache } from 'react';
import { helperInviteControllerCardV1 } from '@/api/sdk';
import { noHeaders } from '@/api/client';
import { unwrap } from '@/api/server';

/** The helper's card (names, first name, events: nothing else). Memoised per request: metadata and page share one call. */
export const getHelperCard = cache(async (token: string) =>
  unwrap(helperInviteControllerCardV1({ path: { token }, headers: noHeaders })),
);

/** Where a helper goes next: the couple's web app, which runs the sign-in. */
export const helperAppUrl = (token: string) =>
  `${(process.env.APP_BASE_URL ?? 'http://localhost:4200').replace(/\/$/, '')}/h/${encodeURIComponent(token)}`;
