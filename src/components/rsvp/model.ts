import type { GuestReplyDto, GuestReplyEntity, SongMatchEntity } from '@/api/sdk';

export type Diet = NonNullable<NonNullable<GuestReplyDto['members'][number]['diet']>[number]>;
export type Attending = 'yes' | 'no' | null;
export type Guest = { name: string; type: 'adult' | 'child' };
export type DietState = { tags: Diet[]; other: string; open: boolean; otherOpen: boolean };
export type Step = 'reply' | 'guests' | 'diet' | 'song';

export const DIETS: [Diet, string][] = [
  ['vegetarian', 'Vegetarian'],
  ['vegan', 'Vegan'],
  ['halal', 'Halal'],
  ['kosher', 'Kosher'],
  ['gluten_free', 'Gluten-free'],
  ['dairy_free', 'Dairy-free'],
  ['nut_allergy', 'Nut allergy'],
  ['shellfish_allergy', 'Shellfish allergy'],
];
export const DIET_LABEL = new Map<string, string>(DIETS);

/** The whole form. Fields the guest types live here too, so going Back never loses them. */
export type Draft = {
  name: string;
  attending: Attending;
  guests: Guest[];
  diet: Record<string, DietState>; // 'you', 'g0', 'g1'…
  songText: string;
  songPick: SongMatchEntity | null;
  note: string; // the note when attending
  declineNote: string;
  email: string;
  phone: string;
};

export type Ask = { dietary: boolean; song: boolean; note: boolean };

export const emptyDiet = (): DietState => ({ tags: [], other: '', open: false, otherOpen: false });

export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export const phoneOk = (v: string) => v.replace(/\D/g, '').length >= 7;

/** Which steps this guest walks through: declining is one step; attending adds the rest the couple asked for. */
export function flowFor(attending: Attending, allowance: number, ask: Ask): Step[] {
  if (attending !== 'yes') return ['reply'];
  return [
    'reply',
    ...(allowance > 0 ? (['guests'] as const) : []),
    ...(ask.dietary ? (['diet'] as const) : []),
    ...(ask.song || ask.note ? (['song'] as const) : []),
  ];
}

/** Prefill from an earlier reply, or from the people the couple named. */
export function draftFrom(
  reply: GuestReplyEntity | null | undefined,
  named: GuestReplyEntity['members'] | undefined,
  guestName: string | null | undefined,
  allowance: number,
): Draft {
  const members = reply?.members.length ? reply.members : (named ?? []);
  const diet: Record<string, DietState> = {};
  members.slice(0, allowance + 1).forEach((m, i) => {
    const other = m.diet.includes('other') ? (m.dietNote ?? '') : '';
    diet[i === 0 ? 'you' : `g${i - 1}`] = {
      tags: m.diet.filter((d): d is Diet => d !== 'other'),
      other,
      open: false,
      otherOpen: Boolean(other),
    };
  });
  const response = reply?.response;
  return {
    name: members[0]?.name ?? guestName ?? '',
    attending: response === 'attending' ? 'yes' : response === 'declined' ? 'no' : null,
    guests: members.slice(1, allowance + 1).map((m) => ({ name: m.name, type: m.type })),
    diet,
    songText: reply?.song?.rawText ?? '',
    songPick: null,
    note: response === 'attending' ? (reply?.message ?? '') : '',
    declineNote: response === 'declined' ? (reply?.message ?? '') : '',
    email: reply?.contact?.email ?? '',
    phone: reply?.contact?.phone ?? '',
  };
}

export type Target = { token?: string; openLinkCode?: string; editToken?: string };

/** What goes to POST /public/rsvp. Questions the couple didn't ask are never sent. */
export function buildPayload(d: Draft, target: Target, ask: Ask, asksContact: boolean): GuestReplyDto {
  const attending = d.attending === 'yes';
  const member = (key: string, name: string, type: Guest['type']) => {
    const s = d.diet[key];
    const diet: Diet[] = s ? [...s.tags, ...(s.other.trim() ? (['other'] as Diet[]) : [])] : [];
    return { name: name.trim(), type, ...(ask.dietary && { diet, dietNote: s?.other.trim() || '' }) };
  };
  const members = attending
    ? [member('you', d.name, 'adult'), ...d.guests.map((g, i) => member(`g${i}`, g.name, g.type))]
    : [{ name: d.name.trim() }];
  const typed = d.songText.trim();
  const song =
    !attending || !ask.song
      ? null
      : d.songPick
        ? {
            rawText: `${d.songPick.title} — ${d.songPick.artist}`,
            title: d.songPick.title,
            artist: d.songPick.artist,
            provider: d.songPick.provider,
            providerId: d.songPick.providerId,
          }
        : typed
          ? { rawText: typed }
          : null;
  const message = (attending ? (ask.note ? d.note : '') : d.declineNote).trim();
  return {
    ...target,
    response: attending ? 'attending' : 'declined',
    members,
    song,
    ...(message && { message }),
    ...(asksContact && { contact: { phone: d.phone.trim() || undefined, email: d.email.trim() || undefined } }),
  };
}

export type StepError = { id: 'reply' | 'contact' | 'guests' | 'song'; message: string; focus?: string };

/** Validate on Continue, not while typing. The message says exactly what to do; focus goes to the field. */
export function validate(step: Step, d: Draft, couple: string, asksContact: boolean): StepError | null {
  if (step === 'reply') {
    if (!d.name.trim()) return { id: 'reply', message: `Please add your name so ${couple} know who replied.`, focus: 'f-name' };
    if (!d.attending) return { id: 'reply', message: 'Choose whether you can come.', focus: 'attend-yes' };
    if (asksContact) {
      const email = d.email.trim();
      const phone = d.phone.trim();
      if (email && !emailOk(email))
        return { id: 'contact', message: 'That email looks incomplete. Check it, or clear it and use your phone instead.', focus: 'f-email' };
      if (phone && !phoneOk(phone))
        return { id: 'contact', message: 'That phone number looks too short. Include your country code, like +234.', focus: 'f-phone' };
      if (d.attending === 'yes' && !email && !phone)
        return { id: 'contact', message: `Add an email or phone number so ${couple} can reach you if plans change.`, focus: 'f-email' };
    }
  }
  if (step === 'guests') {
    const missing = d.guests.findIndex((g) => !g.name.trim());
    if (missing > -1) return { id: 'guests', message: `Add Guest ${missing + 1}'s name, or remove them.`, focus: `g-name-${missing}` };
  }
  return null;
}
