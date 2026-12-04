/** The container's health check: this app is up. (It says nothing about the API, so a slow API never restarts it.) */
export function GET() {
  return new Response('ok', { headers: { 'Cache-Control': 'no-store' } });
}
