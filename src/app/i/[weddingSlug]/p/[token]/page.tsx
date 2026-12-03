import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { GuestPage } from '@/components/invite/GuestPage';
import { getPersonalPage, isDeadLink } from '@/lib/page';
import { ogMetadata } from '@/lib/og-meta';

export async function generateMetadata({ params }: PageProps<'/i/[weddingSlug]/p/[token]'>): Promise<Metadata> {
  const { weddingSlug, token } = await params;
  try {
    const result = await getPersonalPage(weddingSlug, token);
    return 'movedTo' in result ? {} : ogMetadata(result.page.og, `/i/${encodeURIComponent(weddingSlug)}/p/${encodeURIComponent(token)}/og`);
  } catch {
    return {};
  }
}

/** `/i/{weddingSlug}/p/{token}`: a guest's own link. Private: never cached, tokens never logged. */
export default async function PersonalInvitePage({ params }: PageProps<'/i/[weddingSlug]/p/[token]'>) {
  const { weddingSlug, token } = await params;
  let result;
  try {
    result = await getPersonalPage(weddingSlug, token);
  } catch (e) {
    if (isDeadLink(e)) notFound();
    throw e;
  }
  if ('movedTo' in result) permanentRedirect(`/i/${encodeURIComponent(result.movedTo)}/p/${encodeURIComponent(token)}`);
  return <GuestPage page={result.page} />;
}
