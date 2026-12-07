'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { rsvpControllerReplyV1, type ErrorResponseDto, type GuestReplyEntity } from '@/api/sdk';
import { noHeaders } from '@/api/client';
import { Art } from '@/components/art';
import { FIELD_ICON } from '@/components/art-data';
import { AlreadyReplied, type AlreadyState } from './AlreadyReplied';
import { Confirmation } from './Confirmation';
import { DietStep, GuestsStep } from './steps';
import { SongField } from './SongField';
import {
  buildPayload, draftFrom, flowFor, validate,
  type Ask, type Draft, type Target,
} from './model';

export type RsvpFormProps = {
  mode: 'personal' | 'open' | 'edit' | 'preview';
  target: Target;
  couple: string;
  allowance: number;
  guestName: string | null;
  members: GuestReplyEntity['members'];
  reply: GuestReplyEntity | null;
  ask: Ask;
  thanks: string | null;
  dayMonth: string | null;
};

type Errors = Partial<Record<'reply' | 'contact' | 'guests' | 'song', string>>;
const focusSoon = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const GENERIC = "We couldn't send your reply. Try again in a moment.";

export function RsvpForm(p: RsvpFormProps) {
  const router = useRouter();
  const asksContact = p.mode === 'open' || p.mode === 'edit';
  const earlier = p.reply && p.reply.response !== 'none' ? p.reply : null;
  const [draft, setDraft] = useState<Draft>(() => draftFrom(earlier, p.members, p.guestName, p.allowance));
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState<GuestReplyEntity | null>(earlier);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [already, setAlready] = useState<AlreadyState | null>(null);
  const [closed, setClosed] = useState<string | null>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const flow = useMemo(() => flowFor(draft.attending, p.allowance, p.ask), [draft.attending, p.allowance, p.ask]);
  const step = flow[Math.min(idx, flow.length - 1)];
  const last = idx >= flow.length - 1;
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const fail = (id: keyof Errors, message: string, focus?: string) => {
    setErrors({ [id]: message });
    if (focus) focusSoon(focus);
  };

  // A confirmation already on screen (an earlier reply) shouldn't steal focus; a new one should.
  useEffect(() => {
    if (done && doneRef.current && sending === false && doneRef.current.dataset.fresh === '1') {
      doneRef.current.focus({ preventScroll: true });
      doneRef.current.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
    }
  }, [done, sending]);

  async function send(over?: Draft) {
    if (sending) return;
    const d = over ?? draft;
    const where = step === 'song' ? 'song' : 'reply';
    if (p.mode === 'preview') return fail(where, 'This is a preview. Replies are turned off.');
    setSending(true);
    setErrors({});
    try {
      const { data, error, response } = await rsvpControllerReplyV1({
        body: buildPayload(d, p.target, p.ask, asksContact),
        headers: noHeaders,
      });
      if (response?.ok && data?.data) {
        setAlready(null);
        setDone(data.data as GuestReplyEntity);
        return;
      }
      const e = (error ?? {}) as Partial<ErrorResponseDto>;
      const message = e.message ?? GENERIC;
      if (response?.status === 403 && e.code === 'LOCKED') return router.refresh(); // back to the code screen
      if (response?.status === 409 && e.code === 'ALREADY_REPLIED') {
        setAlready({ message, sentTo: e.sentTo, retryAfter: e.retryAfter, at: Date.now() });
        return;
      }
      if (response?.status === 409 && e.code === 'RSVP_CLOSED') return setClosed(message);
      if (e.field?.startsWith('contact') && asksContact) {
        setIdx(0);
        return fail('contact', message, 'f-email');
      }
      if (e.field?.startsWith('members') && flow.includes('guests')) {
        setIdx(flow.indexOf('guests'));
        return fail('guests', message);
      }
      fail(where, message); // the API's own words, 429 and 503 included
    } catch {
      fail(where, "We couldn't send your reply. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  // A new step: focus moves to it (the control that was focused is gone), and its title scrolls into view.
  function goTo(next: number) {
    setIdx(next);
    requestAnimationFrame(() => {
      const step = document.querySelector<HTMLElement>('#rsvp-form .step');
      step?.focus({ preventScroll: true });
      step?.querySelector('legend')?.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = validate(step, draft, p.couple, asksContact);
    if (problem) return fail(problem.id, problem.message, problem.focus);
    setErrors({});
    if (!last) {
      goTo(idx + 1);
      return;
    }
    void send();
  }

  if (closed) {
    return <div className="note closed-note"><b>Replies are closed</b><span>{closed}</span></div>;
  }

  if (already) {
    return (
      <AlreadyReplied
        state={already}
        couple={p.couple}
        resending={sending}
        onResend={() => void send()}
        onSomeoneElse={() => {
          setAlready(null);
          setIdx(0);
          set({ email: '', phone: '' });
          focusSoon('f-email');
        }}
      />
    );
  }

  if (done) {
    return (
      <Confirmation
        ref={doneRef}
        reply={done}
        mode={p.mode}
        couple={p.couple}
        ask={p.ask}
        thanks={p.thanks}
        dayMonth={p.dayMonth}
        onChange={() => {
          // A brand-new open-link reply can't be changed from here: the link we sent can.
          if (p.mode === 'open') return false;
          const d = draftFrom(done, p.members, p.guestName, p.allowance);
          setDraft(d);
          setIdx(0);
          setDone(null);
          focusSoon('f-name');
          return true;
        }}
        fresh={done !== earlier}
      />
    );
  }

  const attendingNo = draft.attending === 'no';
  const submitLabel = attendingNo ? 'Send reply' : last && draft.attending === 'yes' ? 'Send RSVP' : 'Continue';
  const err = (id: keyof Errors) => errors[id] && <p className="err" id={`err-${id}`} role="alert">{errors[id]}</p>;

  return (
    <form className="rsvp" id="rsvp-form" onSubmit={onSubmit} noValidate>
      <div className="rsvp-top">
        <div className="progress" aria-hidden="true">
          {flow.map((_, i) => <i key={i} className={i <= idx ? 'done' : undefined} />)}
        </div>
        <span className="step-count" aria-live="polite">{flow.length > 1 ? `Step ${idx + 1} of ${flow.length}` : 'One step'}</span>
      </div>

      {step === 'reply' && (
        <fieldset className="step" tabIndex={-1}>
          <legend>Your reply</legend>
          <p className="quick">Takes about a minute</p>
          <div className="field">
            <label htmlFor="f-name">Your full name</label>
            <input
              className="input" id="f-name" name="name" autoComplete="name" value={draft.name}
              placeholder={p.guestName ? undefined : `So ${p.couple} know who replied`}
              onChange={(e) => set({ name: e.target.value })}
            />
          </div>
          <div className="choice-row" role="group" aria-label="Attendance">
            {([['yes', 'Joyfully accepts', "I'll be there"], ['no', 'Regretfully declines', "I can't make it"]] as const).map(([v, title, sub]) => (
              <button
                key={v} type="button" className="choice" id={`attend-${v}`} aria-pressed={draft.attending === v}
                onClick={() => { set({ attending: v }); setErrors({}); setIdx(0); }}
              >
                <b>{title}</b><small>{sub}</small>
              </button>
            ))}
          </div>
          {asksContact && draft.attending && (
            <div className="contact">
              <div>
                <p className="contact-title">How can {p.couple} reach you?</p>
                <p className="hint">
                  {attendingNo
                    ? 'Optional. Leave a way to reach you if you’d like to hear about any changes.'
                    : 'Email or phone, one is enough. Only used for wedding updates.'}
                </p>
              </div>
              <div className="field">
                <label htmlFor="f-email">Email <span className="opt">(optional if you add a phone)</span></label>
                <div className="with-ico">
                  <Art markup={FIELD_ICON.mail} />
                  <input
                    className="input" id="f-email" type="email" inputMode="email" autoComplete="email"
                    placeholder="name@example.com" value={draft.email} onChange={(e) => set({ email: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="f-phone">Phone or WhatsApp <span className="opt">(include country code)</span></label>
                <div className="with-ico">
                  <Art markup={FIELD_ICON.phone} />
                  <input
                    className="input" id="f-phone" type="tel" inputMode="tel" autoComplete="tel"
                    placeholder="+234 803 000 0000" value={draft.phone} onChange={(e) => set({ phone: e.target.value })}
                  />
                </div>
              </div>
              {err('contact')}
            </div>
          )}
          {attendingNo && (
            <div className="field">
              <label htmlFor="f-decline">A note for {p.couple} <span className="opt">(optional)</span></label>
              <textarea
                className="input" id="f-decline" placeholder="We'll miss you two. Congratulations!"
                value={draft.declineNote} onChange={(e) => set({ declineNote: e.target.value })}
              />
            </div>
          )}
          {err('reply')}
        </fieldset>
      )}

      {step === 'guests' && (
        <GuestsStep draft={draft} allowance={p.allowance} set={set} error={err('guests')} />
      )}
      {step === 'diet' && <DietStep draft={draft} set={set} />}

      {step === 'song' && (
        <fieldset className="step" tabIndex={-1}>
          <legend>{p.ask.song ? 'Get the dance floor going' : 'Anything to add?'}</legend>
          {p.ask.song && (
            <SongField
              text={draft.songText} pick={draft.songPick}
              onText={(songText) => set({ songText })} onPick={(songPick) => set({ songPick })}
            />
          )}
          {p.ask.note && (
            <div className="field">
              <label htmlFor="f-msg">A note for {p.couple} <span className="opt">(optional)</span></label>
              <textarea
                className="input" id="f-msg" placeholder="Write a few words" maxLength={1000}
                value={draft.note} onChange={(e) => set({ note: e.target.value })}
              />
            </div>
          )}
          {err('song')}
        </fieldset>
      )}

      <div className="nav">
        {idx > 0 && <button type="button" className="btn ghost" onClick={() => { setErrors({}); goTo(idx - 1); }}>Back</button>}
        <button type="submit" className="btn" disabled={sending}>{submitLabel}</button>
      </div>
    </form>
  );
}
