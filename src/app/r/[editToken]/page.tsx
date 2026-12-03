import { notFound } from 'next/navigation';
import { GuestPage } from '@/components/invite/GuestPage';
import { getEditPage, isDeadLink } from '@/lib/page';

/** `/r/{editToken}`: an open-link guest changing their reply. Private: never cached, never counted as an open. */
export default async function EditReplyPage({ params }: PageProps<'/r/[editToken]'>) {
  const { editToken } = await params;
  let page;
  try {
    page = await getEditPage(editToken);
  } catch (e) {
    if (isDeadLink(e)) notFound();
    throw e;
  }
  return <GuestPage page={page} editToken={editToken} />;
}
