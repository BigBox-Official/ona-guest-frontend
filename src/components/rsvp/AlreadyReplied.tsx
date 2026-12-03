'use client';

import { useEffect, useState } from 'react';
import type { ErrorResponseDto } from '@/api/sdk';

export type AlreadyState = { sentTo?: ErrorResponseDto['sentTo']; retryAfter?: number; at: number };

const COOLDOWN = 60; // seconds between sends: each message costs money, and the API limits it too

const channelWords = (s: NonNullable<AlreadyState['sentTo']>) =>
  s.channel === 'email'
    ? { what: 'This email address', by: 'by email', to: s.emailHint ? `to ${s.emailHint}` : '', where: 'your email' }
    : {
        what: 'This number',
        by: s.channel === 'whatsapp' ? 'by WhatsApp' : 'by text message',
        to: s.phoneEnding ? `to the number ending ${s.phoneEnding}` : '',
        where: s.channel === 'whatsapp' ? 'WhatsApp' : 'your messages',
      };

/**
 * `409 ALREADY_REPLIED` on an open link (DESIGN §19.16): a fact, not an error, so no red and no warning.
 * Never shows the existing reply: whoever typed the number may not own it (CLAUDE.md invariant 7).
 */
export function AlreadyReplied({
  state, couple, resending, onResend, onSomeoneElse,
}: {
  state: AlreadyState;
  couple: string;
  resending: boolean;
  onResend: () => void;
  onSomeoneElse: () => void;
}) {
  const wait = state.retryAfter ?? COOLDOWN;
  const [left, setLeft] = useState(wait);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil(wait - (Date.now() - state.at) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [wait, state.at]);

  const words = state.sentTo ? channelWords(state.sentTo) : null;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const label = state.retryAfter
    ? left > 0 ? `Try again in ${Math.ceil(left / 60)} min` : 'Send it again'
    : left > 0 ? `Send it again · ${clock}` : 'Send it again';

  return (
    <div className="already" role="status">
      <div className="already-box">
        <span className="already-check" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5 9.5 18 20 6" /></svg>
        </span>
        <h3>{words ? `${words.what} has already replied` : 'This contact has already replied'}</h3>
        {words ? (
          <p>We&apos;ve sent a link to change that reply {words.by} {words.to}.</p>
        ) : (
          <p>We&apos;ve already sent a link to change that reply. Check your messages and email.</p>
        )}
        <p className="small">Didn&apos;t get it? Check {words?.where ?? 'your messages'}, then try again {state.retryAfter ? 'later' : 'in a minute'}.</p>
      </div>
      <button type="button" className="btn" disabled={left > 0 || resending} onClick={onResend}>{label}</button>
      <button type="button" className="btn ghost" onClick={onSomeoneElse}>Someone else in my family is replying</button>
      <p className="small center">Questions? Ask {couple}.</p>
    </div>
  );
}
