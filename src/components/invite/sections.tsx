import type { Page } from '@/lib/page';
import { Art } from '@/components/art';
import { ACCOUNT_ICON, giftIcon, giftIconOrDefault, KICKER } from '@/components/art-data';
import { clockTime, fullDate, groupDigits, money, timeWithZone } from '@/lib/format';
import { Countdown } from './Countdown';
import { CopyButton } from './CopyButton';
import { LocalTime } from './LocalTime';
import { Paragraphs, Strip } from './parts';

type Invitation = Page['invitation'];
type Content = NonNullable<Invitation['content']>;
// The API sends only the sections a guest should see (on and filled in), so each component gets its own.
type Section<K extends keyof Content> = { index: number } & { [P in K]: NonNullable<Content[P]> };

const HEX = /^#[0-9A-Fa-f]{6}$/;

export function WhenSection({ index, invitation, startsAt, hasTime, replyBy }: {
  index: number; invitation: Invitation; startsAt: number | null; hasTime: boolean; replyBy?: string | null;
}) {
  const event = invitation.event;
  const start = invitation.content?.where?.startTime;
  const startLabel = event && ['reception', 'other'].includes(event.kind) ? 'Starts' : 'Ceremony';
  const date = event?.date ?? null;
  const timezone = event?.timezone ?? 'UTC';
  return (
    <Strip
      id="when" index={index} kicker={KICKER.when} label="When"
      heading={date ? fullDate(date) : 'Date to be announced'}
      lede={date ? undefined : "We'll share the date soon."}
    >
      {startsAt && date && <Countdown startsAt={startsAt} />}
      {(start || replyBy) && (
        <dl className="facts">
          {start && (
            <div className="fact">
              <dt>{startLabel}</dt>
              <dd>
                {timeWithZone(date, start, timezone)}
                {startsAt && hasTime && <LocalTime startsAt={startsAt} timezone={timezone} />}
              </dd>
            </div>
          )}
          {replyBy && (
            <div className="fact"><dt>Reply by</dt><dd>{fullDate(replyBy)}</dd></div>
          )}
        </dl>
      )}
    </Strip>
  );
}

export function WhereSection({ index, where }: Section<'where'>) {
  const place = [where.venue, where.address].filter(Boolean).join(', ');
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
  return (
    <Strip id="where" index={index} kicker={KICKER.where} label="Where" heading={where.venue as string}>
      {where.address && <p className="venue-name">{where.address}</p>}
      {where.notes && <p className="addr">{where.notes}</p>}
      <div className="actions">
        {where.showMaps && (
          <a className="btn small" href={maps} target="_blank" rel="noopener noreferrer">Open in Maps</a>
        )}
        <CopyButton value={place} label="Copy address" className="btn small ghost" />
      </div>
    </Strip>
  );
}

export function DaySection({ index, day }: Section<'day'>) {
  const items = day.items;
  // Sorted by time when every moment has one; otherwise the couple's order.
  const ordered = items.every((i) => i.time) ? [...items].sort((a, b) => (a.time as string).localeCompare(b.time as string)) : items;
  return (
    <Strip id="day" index={index} kicker={KICKER.day} label="The day" heading="Order of celebration">
      <ol className="timeline">
        {ordered.map((item, i) => (
          <li key={i}>
            <time>{item.time ? clockTime(item.time) : ''}</time>
            <div>
              <h3>{item.title}</h3>
              {item.note && <p>{item.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </Strip>
  );
}

export function DressSection({ index, dress }: Section<'dress'>) {
  const swatches = dress.swatches;
  return (
    <Strip id="dress" index={index} kicker={KICKER.dress} label="Dress code" heading={dress.code as string}>
      <Paragraphs text={dress.guidance} className="body-copy" />
      {swatches.length > 0 && (
        <div className="swatches" aria-label="Suggested colours">
          {swatches.map(({ hex, name }) => (
            <div className="sw" key={hex}>
              <span style={{ background: HEX.test(hex) ? hex : '#ccc' }} />
              {name}
            </div>
          ))}
        </div>
      )}
    </Strip>
  );
}

export function AsoebiSection({ index, asoebi: aso }: Section<'asoebi'>) {
  return (
    <Strip
      id="aso" index={index} kicker={KICKER.asoebi} label={aso.title?.trim() || 'Aso-ebi'}
      heading="Wear the family colours" lede="Optional, and very much appreciated"
    >
      <div className="list">
        <div className="item">
          <h3>{aso.fabric}</h3>
          {aso.price && (
            <p className="price">
              {money(aso.price.amount, aso.price.currency)}
              {aso.priceUnit && <> <small>{aso.priceUnit}</small></>}
            </p>
          )}
        </div>
      </div>
      {aso.orderBy && <p className="order-by"><b>Order by {fullDate(aso.orderBy)}</b></p>}
      {aso.howToOrder && (
        <details className="disc">
          <summary><span className="grow">How to order and pay<small>For guests ordering aso-ebi</small></span></summary>
          <div className="disc-body"><Paragraphs text={aso.howToOrder} /></div>
        </details>
      )}
    </Strip>
  );
}

export function StaySection({ index, stay }: Section<'stay'>) {
  return (
    <Strip id="stay" index={index} kicker={KICKER.stay} label="Stay" heading="Stay close by">
      <div className="list">
        {stay.places.map((place, i) => (
          <div className="item" key={i}>
            <h3>{place.name}</h3>
            {place.description && <p className="meta">{place.description}</p>}
            {place.bookingCode && (
              <dl className="kv">
                <div>
                  <dt>Booking code</dt>
                  <dd>{place.bookingCode} <CopyButton value={place.bookingCode} /></dd>
                </div>
              </dl>
            )}
            {place.mapsUrl && (
              <div className="actions">
                <a className="btn small ghost" href={place.mapsUrl} target="_blank" rel="noopener noreferrer">Open in Maps</a>
              </div>
            )}
          </div>
        ))}
      </div>
    </Strip>
  );
}

function Kv({ label, value, copy }: { label: string; value?: string | null; copy?: boolean }) {
  if (!value) return null;
  return (
    <div>
      <dt>{label}</dt>
      <dd>{copy ? groupDigits(value) : value}{copy && <> <CopyButton value={value.replace(/\s+/g, '')} /></>}</dd>
    </div>
  );
}

export function GiftsSection({ index, gifts, currency }: Section<'gifts'> & { currency?: string }) {
  const { ideas, accounts } = gifts;
  return (
    <Strip
      id="gifts" index={index} kicker={KICKER.gifts} label="Gifts"
      heading="Your presence is the gift" lede="If you'd like to give something more"
    >
      {ideas.length > 0 && (
        <>
          <p className="label">Gift ideas</p>
          <ul className="ideas">
            {ideas.map((idea, i) => (
              <li className="idea" key={i}>
                <span className="idea-ico" aria-hidden="true"><Art markup={giftIcon(giftIconOrDefault(idea.icon))} /></span>
                <div><b>{idea.name}</b>{idea.note && <span>{idea.note}</span>}</div>
                {idea.url ? <a href={idea.url} target="_blank" rel="noopener noreferrer">View ↗</a> : <span />}
              </li>
            ))}
          </ul>
        </>
      )}
      {accounts.length > 0 && (
        <>
          <p className="label label-gap">Prefer to give cash?</p>
          {accounts.map((account, i) => (
            <details className="disc" key={i}>
              <summary>
                <Art markup={account.currency === currency ? ACCOUNT_ICON.local : ACCOUNT_ICON.abroad} />
                <span className="grow">{account.label || `${account.currency} account`}<small>{account.bank}</small></span>
              </summary>
              <div className="disc-body">
                <dl className="kv">
                  <Kv label="Bank" value={account.bank} />
                  <Kv label="Account" value={account.accountNumber} copy />
                  <Kv label="Sort code" value={account.sortCode} copy />
                  <Kv label="Routing" value={account.routing} copy />
                  <Kv label="IBAN" value={account.iban} copy />
                  <Kv label="Name" value={account.accountName} />
                  <Kv label="Reference" value={account.reference} />
                </dl>
              </div>
            </details>
          ))}
        </>
      )}
    </Strip>
  );
}

export function FaqSection({ index, faq }: Section<'faq'>) {
  return (
    <Strip id="faq" index={index} kicker={KICKER.faq} label="Questions" heading="Good to know">
      <div className="faq">
        {faq.items.map((item, i) => (
          <details key={i}>
            <summary>{item.question}</summary>
            <Paragraphs text={item.answer} />
          </details>
        ))}
      </div>
    </Strip>
  );
}
