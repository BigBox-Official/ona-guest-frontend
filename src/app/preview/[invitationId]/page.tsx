import { notFound } from 'next/navigation';
import { GuestPage } from '@/components/invite/GuestPage';
import { isPreviewTarget, type PreviewOptions } from '@/components/invite/preview';
import { getPreviewPage, isDeadLink } from '@/lib/page';

/**
 * `/preview/{invitationId}?t=`: the couple's draft, framed by the web app or phone app. Never cached, never counted
 * as an open, noindex, and only the web app's origin may frame it (next.config.ts). The token is a credential.
 *
 * The builder also passes `cover=hide` (open with no cover) and `focus={id}` (scroll to a section, instantly); see components/invite/preview.ts.
 */
export default async function PreviewPage({ params, searchParams }: PageProps<'/preview/[invitationId]'>) {
  const { invitationId } = await params;
  const { t, cover, focus } = await searchParams;
  if (typeof t !== 'string' || !t) notFound();
  let page;
  try {
    page = await getPreviewPage(invitationId, t);
  } catch (e) {
    if (isDeadLink(e)) notFound();
    throw e;
  }
  const preview: PreviewOptions = {
    coverHidden: cover === 'hide',
    focus: isPreviewTarget(focus) ? focus : null,
    parentOrigin: new URL(process.env.APP_BASE_URL ?? 'http://localhost:4200').origin,
  };
  return <GuestPage page={page} preview={preview} />;
}
