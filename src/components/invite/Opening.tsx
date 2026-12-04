'use client';

import { useEffect, useRef, useState } from 'react';
import { rsvpControllerOpenedBeaconV1 } from '@/api/sdk';
import { noHeaders } from '@/api/client';
import { Art } from '@/components/art';
import { MEDALLION_RINGS, MUSIC_OFF, WEAVE_COVER_COUNT } from '@/components/art-data';
import { readPreviewCommand, type PreviewOptions } from './preview';

type Track = { title: string; version: string | null; opusUrl: string; aacUrl: string };

export type OpeningProps = {
  mode: 'personal' | 'open' | 'edit' | 'preview';
  /** The guest's token (personal) or the open link's code: what the opened beacon sends. */
  token?: string;
  openLinkCode?: string;
  couple: string;
  who: { greeting: string | null; plusOnes: string };
  initials: [string, string];
  music: Track | null;
  /** Preview only: the builder's wishes (docs in ./preview.ts). A preview never takes focus. */
  preview?: PreviewOptions;
};

const deviceId = () => {
  try {
    let id = localStorage.getItem('ona-device');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('ona-device', id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
};

/**
 * The cover, the opening and the music. Server-rendered like everything else, so the invitation is in the
 * HTML underneath it; this only adds behaviour. Audio is fetched on the opening tap and never before
 * (CLAUDE.md invariant 3), and the opened beacon fires from here, after the guest opens, never for
 * previews (invariant 2).
 */
export function Opening({ mode, token, openLinkCode, couple, who, initials, music, preview }: OpeningProps) {
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open'>(preview?.coverHidden ? 'open' : 'closed');
  const [playing, setPlaying] = useState(false);
  const [caption, setCaption] = useState('');
  const [captionOn, setCaptionOn] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const fadeFrame = useRef(0);
  const captionTimer = useRef(0);
  const beaconSent = useRef(false);
  const medallion = useRef<HTMLButtonElement>(null);

  const nowPlaying = music ? `♪ Now playing: “${music.title}”${music.version ? `, ${music.version}` : ''}` : '';
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // While the cover is up it is a modal: the invitation underneath is inert (Tab can't reach it, a screen reader
  // can't browse it) and Escape opens without music from wherever focus is. Both lift when the opening ends.
  useEffect(() => {
    if (phase === 'open') return;
    const cover = document.getElementById('cover');
    const held: HTMLElement[] = [];
    for (let node = cover; node && node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement?.children ?? []) {
        if (sibling === node || !(sibling instanceof HTMLElement) || sibling.inert) continue;
        if (['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE'].includes(sibling.tagName)) continue;
        sibling.inert = true;
        held.push(sibling);
      }
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && open(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      for (const el of held) el.inert = false;
    };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps -- `open` only reads `phase` and props

  // Once the opening ends (and the invitation is no longer inert), focus moves to the names.
  useEffect(() => {
    if (phase === 'open' && mode !== 'preview') document.getElementById('hero-title')?.focus({ preventScroll: true });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps -- `mode` never changes

  useEffect(() => {
    // A framed preview must not pull the keyboard out of the builder's fields.
    if (mode !== 'preview') medallion.current?.focus({ preventScroll: true });
    // Pause when the page is hidden; resume when it's back and the guest hasn't muted.
    const onVisibility = () => {
      const a = audio.current;
      if (!a) return;
      if (document.hidden) a.pause();
      else if (!a.muted && a.dataset.on === '1') void a.play().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- `mode` never changes

  // Preview only: the builder shows or hides the cover without reloading the page (only the framing app's messages count).
  useEffect(() => {
    if (!preview) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== preview.parentOrigin) return;
      const { cover } = readPreviewCommand(event.data) ?? {};
      if (cover === 'hide') setPhase('open');
      if (cover === 'show') {
        if (audio.current) pause();
        setPhase('closed');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [preview]); // eslint-disable-line react-hooks/exhaustive-deps -- `pause` only touches refs and setters

  function say(text: string) {
    setCaption(text);
    setCaptionOn(true);
    window.clearTimeout(captionTimer.current);
    captionTimer.current = window.setTimeout(() => setCaptionOn(false), 3800);
  }

  function fade(to: number, seconds: number) {
    const a = audio.current;
    if (!a) return;
    cancelAnimationFrame(fadeFrame.current);
    const from = a.volume;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / (seconds * 1000));
      a.volume = from + (to - from) * t;
      if (t < 1) fadeFrame.current = requestAnimationFrame(step);
      else if (to === 0) a.pause();
    };
    fadeFrame.current = requestAnimationFrame(step);
  }

  function play(): boolean {
    if (!music) return false;
    if (!audio.current) {
      const a = new Audio();
      a.loop = true;
      a.preload = 'none';
      a.src = a.canPlayType('audio/ogg; codecs="opus"') ? music.opusUrl : music.aacUrl;
      a.volume = 0;
      audio.current = a;
    }
    audio.current.dataset.on = '1';
    void audio.current.play().catch(() => setPlaying(false));
    fade(1, reduce() ? 0.3 : 2);
    setPlaying(true);
    return true;
  }

  function pause() {
    if (audio.current) audio.current.dataset.on = '0';
    fade(0, 0.35);
    setPlaying(false);
  }

  function sendOpened() {
    if (beaconSent.current || mode === 'preview' || mode === 'edit') return;
    beaconSent.current = true;
    void rsvpControllerOpenedBeaconV1({
      body: { ...(token ? { token } : { openLinkCode }), deviceId: deviceId() },
      headers: noHeaders,
      keepalive: true,
    }).catch(() => undefined);
  }

  function open(withMusic: boolean) {
    if (phase !== 'closed') return;
    sendOpened();
    const started = withMusic && play();
    setPhase('opening');
    window.setTimeout(
      () => {
        setPhase('open');
        if (started) say(nowPlaying);
      },
      reduce() ? 260 : 1300,
    );
  }

  function toggleMusic() {
    if (playing) {
      pause();
      say('Music off');
    } else if (play()) say(nowPlaying);
  }

  return (
    <>
      {phase !== 'open' && (
        <div
          className={`cover${phase === 'opening' ? ' opening' : ''}`}
          id="cover"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cover-label"
        >
          <div className="weave" aria-hidden="true">
            {Array.from({ length: WEAVE_COVER_COUNT }, (_, i) => <i key={i} />)}
          </div>
          <div className="cover-inner">
            <p className="tag" id="cover-label">
              <span>
                {who.greeting ? (
                  <>For <b>{who.greeting}</b> <span>{who.plusOnes}</span></>
                ) : (
                  <b>You&apos;re invited</b>
                )}
              </span>
              <br />
              from {couple}
            </p>
            <button ref={medallion} className="medallion" aria-describedby="cover-label" onClick={() => open(true)}>
              <Art markup={MEDALLION_RINGS} />
              <span className="mono">{initials[0]}<span>&amp;</span>{initials[1]}</span>
              <span className="sr-only">{music ? 'Open invitation with music' : 'Open invitation'}</span>
            </button>
            <div className="cover-cta">
              <span className="tap" aria-hidden="true">Tap to open</span>
              {music && <button className="quiet" onClick={() => open(false)}>Open without music</button>}
            </div>
          </div>
        </div>
      )}
      {music && phase === 'open' && (
        <div className="music" id="music">
          <span className={`caption${captionOn ? ' show' : ''}`} aria-live="polite">{caption}</span>
          <button
            className="music-btn"
            aria-pressed={playing}
            aria-label={playing ? 'Mute music' : 'Play music'}
            onClick={toggleMusic}
          >
            <span className="bars" aria-hidden="true"><i /><i /><i /></span>
            <Art markup={MUSIC_OFF} />
          </button>
        </div>
      )}
    </>
  );
}
