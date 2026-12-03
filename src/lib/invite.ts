import type { Page } from '@/lib/page';

export const HERO_SUB: Record<string, string> = {
  traditional: 'invite you to their traditional wedding',
  white: 'invite you to celebrate their wedding',
  civil: 'invite you to their civil ceremony',
  nikah: 'invite you to their nikah',
  reception: 'invite you to their wedding reception',
};

export const coupleOf = (p: Page) => `${p.invitation.nameA} & ${p.invitation.nameB}`;

export function plusOnesCopy(allowance: number): string {
  if (allowance <= 0) return '';
  return allowance === 1 ? '+ 1 guest' : `+ up to ${allowance} guests`;
}

export function openLinkInvite(allowance: number): string {
  if (allowance <= 0) return 'This invitation is for you only';
  return allowance === 1 ? 'You may bring 1 guest' : `You may bring up to ${allowance} guests`;
}

export const startsAtOf = (p: Page): number | null => p.event?.startsAt ?? null;
