#!/usr/bin/env python3
"""
Patch Manrope so Yoruba tone marks render in Manrope (stock Manrope has no combining marks).

What it does to src/fonts/Manrope-Latin.woff2 (run it once; it skips an already patched file):
  1. adds the combining grave (U+0300) and acute (U+0301), cut from the font's own spacing accents;
  2. moves Ẹ ẹ Ọ ọ (U+1EB8 U+1EB9 U+1ECC U+1ECD) in from the Vietnamese subset, so a letter and its mark live in one file;
  3. adds a `mark` (mark-to-base) feature that puts each mark where Manrope's own à / Ò / È put theirs.
The unicode-range lines in src/app/fonts.ts must move to match (the script prints them).

Needs fontTools and brotli:  python3 -m venv /tmp/v && /tmp/v/bin/pip install fonttools brotli && /tmp/v/bin/python scripts/patch-manrope.py
The font is variable (wght 200-800); anchors are set once, from the default master, which is within a few units at every weight.
"""
import copy
import sys
from pathlib import Path

from fontTools.otlLib.builder import buildAnchor, buildLookup, buildMarkBasePosSubtable
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot

FONTS = Path(__file__).resolve().parent.parent / 'src' / 'fonts'
latin = TTFont(FONTS / 'Manrope-Latin.woff2')
viet = TTFont(FONTS / 'Manrope-Vietnamese.woff2')

# Read every table now: they decompile lazily and need the original glyph order.
for font in (latin, viet):
    for tag in font.keys():
        font[tag]

if 'gravecomb' in latin.getGlyphOrder():
    sys.exit('Manrope-Latin.woff2 is already patched.')

MARKS = {'gravecomb': ('grave', 0x0300), 'acutecomb': ('acute', 0x0301)}
MOVED = {'uni1EB8': 0x1EB8, 'uni1EB9': 0x1EB9, 'uni1ECC': 0x1ECC, 'uni1ECD': 0x1ECD}
# Letters that can carry a tone mark, and the letter whose accent placement stands in where Manrope has no precomposed one.
LOWER, UPPER = 'u', 'U'
TONE_BASES = list('AEIOUaeiou') + ['N', 'M', 'n', 'm'] + list(MOVED)
TEMPLATE = {'N': UPPER, 'M': UPPER, 'n': LOWER, 'm': LOWER, 'uni1EB8': 'E', 'uni1EB9': 'e', 'uni1ECC': 'O', 'uni1ECD': 'o'}
PRECOMPOSED = {'grave': {'A': 'Agrave', 'E': 'Egrave', 'I': 'Igrave', 'O': 'Ograve', 'U': 'Ugrave', 'a': 'agrave', 'e': 'egrave', 'i': 'igrave', 'o': 'ograve', 'u': 'ugrave'},
               'acute': {'A': 'Aacute', 'E': 'Eacute', 'I': 'Iacute', 'O': 'Oacute', 'U': 'Uacute', 'a': 'aacute', 'e': 'eacute', 'i': 'iacute', 'o': 'oacute', 'u': 'uacute'}}


def glyph_of(font, name):
    glyf = font['glyf']
    return glyf[name]


def accent_box(font, name):
    """The bounding box of the accent in a precomposed glyph: its topmost contour."""
    glyf = font['glyf']
    gl = glyf[name]
    coords, ends, _ = gl.getCoordinates(glyf)
    contours, start = [], 0
    for end in ends:
        pts = coords[start:end + 1]
        contours.append((min(c[0] for c in pts), min(c[1] for c in pts), max(c[0] for c in pts), max(c[1] for c in pts)))
        start = end + 1
    return max(contours, key=lambda c: c[3])


def box(font, name):
    gl = glyph_of(font, name)
    gl.recalcBounds(font['glyf'])
    return gl.xMin, gl.yMin, gl.xMax, gl.yMax


def centre(font, name):
    x0, _, x1, _ = box(font, name)
    return (x0 + x1) / 2


# 1. Where Manrope puts each accent over its own letters: (x, y) of the mark's origin relative to the base's origin.
placement = {'grave': {}, 'acute': {}}
for mark, (spacing, _) in MARKS.items():
    kind = spacing
    gx, gy, _, _ = box(latin, spacing)
    for base, composed in PRECOMPOSED[kind].items():
        ax, ay, _, _ = accent_box(latin, composed)
        placement[kind][base] = (ax - gx, ay - gy)

anchors = {'grave': {}, 'acute': {}}
for kind in anchors:
    for base in TONE_BASES:
        src = TEMPLATE.get(base, base)
        if src in placement[kind] and base not in TEMPLATE:
            anchors[kind][base] = placement[kind][base]
        else:
            tpl = src if src in placement[kind] else LOWER
            tx, ty = placement[kind][tpl]
            ref = latin if base not in MOVED else viet
            # keep the accent's offset from the letter's centre, move it to this letter's centre
            offset = tx - centre(latin, tpl)
            anchors[kind][base] = (round(centre(ref, base) + offset), ty)


# 2. Add the new glyphs (outline, metrics, weight variations, advance variation) to the Latin subset.
def hvar_row(font, name):
    hvar = font['HVAR'].table
    idx = hvar.AdvWidthMap.mapping[name]
    return hvar.VarStore.VarData[0].Item[idx][0]


def add_glyph(name, source_font, source_name, advance=None):
    glyph = copy.deepcopy(source_font['glyf'][source_name])
    latin['glyf'].glyphs[name] = glyph
    adv, lsb = source_font['hmtx'][source_name]
    latin['hmtx'][name] = (0 if advance == 0 else adv, lsb)
    latin['gvar'].variations[name] = copy.deepcopy(source_font['gvar'].variations[source_name])
    delta = 0 if advance == 0 else hvar_row(source_font, source_name)
    hv = latin['HVAR'].table
    hv.AdvWidthMap.mapping[name] = len(hv.VarStore.VarData[0].Item)
    hv.VarStore.VarData[0].Item.append([delta])
    hv.VarStore.VarData[0].ItemCount += 1


order = latin.getGlyphOrder()
new_names = list(MARKS) + list(MOVED)
latin.setGlyphOrder(order + new_names)
latin['glyf'].glyphOrder = latin.getGlyphOrder()
for mark, (spacing, _) in MARKS.items():
    add_glyph(mark, latin, spacing, advance=0)
for name in MOVED:
    add_glyph(name, viet, name)

for table in latin['cmap'].tables:
    if table.isUnicode():
        for mark, (_, cp) in MARKS.items():
            table.cmap[cp] = mark
        for name, cp in MOVED.items():
            table.cmap[cp] = name

# Marks and bases for GDEF so shapers treat them as marks.
gdef = latin['GDEF'].table
if gdef.GlyphClassDef is None:
    gdef.GlyphClassDef = ot.ClassDef()
    gdef.GlyphClassDef.classDefs = {}
for mark in MARKS:
    gdef.GlyphClassDef.classDefs[mark] = 3  # mark; every other glyph stays unclassified, as before

# 3. The `mark` feature: each mark attaches to each base at the anchor measured above.
CLASS_ID = {'grave': 0, 'acute': 1}
marks = {mark: (CLASS_ID[spacing], buildAnchor(0, 0)) for mark, (spacing, _) in MARKS.items()}
bases = {base: {CLASS_ID[kind]: buildAnchor(*anchors[kind][base]) for kind in anchors} for base in TONE_BASES}
subtable = buildMarkBasePosSubtable(marks, bases, latin.getReverseGlyphMap())
lookup = buildLookup([subtable])
gpos = latin['GPOS'].table
gpos.LookupList.Lookup.append(lookup)
gpos.LookupList.LookupCount = len(gpos.LookupList.Lookup)
feature = ot.FeatureRecord()
feature.FeatureTag = 'mark'
feature.Feature = ot.Feature()
feature.Feature.FeatureParams = None
feature.Feature.LookupListIndex = [gpos.LookupList.LookupCount - 1]
feature.Feature.LookupCount = 1
gpos.FeatureList.FeatureRecord.append(feature)
gpos.FeatureList.FeatureCount = len(gpos.FeatureList.FeatureRecord)
fi = gpos.FeatureList.FeatureCount - 1
for script in gpos.ScriptList.ScriptRecord:
    systems = [script.Script.DefaultLangSys] if script.Script.DefaultLangSys else []
    systems += [rec.LangSys for rec in script.Script.LangSysRecord]
    for system in systems:
        system.FeatureIndex.append(fi)
        system.FeatureCount = len(system.FeatureIndex)

latin.flavor = 'woff2'
latin.save(FONTS / 'Manrope-Latin.woff2')

# The Vietnamese subset no longer owns the letters that moved.
print('Patched Manrope-Latin.woff2. Update unicode-range in src/app/fonts.ts:')
print('  Latin: add  U+0300-0301,U+1EB8-1EB9,U+1ECC-1ECD')
print('  Vietnamese: replace U+0300-0301 (drop) and U+1EA0-1EF9 with  U+1EA0-1EB7,U+1EBA-1ECB,U+1ECE-1EF9')
for kind in anchors:
    print(kind, {b: anchors[kind][b] for b in ('O', 'o', 'e', 'm', 'i')})
