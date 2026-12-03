import { isDeadLink, getOpenPage } from '@/lib/page';
import { renderOg } from '@/lib/og-image';

/** The open link's preview image. Cached with the page (60 s) and refreshed when the API purges the page's tags. */
export async function GET(_: Request, { params }: RouteContext<'/i/[weddingSlug]/[invitationSlug]/og'>) {
  const { weddingSlug, invitationSlug } = await params;
  try {
    const result = await getOpenPage(weddingSlug, invitationSlug);
    if ('movedTo' in result) {
      return Response.redirect(new URL(`/i/${encodeURIComponent(result.movedTo)}/${encodeURIComponent(invitationSlug)}/og`, _.url), 308);
    }
    return await renderOg(result.page.og, 'public, max-age=60, s-maxage=60');
  } catch (e) {
    if (isDeadLink(e)) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    throw e;
  }
}
