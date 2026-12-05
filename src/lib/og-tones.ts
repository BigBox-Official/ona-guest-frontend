/**
 * Yoruba tone marks in the share image. Ẹ and Ọ with a grave, acute or macron have no single character, and the image's
 * renderer ignores the font's mark positioning, so the mark would land beside the letter. The og fonts therefore carry each
 * pair as one pre-composed glyph at a private-use code point (built by scripts/build-og-tone-glyphs.py; keep the two in step),
 * and this swaps the pairs for them before drawing. Pages in a browser don't need it: the browser positions the marks.
 */
const BASES = 'ẸẹỌọ';
const MARKS = '̀́̄';
const PUA_START = 0xe000;

const COMPOSED = new Map<string, string>();
[...BASES].forEach((base, b) =>
  [...MARKS].forEach((mark, m) => COMPOSED.set(base + mark, String.fromCodePoint(PUA_START + b * MARKS.length + m))),
);
const PAIR = new RegExp(`[${BASES}][${MARKS}]`, 'gu');

/** NFC first (one glyph for every letter that has one), then the pairs that don't. */
export const ogText = (text: string): string => text.normalize('NFC').replace(PAIR, (pair) => COMPOSED.get(pair) ?? pair);
