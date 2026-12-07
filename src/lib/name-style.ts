import type { NameStyle } from '@/api/sdk';

/**
 * The couple's chosen name style, unless their names need a tone mark the script fonts can't draw.
 *
 * Great Vibes and Pinyon Script have no combining marks (Ẹ́, Ọ̀ come out in a plain fallback font), so a name that
 * still carries one after NFC (a letter with a mark Unicode has no single character for) is set in Fraunces
 * italic, whose patched build has them (DESIGN §4.3). Everything else keeps the style the couple picked.
 */
export function nameStyleFor(style: NameStyle, ...names: string[]): NameStyle {
  if (style === 'fraunces') return style;
  return names.some((name) => /\p{M}/u.test(name.normalize('NFC'))) ? 'fraunces' : style;
}
