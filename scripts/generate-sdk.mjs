// Fetches the guest OpenAPI document, then runs openapi-ts on the saved file.
//
// Why not let openapi-ts fetch it: when a build is refused (a WAF, a firewall, a wrong URL) it only says
// "Input request failed: 403 Unknown". This prints who answered and what they said.
//
//   node scripts/generate-sdk.mjs [url]       url, or OPENAPI_URL, or the local API
//   OPENAPI_AUTH_HEADER="x-name: value"       optional header, if the document is protected
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const url = process.argv[2] ?? process.env.OPENAPI_URL ?? 'http://localhost:3000/guest-api-docs/swagger/api-json';
const file = '.openapi/guest-api.json';
const headers = { accept: 'application/json', 'user-agent': 'ona-guest-frontend-build (sdk generation)' };
const auth = process.env.OPENAPI_AUTH_HEADER;
if (auth) {
  const i = auth.indexOf(':');
  headers[auth.slice(0, i).trim().toLowerCase()] = auth.slice(i + 1).trim();
}

const SHOWN = ['server', 'content-type', 'cf-ray', 'cf-mitigated', 'cf-cache-status', 'www-authenticate', 'x-vercel-id', 'retry-after'];
let text;
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const res = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(20_000) });
    const body = await res.text();
    if (res.ok) { text = body; break; }
    console.error(`\nOpenAPI fetch ${attempt}/3 failed: HTTP ${res.status} from ${new URL(url).origin}`);
    for (const h of SHOWN) if (res.headers.get(h)) console.error(`  ${h}: ${res.headers.get(h)}`);
    console.error(`  body: ${body.replace(/\s+/g, ' ').slice(0, 300)}`);
    if (res.headers.get('cf-mitigated') || /cloudflare/i.test(res.headers.get('server') ?? '')) {
      console.error('  -> Cloudflare answered, not the API. Look up this cf-ray in Cloudflare > Security > Events to see which rule fired.');
    }
    if (res.status < 500 && res.status !== 429) break; // a refusal won't change on retry
  } catch (e) {
    console.error(`\nOpenAPI fetch ${attempt}/3 failed: ${e instanceof Error ? e.message : e}${e instanceof Error && e.cause ? ` (${e.cause.code ?? e.cause})` : ''}`);
  }
  await new Promise((r) => setTimeout(r, 1500 * attempt));
}
if (!text) { console.error(`\nCould not fetch ${url}`); process.exit(1); }
JSON.parse(text); // fail here, clearly, if it isn't JSON
mkdirSync('.openapi', { recursive: true });
writeFileSync(file, text);
console.log(`OpenAPI document fetched from ${new URL(url).origin} (${Math.round(text.length / 1024)} KB)`);

const run = spawnSync('npx', ['openapi-ts'], { stdio: 'inherit', env: { ...process.env, OPENAPI_URL: file } });
process.exit(run.status ?? 1);
