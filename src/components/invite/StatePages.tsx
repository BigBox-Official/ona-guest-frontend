import type { Page } from '@/lib/page';
import { initial, longDate } from '@/lib/format';
import { coupleOf } from '@/lib/invite';
import { Frame, Names, WeaveBand } from './Frame';
import { UnlockForm } from './UnlockForm';

/** "Code to open": only the names and a code box until it's unlocked. */
export function LockedPage({ page }: { page: Page }) {
  const inv = page.invitation;
  return (
    <Frame invitation={inv} className="locked-body">
      <main className="unlock">
        <WeaveBand />
        <div className="unlock-card">
          <p className="eyebrow">You&apos;re invited</p>
          <Names a={inv.nameA} b={inv.nameB} />
          <p className="hint">
            This invitation needs a code. You&apos;ll find it in the message from {coupleOf(page)}.
          </p>
          <UnlockForm invitationId={page.invitationId} />
        </div>
      </main>
    </Frame>
  );
}

/**
 * After the event (DESIGN §19.17): signed like a card, in the invitation's look. A first version, checked
 * against ona-guest-states.html in milestone 3.
 */
export function EndedPage({ page }: { page: Page }) {
  const inv = page.invitation;
  const date = !page.locked && inv.event?.date;
  const thanks = (!page.locked && page.thanks) || 'Thank you for celebrating with us.';
  return (
    <Frame invitation={inv} className="locked-body">
      <main className="unlock ended">
        <WeaveBand />
        <div className="unlock-card">
          <span className="ended-ring" aria-hidden="true">{initial(inv.nameA)}&amp;{initial(inv.nameB)}</span>
          <p className="eyebrow">With thanks</p>
          <Names a={inv.nameA} b={inv.nameB} />
          {date && page.event && <p className="ended-when">{page.event.label} · {longDate(date)}</p>}
          <span className="ended-rule" aria-hidden="true" />
          {page.greeting && <p className="ended-dear">Dear {page.greeting},</p>}
          <p className="ended-thanks">{thanks}</p>
          <p className="ended-sig" aria-hidden="true">{inv.nameA} &amp; {inv.nameB}</p>
          <p className="ended-made">Made with <a href="https://onarsvp.com" rel="noopener">Ọ̀nà</a></p>
        </div>
      </main>
    </Frame>
  );
}
