import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import {
  guestPagesControllerEditV1,
  guestPagesControllerOpenV1,
  guestPagesControllerPersonalV1,
  guestPagesControllerPreviewV1,
  type GuestPageEntity,
  type GuestPageMovedEntity,
} from '@/api/sdk';
import { noHeaders } from '@/api/client';
import { ApiError } from '@/api/errors';
import { guestHeaders, unwrap } from '@/api/server';

export type Page = GuestPageEntity;
export type PageResult = { page: Page } | { movedTo: string };

/** Next's fetch cache options; the SDK's option type doesn't carry `next`. */
const nextCache = (next: { revalidate: number; tags: string[] }) => ({ next }) as object;

const UNLOCK_COOKIE = 'ona_unlock_';

const asResult = (data: GuestPageEntity | GuestPageMovedEntity): PageResult =>
  'movedTo' in data ? { movedTo: data.movedTo } : { page: data };

/**
 * An open link's data, cached for 60 s and tagged so the API can purge it on publish (docs/API-REQUESTS.md §2).
 * This call never carries the guest's cookies or headers: a cached entry is shared, so it only ever holds the
 * page as a stranger sees it (a locked invitation answers `locked: true` and no content).
 */
async function cachedOpenPage(weddingSlug: string, invitationSlug: string, group?: string): Promise<PageResult> {
  const result = asResult(
    await unwrap(
      // The generated types mark `l` and `cookie` required (docs/API-REQUESTS.md §7); they are optional.
      guestPagesControllerOpenV1({
        path: { weddingSlug, invitationSlug },
        query: { l: group } as { l: string },
        headers: noHeaders,
        ...nextCache({ revalidate: 60, tags: [`open:${weddingSlug}:${invitationSlug}`, `wedding:${weddingSlug}`] }),
      }),
    ),
  );
  return result;
}

export const getOpenPage = cache(async (weddingSlug: string, invitationSlug: string, group?: string): Promise<PageResult> => {
  const result = await cachedOpenPage(weddingSlug, invitationSlug, group);
  if ('movedTo' in result || !result.page.locked) return result;
  // Behind a code: only a guest who unlocked it gets the page, so ask again with their cookie, uncached.
  const jar = await cookies();
  if (!jar.has(UNLOCK_COOKIE + result.page.invitationId)) return result;
  return asResult(
    await unwrap(
      guestPagesControllerOpenV1({
        path: { weddingSlug, invitationSlug },
        query: { l: group } as { l: string },
        headers: (await guestHeaders()) as { cookie: string },
      }),
    ),
  );
});

/** A personal link: private to the guest, never cached (CLAUDE.md invariant 5). */
export const getPersonalPage = cache(async (weddingSlug: string, token: string): Promise<PageResult> => {
  return asResult(
    await unwrap(
      guestPagesControllerPersonalV1({ path: { weddingSlug, token }, headers: await guestHeaders() }),
    ),
  );
});

export const getEditPage = cache(async (editToken: string): Promise<Page> =>
  unwrap(guestPagesControllerEditV1({ path: { editToken }, headers: await guestHeaders() })),
);

export const getPreviewPage = cache(async (invitationId: string, t: string): Promise<Page> =>
  unwrap(guestPagesControllerPreviewV1({ path: { invitationId }, query: { t }, headers: await guestHeaders() })),
);

/** Every dead link is the same page: the callers turn any NOT_FOUND into notFound(). */
export const isDeadLink = (e: unknown) => e instanceof ApiError && (e.status === 404 || e.code === 'NOT_FOUND');
