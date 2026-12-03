import { notFound } from 'next/navigation';
import { GuestPage } from '@/components/invite/GuestPage';
import { getPreviewPage, isDeadLink } from '@/lib/page';

/**
 * `/preview/{invitationId}?t=`: the couple's draft, framed by the web app or phone app. Never cached, never counted
 * as an open, noindex, and only the web app's origin may frame it (next.config.ts). The token is a credential.
 */
export default async function PreviewPage({ params, searchParams }: PageProps<'/preview/[invitationId]'>) {
  const { invitationId } = await params;
  const { t } = await searchParams;
  if (typeof t !== 'string' || !t) notFound();
  let page;
  try {
    page = await getPreviewPage(invitationId, t);
  } catch (e) {
    if (isDeadLink(e)) notFound();
    throw e;
  }
  return <GuestPage page={page} />;
}
