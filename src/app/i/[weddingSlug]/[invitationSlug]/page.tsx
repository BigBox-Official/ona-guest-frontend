import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { GuestPage } from '@/components/invite/GuestPage';
import { getOpenPage, isDeadLink } from '@/lib/page';
import { ogMetadata } from '@/lib/og-meta';

export async function generateMetadata({ params, searchParams }: PageProps<'/i/[weddingSlug]/[invitationSlug]'>): Promise<Metadata> {
  const { weddingSlug, invitationSlug } = await params;
  const { l } = await searchParams;
  try {
    const result = await getOpenPage(weddingSlug, invitationSlug, typeof l === 'string' ? l : undefined);
    return 'movedTo' in result ? {} : ogMetadata(result.page.og, `/i/${encodeURIComponent(weddingSlug)}/${encodeURIComponent(invitationSlug)}/og`);
  } catch {
    return {}; // the page itself answers dead links; the head says nothing
  }
}

/** `/i/{weddingSlug}/{invitationSlug}`, and `?l={code}` for a group's link. */
export default async function OpenInvitePage({ params, searchParams }: PageProps<'/i/[weddingSlug]/[invitationSlug]'>) {
  const { weddingSlug, invitationSlug } = await params;
  const { l } = await searchParams;
  const group = typeof l === 'string' ? l : undefined;
  let result;
  try {
    result = await getOpenPage(weddingSlug, invitationSlug, group);
  } catch (e) {
    if (isDeadLink(e)) notFound(); // the one 404 for every dead link
    throw e;
  }
  // A renamed wedding link: the same invitation under its new name (308, the permanent redirect Next sends).
  if ('movedTo' in result) {
    permanentRedirect(`/i/${encodeURIComponent(result.movedTo)}/${encodeURIComponent(invitationSlug)}${group ? `?l=${encodeURIComponent(group)}` : ''}`);
  }
  return <GuestPage page={result.page} />;
}
