'use client';

import { useSyncExternalStore } from 'react';

function note(startsAt: number, timezone: string): string {
  try {
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(undefined, o).format(new Date(startsAt));
    const time = { hour: 'numeric', minute: '2-digit' } as const;
    if (here && here !== timezone && fmt(time) !== fmt({ ...time, timeZone: timezone })) {
      return `That's ${fmt({ ...time, weekday: 'short' })} where you are (${here.replace(/_/g, ' ')})`;
    }
  } catch {
    /* The note is a nicety. */
  }
  return '';
}

const subscribe = () => () => undefined;

/** "That's Sat 5:00 PM where you are (London)", only when the guest's clock differs from the venue's. Client only. */
export function LocalTime({ startsAt, timezone }: { startsAt: number; timezone: string }) {
  const text = useSyncExternalStore(subscribe, () => note(startsAt, timezone), () => '');
  return text ? <span className="tz">{text}</span> : null;
}
