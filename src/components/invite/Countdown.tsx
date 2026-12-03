'use client';

import { useEffect, useState } from 'react';

const pad = (n: number) => String(n).padStart(2, '0');

/** Days, hours, minutes, seconds to the start. Ticks on the client only; the server paints dashes. */
export function Countdown({ startsAt }: { startsAt: number }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.floor((startsAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startsAt]);
  const s = left ?? 0;
  const cells: [string, string][] = left === null
    ? [['—', 'Days'], ['—', 'Hours'], ['—', 'Mins'], ['—', 'Secs']]
    : [
        [String(Math.floor(s / 86400)), 'Days'],
        [pad(Math.floor((s % 86400) / 3600)), 'Hours'],
        [pad(Math.floor((s % 3600) / 60)), 'Mins'],
        [pad(s % 60), 'Secs'],
      ];
  return (
    <div className="countdown" role="timer" aria-label="Time until the celebration">
      {cells.map(([n, label]) => (
        <div className="cd" key={label}><b>{n}</b><small>{label}</small></div>
      ))}
    </div>
  );
}
