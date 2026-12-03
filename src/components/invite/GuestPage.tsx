import type { Page } from '@/lib/page';
import { Invitation } from './Invitation';
import { EndedPage, LockedPage } from './StatePages';

/** One page model, four looks: ended, behind a code, or live. */
export function GuestPage({ page, editToken }: { page: Page; editToken?: string }) {
  if (page.state === 'ended') return <EndedPage page={page} />;
  if (page.locked) return <LockedPage page={page} />;
  return <Invitation page={page} editToken={editToken} />;
}
