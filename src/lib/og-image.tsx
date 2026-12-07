import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { GuestPageOgEntity } from '@/api/sdk';
import { dayMonth, longDate } from '@/lib/format';
import { nameStyleFor } from '@/lib/name-style';
import { lookOf, NAME_STYLES, OG_SIZE } from '@/lib/og-look';
import { ogText } from '@/lib/og-tones';

/**
 * The link preview image (DESIGN §19.16): 1200 × 630, in the invitation's look and name style. Woven strips frame
 * both edges; everything that matters sits in the centre square, because some chat apps crop to a square.
 */
const dir = join(process.cwd(), 'src/og-fonts');
const font = (file: string) => readFile(join(dir, file));
// The fonts never depend on the request, so they are read once per server.
const fonts = Promise.all([
  font('Fraunces-Regular.ttf'), font('Fraunces-Medium.ttf'), font('Fraunces-Italic.ttf'), font('Manrope-Bold.ttf'),
  font('GreatVibes-Latin.ttf'), font('GreatVibes-LatinExt.ttf'), font('GreatVibes-Vietnamese.ttf'),
  font('PinyonScript-Latin.ttf'), font('PinyonScript-LatinExt.ttf'), font('PinyonScript-Vietnamese.ttf'),
]).then(([fr, frm, fri, mb, g1, g2, g3, p1, p2, p3]) => [
  { name: 'Fraunces', data: fr, weight: 400 as const, style: 'normal' as const },
  { name: 'Fraunces', data: frm, weight: 500 as const, style: 'normal' as const },
  { name: 'Fraunces', data: fri, weight: 400 as const, style: 'italic' as const },
  { name: 'Manrope', data: mb, weight: 700 as const, style: 'normal' as const },
  // One file per script. The Vietnamese file is the family proper: it carries the dotted letters and the pre-composed tone-mark
  // glyphs (scripts/build-og-tone-glyphs.py), and the renderer only looks in the first file of a family, so the others are listed
  // under their own names and reached through the name's font list (`nameFamily` below), which falls back one name at a time.
  { name: 'Great Vibes', data: g3, weight: 400 as const, style: 'normal' as const },
  { name: 'Great Vibes Latin', data: g1, weight: 400 as const, style: 'normal' as const },
  { name: 'Great Vibes Ext', data: g2, weight: 400 as const, style: 'normal' as const },
  { name: 'Pinyon Script', data: p3, weight: 400 as const, style: 'normal' as const },
  { name: 'Pinyon Script Latin', data: p1, weight: 400 as const, style: 'normal' as const },
  { name: 'Pinyon Script Ext', data: p2, weight: 400 as const, style: 'normal' as const },
]);

const CENTRE = 630; // the centre square

/** "For Amara + 2" (personal), "Reply by 1 May" (open), or nothing (behind a code, or after the event). */
export function pillOf(og: GuestPageOgEntity): { text: string; plus?: string } | null {
  if (og.guestFirstName) return { text: `For ${og.guestFirstName}`, plus: og.plusOnes ? `+ ${og.plusOnes}` : undefined };
  if (og.replyBy) return { text: `Reply by ${dayMonth(og.replyBy)}` };
  return null;
}

export const isEnded = (og: GuestPageOgEntity) => og.title.includes('Thank you');

const Strips = ({ colours }: { colours: readonly string[] }) => (
  <div style={{ display: 'flex', width: 240, height: '100%', gap: 6 }}>
    {colours.map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}
  </div>
);

export async function renderOg(og: GuestPageOgEntity, cache: string): Promise<ImageResponse> {
  const look = lookOf(og);
  const style = NAME_STYLES[nameStyleFor(og.nameStyle, og.nameA, og.nameB)];
  const ended = isEnded(og);
  const pill = pillOf(og);
  const when = [og.eventName, og.date && longDate(og.date)].filter(Boolean).join(' · ');
  // NFC puts a base letter and its mark in one glyph where Unicode has one; the rest (Ẹ́, Ọ̀…) become the fonts' pre-composed glyphs.
  const nameA = ogText(og.nameA);
  const nameB = ogText(og.nameB);
  const base = Math.round(89 * style.scale);
  const fit = (width: number, chars: number) => Math.min(base, Math.floor(width / (chars * 0.42)));
  // Short names sit on one line; long ones stack, each shrunk to fit the centre square, so nothing runs into the strips.
  const oneLine = nameA.length + nameB.length + 3 <= 20;
  const size = fit(CENTRE - 60, nameA.length + nameB.length + 3);
  const stacked = fit(CENTRE - 60, Math.max(nameA.length, nameB.length));
  const nameFamily = style.family === 'Fraunces' ? 'Fraunces' : `${style.family}, ${style.family} Latin, ${style.family} Ext`;
  const display = { fontFamily: 'Fraunces', display: 'flex' as const };

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: look.bg, color: look.fg, position: 'relative', justifyContent: 'space-between' }}>
        <Strips colours={look.strips} />
        <Strips colours={[...look.strips].reverse()} />
        <div style={{ position: 'absolute', left: 285, right: 285, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <div style={{ ...display, width: 108, height: 108, borderRadius: 54, border: `5px solid ${look.gold}`, alignItems: 'center', justifyContent: 'center', fontStyle: 'italic', fontSize: 38, marginBottom: 14 }}>
            {og.monogram}
          </div>
          <div style={{ display: 'flex', fontFamily: 'Manrope', fontWeight: 700, fontSize: 25, letterSpacing: 6, textTransform: 'uppercase', color: look.acc, marginBottom: 6 }}>
            {ended ? 'With thanks' : "You're invited"}
          </div>
          <div
            style={{
              display: 'flex', flexDirection: oneLine ? 'row' : 'column', alignItems: oneLine ? 'baseline' : 'center', justifyContent: 'center',
              fontFamily: nameFamily, fontStyle: style.italic ? 'italic' : 'normal', lineHeight: 1.15, whiteSpace: 'nowrap',
              fontSize: oneLine ? size : stacked,
            }}
          >
            <span style={{ display: 'flex', flexShrink: 0 }}>{nameA}</span>
            <span style={{ display: 'flex', flexShrink: 0, fontSize: Math.round((oneLine ? size : stacked) * 0.6), margin: oneLine ? '0 14px' : '0' }}>&amp;</span>
            <span style={{ display: 'flex', flexShrink: 0 }}>{nameB}</span>
          </div>
          {when && <div style={{ ...display, fontWeight: 500, fontSize: 28, opacity: 0.85, marginTop: 8, justifyContent: 'center' }}>{when}</div>}
          {pill && (
            <div style={{ ...display, fontWeight: 500, fontSize: 27, marginTop: 20, padding: '8px 24px', borderRadius: 999, background: look.tint }}>
              {pill.text}
              {/* The patched Fraunces subset has no "+"; Manrope does. */}
              {pill.plus && <span style={{ display: 'flex', fontFamily: 'Manrope', fontWeight: 700, marginLeft: 12 }}>{pill.plus}</span>}
            </div>
          )}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts, headers: { 'Cache-Control': cache, 'X-Robots-Tag': 'noindex, nofollow' } },
  );
}
