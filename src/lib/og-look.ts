import type { GuestPageOgEntity } from '@/api/sdk';
import { longDate } from '@/lib/format';

export const OG_SIZE = { width: 1200, height: 630 };

export const ogAlt = (og: GuestPageOgEntity) =>
  `Invitation: ${og.nameA} and ${og.nameB}${og.eventName ? `, ${og.eventName}` : ''}${og.date ? `, ${longDate(og.date)}` : ''}`;


/** The four looks as the link preview paints them (docs/reference/ona-keepsake.html, LOOKS). */
export const LOOKS = {
  'woven-clay': { bg: '#FAF6EE', fg: '#1F1B16', acc: '#9A4421', gold: '#D9A441', tint: '#F6E6DC', strips: ['#B4532A', '#1F1B16', '#D9A441', '#E9DFCC', '#7A8B6F', '#8E3F1F'] },
  'woven-forest': { bg: '#FAF6EE', fg: '#1F1B16', acc: '#3E5A36', gold: '#C9A24B', tint: '#E6EDE0', strips: ['#4F6B45', '#1F1B16', '#C9A24B', '#E9DFCC', '#6E4A5E', '#2F4A35'] },
  'indigo-clay': { bg: '#141A33', fg: '#F4EFE6', acc: '#E3A06F', gold: '#C9A24B', tint: '#26305C', strips: ['#1E2A5A', '#0F1430', '#C9A24B', '#F4EFE6', '#3A4A8C', '#B5643C'] },
  'indigo-forest': { bg: '#141A33', fg: '#F4EFE6', acc: '#A9C79A', gold: '#9DBB8E', tint: '#26305C', strips: ['#1E2A5A', '#0F1430', '#9DBB8E', '#F4EFE6', '#3A4A8C', '#4F6B45'] },
} as const;

/** Font family (as registered with the image), italic or not, and the size scale from DESIGN §4. */
export const NAME_STYLES = {
  great_vibes: { family: 'Great Vibes', italic: false, scale: 1 },
  pinyon: { family: 'Pinyon Script', italic: false, scale: 0.92 },
  fraunces: { family: 'Fraunces', italic: true, scale: 0.8 },
} as const;

export const lookOf = (og: Pick<GuestPageOgEntity, 'theme' | 'palette'>) => LOOKS[`${og.theme}-${og.palette}`];
