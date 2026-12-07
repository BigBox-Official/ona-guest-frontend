'use client';

import { useState, type Ref } from 'react';
import type { GuestReplyEntity } from '@/api/sdk';
import { Art } from '@/components/art';
import { DONE_MARK, FIELD_ICON } from '@/components/art-data';
import { CopyButton } from '@/components/invite/CopyButton';
import { SongArt } from './SongField';
import { DIET_LABEL, type Ask } from './model';

/** The confirmation, from what the server saved (never from what was typed). */
export function Confirmation({
  ref, reply, mode, couple, ask, thanks, dayMonth, onChange, fresh,
}: {
  ref: Ref<HTMLDivElement>;
  reply: GuestReplyEntity;
  mode: 'personal' | 'open' | 'edit' | 'preview';
  couple: string;
  ask: Ask;
  thanks: string | null;
  dayMonth: string | null;
  /** Reopens the form; returns false when this reply can't be changed from here. */
  onChange: () => boolean;
  fresh: boolean;
}) {
  const [blocked, setBlocked] = useState(false);
  const [you, ...guests] = reply.members;
  const first = (you?.name ?? '').split(' ')[0];
  const attending = reply.response === 'attending';
  const opensContact = mode === 'open' || mode === 'edit';
  const contact = reply.contact;
  const sentTo = reply.editLinkSentTo ?? [];
  // A credential, given once, for a new open-link reply: shown and copied, never logged or stored.
  const editLink = reply.editLink;

  const title = attending
    ? guests.length ? `You're on the list, party of ${guests.length + 1}` : "You're on the list"
    : 'Thank you for letting us know';
  const sub = attending
    ? (thanks ?? (dayMonth ? `See you on ${dayMonth}, ${first}.` : `See you there, ${first}.`))
    : `${couple} will miss you. Your reply has been sent.`;

  const rows: [string, React.ReactNode][] = [];
  if (attending) {
    rows.push(['Coming', reply.members.map((m, i) => m.name + (i && m.type === 'child' ? ' (child)' : '')).join(', ')]);
    if (ask.dietary) {
      const diets = reply.members
        .map((m) => {
          const all = [
            ...m.diet.filter((d) => d !== 'other').map((d) => DIET_LABEL.get(d) ?? d),
            ...(m.diet.includes('other') && m.dietNote ? [m.dietNote] : []),
          ];
          return all.length ? `${m.name.split(' ')[0]}: ${all.join(', ')}` : null;
        })
        .filter((x): x is string => !!x);
      rows.push(['Dietary', diets.length ? diets.map((x, i) => <span key={i}>{i > 0 && <br />}{x}</span>) : 'None']);
    }
    const song = reply.song;
    if (song?.title) {
      rows.push(['Song', <span className="song-sum" key="s"><SongArt title={song.title} artworkUrl={song.artworkUrl} size="sm" /><span>{song.title}<br /><span className="muted">{song.artist ?? ''}</span></span></span>]);
    } else if (song?.rawText) {
      rows.push(['Song', <span key="s">{song.rawText}<br /><span className="muted">As typed</span></span>]);
    }
  }
  if (reply.message) rows.push(['Note', reply.message]);
  if (opensContact && (contact?.email || contact?.phone)) {
    rows.push(['Contact', (
      <span className="stack" key="c">
        {contact.email && <span className="c-line"><Art markup={FIELD_ICON.mail} /><span><span className="sr-only">Email: </span>{contact.email}</span></span>}
        {contact.phone && <span className="c-line"><Art markup={FIELD_ICON.phone} /><span><span className="sr-only">Phone: </span>{contact.phone}</span></span>}
      </span>
    )]);
  }

  const editLine = blocked
    ? 'To change your reply, open the link we sent you.'
    : mode === 'personal'
      ? 'Plans changed? Open this same link to update your reply.'
      : mode === 'edit'
        ? 'Plans changed? Open the link we sent you to update your reply.'
        : sentTo.length === 2
          ? "We've sent a link to your email and phone so you can update your reply any time."
          : sentTo.length === 1
            ? `We've sent a link to ${sentTo[0] === 'email' ? contact?.email : contact?.phone} so you can update your reply any time.`
            : '';

  return (
    <div className="done" ref={ref} tabIndex={-1} data-fresh={fresh ? '1' : '0'}>
      <Art markup={DONE_MARK} />
      <h3>{title}</h3>
      <p className="muted">{sub}</p>
      {rows.length > 0 && (
        <dl className="summary">
          {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
      {editLine && <p className="done-edit" aria-live="polite">{editLine}</p>}
      {editLink && (
        <div className="edit-link">
          <p>Save this private link to change your reply later. We only show it here.</p>
          <a href={editLink}>{editLink}</a>
          <CopyButton value={editLink} label="Copy link" className="btn small ghost" />
        </div>
      )}
      {editLink ? (
        <a className="link-btn" href={editLink}>Change my response</a>
      ) : (
        <button type="button" className="link-btn" onClick={() => { if (!onChange()) setBlocked(true); }}>
          Change my response
        </button>
      )}
    </div>
  );
}
