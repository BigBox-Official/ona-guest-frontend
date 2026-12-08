import type { NextConfig } from 'next';

// The API's internal address (server-side calls and the proxy below). Never reaches a guest's browser.
const API = process.env.API_INTERNAL_URL ?? 'http://localhost:3000';

// No cacheComponents: with it the shell is sent first with a 200, so a dead link could never be a real
// 404 (CLAUDE.md invariant 6: same page, status and size). Open-link data is cached with fetch revalidation.
const nextConfig: NextConfig = {
  reactCompiler: true,
  // The link-preview image reads its TTF fonts from disk at request time; the tracer can't see that, so name them.
  outputFileTracingIncludes: { '/i/**': ['./src/og-fonts/**'] },
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  // Guest pages: never send the link on (the token is in it), never indexed. Personal, edit and helper pages are
  // private (the token is a credential): no shared cache may keep them (CLAUDE.md invariant 5).
  async headers() {
    // The Content-Security-Policy (with its nonce and frame-ancestors) is set per request in src/proxy.ts.
    const guest = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ];
    const priv = { key: 'Cache-Control', value: 'private, no-store' };
    return [
      { source: '/i/:wedding/:inv', headers: [...guest] },
      { source: '/i/:wedding/p/:token', headers: [...guest, priv] },
      { source: '/r/:path*', headers: [...guest, priv] },
      { source: '/preview/:path*', headers: [...guest, priv] },
      { source: '/h/:path*', headers: [...guest, priv] },
    ];
  },
  // Same origin for the guest's browser: the unlock cookie lands on this domain, no CORS.
  // docs/API-REQUESTS.md §1: the API must trust this app as a proxy for client IPs.
  async rewrites() {
    return [
      { source: '/api/v1/public/:path*', destination: `${API}/api/v1/public/:path*` },
      { source: '/api/v1/songs/:path*', destination: `${API}/api/v1/songs/:path*` },
    ];
  },
};

export default nextConfig;
