import type { ReactNode } from 'react';
import type { Page } from '@/lib/page';
import { WEAVE_BAND_COUNT } from '@/components/art-data';
import { nameStyleFor } from '@/lib/name-style';

/** The invitation's own look: the theme, palette and name style from the page JSON, on a wrapper. */
export function Frame({ invitation, children, className = '' }: { invitation: Page['invitation']; children: ReactNode; className?: string }) {
  return (
    <div
      className={`invite-root ${className}`}
      data-ona-root=""
      data-ona-theme={invitation.theme}
      data-ona-palette={invitation.palette}
      data-names={nameStyleFor(invitation.nameStyle, invitation.nameA, invitation.nameB)}
    >
      {children}
    </div>
  );
}

export function WeaveBand() {
  return (
    <div className="hero-band" aria-hidden="true">
      <div className="weave">{Array.from({ length: WEAVE_BAND_COUNT }, (_, i) => <i key={i} />)}</div>
    </div>
  );
}

export function Names({ a, b, id }: { a: string; b: string; id?: string }) {
  return (
    <h1 className="names" id={id} tabIndex={id ? -1 : undefined}>
      {a}<span className="amp">&amp;</span>{b}
    </h1>
  );
}
