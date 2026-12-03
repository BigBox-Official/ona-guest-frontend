import { NextResponse, type NextRequest } from 'next/server';

/**
 * The strict Content-Security-Policy (CLAUDE.md invariant 8: nothing third-party on a guest page).
 *
 * Scripts run only with this request's nonce ('strict-dynamic' lets those load Next's own chunks). Everything
 * else is our own origin, plus the audio origin(s) the couple's track is served from. Inline `style` attributes
 * are allowed (components set CSS variables for colours); inline `<style>` and scripts are not.
 *
 * Every guest route is rendered per request, so a nonce costs nothing in caching (cacheComponents is off).
 */
const app = new URL(process.env.APP_BASE_URL ?? 'http://localhost:4200').origin;
// Where the music files live (Ona's own storage/CDN), comma separated. Empty: same origin only.
const media = (process.env.GUEST_MEDIA_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const dev = process.env.NODE_ENV === 'development';
const https = (process.env.PUBLIC_BASE_URL ?? '').startsWith('https://');

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  // Only the builder's preview may be framed, and only by the couple web app.
  const framed = request.nextUrl.pathname.startsWith('/preview/') ? app : "'none'";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `media-src 'self' ${media.join(' ')}`.trim(),
    `connect-src 'self'${dev ? ' ws:' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${framed}`,
    ...(https && !dev ? ['upgrade-insecure-requests'] : []),
  ].join('; ');

  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: not the API proxy, static files, or the generated preview images.
      source: '/((?!api|_next/static|_next/image|favicon.ico|.*/og$).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
