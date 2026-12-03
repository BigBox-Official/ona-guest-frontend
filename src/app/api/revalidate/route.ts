import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';

/**
 * The API calls this when something a guest sees changes (docs/API-REQUESTS.md §2): publish, a name or link
 * name change, suspend and lift, the retention purge. Body `{ tags: string[] }`; header `x-ona-revalidate`
 * holds the shared secret. Open-link pages also expire on their own after 60 s, the backstop for changes
 * the API doesn't announce. Nothing here is logged: tags can hold slugs.
 */
const MAX_TAGS = 200;

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export async function POST(request: Request) {
  const secret = process.env.GUEST_REVALIDATE_SECRET;
  const given = request.headers.get('x-ona-revalidate') ?? '';
  // No secret configured means the route is off, not open.
  if (!secret || !same(given, secret)) return new Response(null, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  const tags = typeof body === 'object' && body !== null && Array.isArray((body as { tags?: unknown }).tags) ? (body as { tags: unknown[] }).tags : null;
  if (!tags || tags.length > MAX_TAGS || !tags.every((t): t is string => typeof t === 'string' && t.length > 0 && t.length <= 256)) {
    return new Response(null, { status: 400 });
  }
  // `expire: 0`: the next request waits for fresh data, so a publish is never served stale.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return new Response(null, { status: 204 });
}
