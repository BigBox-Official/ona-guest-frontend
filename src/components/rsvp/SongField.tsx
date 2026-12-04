'use client';

import { useId, useRef, useState } from 'react';
import { songsControllerSearchV1, type SongMatchEntity } from '@/api/sdk';
import { Art } from '@/components/art';
import { FIELD_ICON } from '@/components/art-data';

/** Song request: search through our own API (never a third party), with free text always allowed (DESIGN §11.5). */
type Option = { kind: 'track'; t: SongMatchEntity } | { kind: 'typed'; raw: string };

const TILE = [
  ['#B4532A', '#8E3F1F'], ['#1F1B16', '#6E4A5E'], ['#4F6B45', '#2F4A35'], ['#D9A441', '#B4532A'],
  ['#3A4A8C', '#1E2A5A'], ['#7A8B6F', '#3F5A37'], ['#6E4A5E', '#B5643C'],
];
const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const initials = (title: string) =>
  title.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase();

/** Woven-gradient tile with the title's initials; the artwork, when it loads, covers it. */
export function SongArt({ title, artworkUrl, size = '' }: { title: string; artworkUrl?: string | null; size?: '' | 'lg' | 'sm' }) {
  const [a, b] = TILE[[...title].reduce((h, c) => h + c.charCodeAt(0), 0) % TILE.length];
  const [failed, setFailed] = useState(false);
  return (
    <span className={`art ${size}`} style={{ '--a': a, '--b': b } as React.CSSProperties} aria-hidden="true">
      {initials(title)}
      {artworkUrl && !failed && (
        // eslint-disable-next-line @next/next/no-img-element -- tiny provider thumbnails served by our API's cache
        <img src={artworkUrl} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      )}
    </span>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  const first = query.trim().split(/\s+/)[0] ?? '';
  const i = first ? norm(text).indexOf(norm(first)) : -1;
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + first.length)}</mark>{text.slice(i + first.length)}</>;
}

export function SongField({
  text, pick, onText, onPick,
}: {
  text: string;
  pick: SongMatchEntity | null;
  onText: (text: string) => void;
  onPick: (pick: SongMatchEntity | null) => void;
}) {
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const change = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<SongMatchEntity[] | null>(null); // null: searching
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState('');

  const options: Option[] = [...(hits ?? []).map((t) => ({ kind: 'track' as const, t })), { kind: 'typed' as const, raw: query.trim() }];
  const optId = (i: number) => `${uid}-o${i}`;

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function search(value: string) {
    controller.current?.abort();
    const ctl = (controller.current = new AbortController());
    songsControllerSearchV1({ query: { search: value }, signal: ctl.signal })
      .then(({ data }) => {
        if (ctl.signal.aborted) return; // an older response never overwrites a newer one
        const found = (data?.data as SongMatchEntity[] | undefined) ?? [];
        setHits(found);
        setStatus(found.length ? `${found.length} song${found.length > 1 ? 's' : ''} found. Use the arrow keys to choose.` : 'No songs found. You can send it as typed.');
      })
      .catch(() => {
        if (!ctl.signal.aborted) setHits([]); // a search miss never blocks the RSVP
      });
  }

  function onInput(value: string) {
    onPick(null);
    onText(value);
    window.clearTimeout(timer.current);
    if (value.trim().length < 2) {
      close();
      return;
    }
    timer.current = window.setTimeout(() => {
      setQuery(value);
      setHits(null);
      setOpen(true);
      setActive(-1);
      search(value);
    }, 300);
  }

  function choose(o: Option) {
    if (o.kind === 'typed') {
      onPick(null);
      onText(o.raw);
      setStatus(`“${o.raw}” will be sent as typed.`);
      close();
      return;
    }
    onPick(o.t);
    onText(`${o.t.title} — ${o.t.artist}`);
    setStatus(`Selected ${o.t.title} by ${o.t.artist}.`);
    close();
    requestAnimationFrame(() => change.current?.focus());
  }

  function onKeyDown(e: React.KeyboardEvent) {
    // ARIA combobox: ArrowDown on a closed list with results reopens it, so Escape never strands the guest.
    if (!open && e.key === 'ArrowDown' && hits !== null && query.trim().length >= 2 && text.trim() === query.trim()) {
      e.preventDefault();
      setOpen(true);
      setActive(0);
      return;
    }
    if (!open) return;
    const n = options.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((active + 1) % n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active <= 0 ? n - 1 : active - 1); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(options[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  }

  if (pick) {
    return (
      <div className="field">
        <span className="label-line" id={`${uid}-l`}>Song request <span className="opt">(optional)</span></span>
        <div className="song-picked">
          <SongArt title={pick.title} artworkUrl={pick.artworkUrl} size="lg" />
          <div className="min0"><b>{pick.title}</b><span>{pick.artist}</span></div>
          <button
            ref={change}
            type="button"
            className="btn ghost tiny"
            aria-label={`Change song request, currently ${pick.title} by ${pick.artist}`}
            onClick={() => {
              onText(pick.title);
              onPick(null);
              requestAnimationFrame(() => { input.current?.focus(); input.current?.select(); });
            }}
          >
            Change
          </button>
        </div>
        <span className="sr-only" aria-live="polite">{status}</span>
      </div>
    );
  }

  return (
    <div className="field">
      <label htmlFor="f-song" id={`${uid}-l`}>Song request <span className="opt">(optional)</span></label>
      <div className="combo">
        <div className="with-ico">
          <Art markup={FIELD_ICON.song} />
          <input
            ref={input}
            className="input"
            id="f-song"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={`${uid}-list`}
            aria-activedescendant={open && active >= 0 ? optId(active) : undefined}
            aria-describedby={`${uid}-hint`}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Search a song or artist"
            maxLength={200}
            value={text}
            onChange={(e) => onInput(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => setTimeout(close, 120)}
          />
        </div>
        <ul className="song-list" id={`${uid}-list`} role="listbox" aria-labelledby={`${uid}-l`} hidden={!open} onMouseDown={(e) => e.preventDefault()}>
          {hits === null ? (
            <li className="song-msg" role="presentation">Searching…</li>
          ) : (
            <>
              {hits.length === 0 && (
                <li className="song-msg" role="presentation">No match in the catalogue. That&apos;s fine, we&apos;ll pass it on as you typed it.</li>
              )}
              {options.map((o, i) =>
                o.kind === 'track' ? (
                  <li key={optId(i)} className="song-opt" role="option" id={optId(i)} aria-selected={i === active} onClick={() => choose(o)}>
                    <SongArt title={o.t.title} artworkUrl={o.t.artworkUrl} />
                    <div><b><Highlight text={o.t.title} query={query} /></b><span className="by">{o.t.artist}</span></div>
                  </li>
                ) : (
                  <li key={optId(i)} className="song-opt typed" role="option" id={optId(i)} aria-selected={i === active} onClick={() => choose(o)}>
                    <span className="art typed-art" aria-hidden="true">
                      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M13.5 3.5l3 3L7 16H4v-3z" /></svg>
                    </span>
                    <div><b>Use “{o.raw}”</b><span className="by">Send it as you typed it</span></div>
                  </li>
                ),
              )}
            </>
          )}
        </ul>
        <p className="hint song-hint" id={`${uid}-hint`}>Pick from the list, or just type it and carry on.</p>
        <span className="sr-only" aria-live="polite">{status}</span>
      </div>
    </div>
  );
}
