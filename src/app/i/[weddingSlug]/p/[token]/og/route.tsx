import { isDeadLink, getPersonalPage } from '@/lib/page';
import { renderOg } from '@/lib/og-image';

/** A guest's own preview image ("For Amara + 2"). Private like the page: the token is in the path, nothing is shared or cached. */
export async function GET(req: Request, { params }: RouteContext<'/i/[weddingSlug]/p/[token]/og'>) {
  const { weddingSlug, token } = await params;
  try {
    const result = await getPersonalPage(weddingSlug, token);
    if ('movedTo' in result) {
      return Response.redirect(new URL(`/i/${encodeURIComponent(result.movedTo)}/p/${encodeURIComponent(token)}/og`, req.url), 308);
    }
    return await renderOg(result.page.og, 'private, no-store');
  } catch (e) {
    if (isDeadLink(e)) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    throw e;
  }
}
