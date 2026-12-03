import type { Page } from '@/lib/page';
import { fullDate } from '@/lib/format';
import { KICKER } from '@/components/art-data';
import { coupleOf } from '@/lib/invite';
import { RsvpForm } from '@/components/rsvp/RsvpForm';
import { Strip } from './parts';

/** The RSVP strip: the form, or the couple's message when the link isn't taking replies. */
export function RsvpSection({ page, index, editToken }: { page: Page; index: number; editToken?: string }) {
  const replyBy = page.invitation.content?.rsvp.replyBy;
  const target =
    page.mode === 'personal' ? { token: page.token }
    : page.mode === 'open' ? { openLinkCode: page.openLinkCode }
    : page.mode === 'edit' ? { editToken }
    : {};
  return (
    <Strip
      id="rsvp" index={index} kicker={KICKER.rsvp} label="RSVP" heading="Will you be there?"
      lede={replyBy ? `Please reply by ${fullDate(replyBy)}` : undefined}
    >
      {page.closedMessage ? (
        <div className="note closed-note"><b>Replies are closed</b><span>{page.closedMessage}</span></div>
      ) : (
        <RsvpForm
          mode={page.mode}
          target={target}
          couple={coupleOf(page)}
          allowance={page.allowance ?? 0}
          guestName={page.guestName ?? null}
          members={page.members ?? []}
          reply={page.reply ?? null}
          ask={page.ask ?? { dietary: false, song: false, note: false }}
          thanks={page.thanks ?? null}
          dayMonth={page.event?.dayMonth ?? null}
        />
      )}
    </Strip>
  );
}
