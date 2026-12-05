#!/usr/bin/env python3
"""
Adds pre-composed Yoruba tone-mark glyphs to the share-image fonts (src/og-fonts).

Why: Ẹ and Ọ (and ẹ, ọ) have no single Unicode character once a tone mark is added, so a font draws them as a letter plus a
combining mark and relies on its GPOS mark positioning to put the mark above. The share image's renderer (Satori) ignores GPOS,
so the mark lands beside the letter. Here each letter + mark pair becomes one real glyph, positioned with the font's own anchors,
at a private-use code point (see src/lib/og-tones.ts, which swaps the pairs for these before drawing).

Run: python3 -m venv .venv && .venv/bin/pip install fonttools && .venv/bin/python scripts/build-og-tone-glyphs.py
Safe to run twice (it skips glyphs it already added). Only the fonts that carry both the letters and the marks are changed.
"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

BASES = {  # base letter -> (code point, the plain letter whose anchor to fall back on)
    'Ẹ': (0x1EB8, 'E'), 'ẹ': (0x1EB9, 'e'), 'Ọ': (0x1ECC, 'O'), 'ọ': (0x1ECD, 'o'),
}
MARKS = {'̀': 'grave', '́': 'acute', '̄': 'macron'}
PUA_START = 0xE000  # keep in step with src/lib/og-tones.ts
FILES = [
    'Fraunces-Regular.ttf', 'Fraunces-Medium.ttf', 'Fraunces-Italic.ttf',
    'GreatVibes-Vietnamese.ttf', 'PinyonScript-Vietnamese.ttf',
]


def anchors(font):
    """{(mark glyph, base glyph): (dx, dy)} from every MarkBasePos subtable."""
    out = {}
    for lookup in font['GPOS'].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            if lookup.LookupType == 9:
                sub = sub.ExtSubTable
            if getattr(sub, 'LookupType', lookup.LookupType) != 4 and lookup.LookupType != 4 and lookup.LookupType != 9:
                continue
            if not hasattr(sub, 'MarkCoverage'):
                continue
            marks = sub.MarkCoverage.glyphs
            bases = sub.BaseCoverage.glyphs
            for mi, mg in enumerate(marks):
                rec = sub.MarkArray.MarkRecord[mi]
                m = rec.MarkAnchor
                for bi, bg in enumerate(bases):
                    b = sub.BaseArray.BaseRecord[bi].BaseAnchor[rec.Class]
                    if b is not None:
                        out.setdefault((mg, bg), (b.XCoordinate - m.XCoordinate, b.YCoordinate - m.YCoordinate))
    return out


def build(path: Path):
    font = TTFont(path)
    cmap = font.getBestCmap()
    if not all(ord(m) in cmap for m in MARKS) or not all(cp in cmap for cp, _ in BASES.values()):
        print(f'{path.name}: skipped (letters or marks missing)')
        return
    gs = font.getGlyphSet()
    pos = anchors(font)
    glyf, hmtx = font['glyf'], font['hmtx']
    added, i = 0, 0
    for letter, (cp, plain) in BASES.items():
        for mark, name in MARKS.items():
            pua = PUA_START + i
            i += 1
            if pua in cmap:
                continue
            base_g, mark_g = cmap[cp], cmap[ord(mark)]
            delta = pos.get((mark_g, base_g)) or pos.get((mark_g, cmap[ord(plain)]))
            if delta is None:  # no anchors: centre above the letter's top
                b = gs[base_g]
                from fontTools.pens.boundsPen import BoundsPen
                bp, mp = BoundsPen(gs), BoundsPen(gs)
                gs[base_g].draw(bp); gs[mark_g].draw(mp)
                (bx0, _, bx1, by1), (mx0, my0, mx1, _) = bp.bounds, mp.bounds
                delta = ((bx0 + bx1) / 2 - (mx0 + mx1) / 2, by1 - my0 + 40)
            gname = f'uni{cp:04X}_{ord(mark):04X}'
            pen = TTGlyphPen(gs)
            pen.addComponent(base_g, (1, 0, 0, 1, 0, 0))
            pen.addComponent(mark_g, (1, 0, 0, 1, round(delta[0]), round(delta[1])))
            glyf[gname] = pen.glyph()
            hmtx[gname] = (hmtx[base_g][0], 0)
            for table in font['cmap'].tables:
                if table.isUnicode() and (table.format != 4 or pua <= 0xFFFF):
                    table.cmap[pua] = gname
            added += 1
    if added:
        font.save(path)
    print(f'{path.name}: {added} glyphs added')


if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent / 'src' / 'og-fonts'
    for name in FILES:
        build(root / name)
