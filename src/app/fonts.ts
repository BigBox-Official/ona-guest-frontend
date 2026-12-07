import localFont from 'next/font/local';

// Self-hosted (DESIGN §15: never a request to Google). Fraunces is ona-app's patched build: stock
// Fraunces drops the tone mark on Ọ̀ and Ẹ́. next/font needs literal options, so every face is written
// out. Each call declares the same family name, so the faces below are pieces of one family, and a
// `unicode-range` subset (Latin-extended, Vietnamese: the Yoruba dotted letters and tone marks) is only
// fetched when a glyph needs it. Only the critical faces are preloaded: Manrope Latin, Fraunces Regular.
// The name styles never preload: just the invitation's chosen one is requested (DESIGN §4).
//
// Each constant's `.variable` class is applied on <html> in layout.tsx so its @font-face is emitted.

const manropeLatin = localFont({
  src: '../fonts/Manrope-Latin.woff2', weight: '200 800', display: 'swap', preload: true,
  declarations: [{ prop: 'font-family', value: 'Manrope' }, { prop: 'unicode-range', value: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0300-0301,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD,U+1EB8-1EB9,U+1ECC-1ECD' }],
  variable: '--ff-manropeLatin',
});
const manropeExt = localFont({
  src: '../fonts/Manrope-LatinExt.woff2', weight: '200 800', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Manrope' }, { prop: 'unicode-range', value: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }],
  variable: '--ff-manropeExt',
});
const manropeVi = localFont({
  src: '../fonts/Manrope-Vietnamese.woff2', weight: '200 800', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Manrope' }, { prop: 'unicode-range', value: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EB7,U+1EBA-1ECB,U+1ECE-1EF9,U+20AB' }],
  variable: '--ff-manropeVi',
});
const fraunces400 = localFont({
  src: '../fonts/Fraunces-Regular.woff2', weight: '400', display: 'swap', preload: true,
  declarations: [{ prop: 'font-family', value: 'Fraunces' }],
  variable: '--ff-fraunces400',
});
const fraunces300 = localFont({
  src: '../fonts/Fraunces-Light.woff2', weight: '300', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Fraunces' }],
  variable: '--ff-fraunces300',
});
const fraunces500 = localFont({
  src: '../fonts/Fraunces-Medium.woff2', weight: '500', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Fraunces' }],
  variable: '--ff-fraunces500',
});
const fraunces600 = localFont({
  src: '../fonts/Fraunces-SemiBold.woff2', weight: '600', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Fraunces' }],
  variable: '--ff-fraunces600',
});
const frauncesItalic = localFont({
  src: '../fonts/Fraunces-Italic.woff2', weight: '400', style: 'italic', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Fraunces' }],
  variable: '--ff-frauncesItalic',
});
const greatVibesLatin = localFont({
  src: '../fonts/GreatVibes-Latin.woff2', weight: '400', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Great Vibes' }, { prop: 'unicode-range', value: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' }],
  variable: '--ff-greatVibesLatin',
});
const greatVibesExt = localFont({
  src: '../fonts/GreatVibes-LatinExt.woff2', weight: '400', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Great Vibes' }, { prop: 'unicode-range', value: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }],
  variable: '--ff-greatVibesExt',
});
const greatVibesVi = localFont({
  src: '../fonts/GreatVibes-Vietnamese.woff2', weight: '400', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Great Vibes' }, { prop: 'unicode-range', value: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB' }],
  variable: '--ff-greatVibesVi',
});
const pinyonLatin = localFont({
  src: '../fonts/PinyonScript-Latin.woff2', weight: '400', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Pinyon Script' }, { prop: 'unicode-range', value: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' }],
  variable: '--ff-pinyonLatin',
});
const pinyonExt = localFont({
  src: '../fonts/PinyonScript-LatinExt.woff2', weight: '400', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Pinyon Script' }, { prop: 'unicode-range', value: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }],
  variable: '--ff-pinyonExt',
});
const pinyonVi = localFont({
  src: '../fonts/PinyonScript-Vietnamese.woff2', weight: '400', display: 'swap', preload: false,
  declarations: [{ prop: 'font-family', value: 'Pinyon Script' }, { prop: 'unicode-range', value: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB' }],
  variable: '--ff-pinyonVi',
});

/** Space-separated `.variable` classes for <html>. */
export const fontClasses = [
  manropeLatin.variable,
  manropeExt.variable,
  manropeVi.variable,
  fraunces400.variable,
  fraunces300.variable,
  fraunces500.variable,
  fraunces600.variable,
  frauncesItalic.variable,
  greatVibesLatin.variable,
  greatVibesExt.variable,
  greatVibesVi.variable,
  pinyonLatin.variable,
  pinyonExt.variable,
  pinyonVi.variable,
].join(' ');
