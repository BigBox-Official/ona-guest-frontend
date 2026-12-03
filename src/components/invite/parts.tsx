import type { ReactNode } from 'react';
import { Art } from '@/components/art';
import { motif, RSVP_MOTIF } from '@/components/art-data';

/** Text with line breaks kept: blank lines split paragraphs, single ones become <br>. */
export function Paragraphs({ text, className }: { text?: string | null; className?: string }) {
  if (!text?.trim()) return null;
  return (
    <>
      {text.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean).map((block, i) => (
        <p key={i} className={className}>
          {block.split('\n').map((line, j) => (j ? [<br key={j} />, line] : line))}
        </p>
      ))}
    </>
  );
}

/** One section of the journey: a strip on the seam, with its kicker icon, heading and optional lede. */
export function Strip({
  id, index, kicker, label, heading, lede, children,
}: {
  id: string; index: number; kicker: string; label: string; heading: string; lede?: string; children?: ReactNode;
}) {
  return (
    <section className="strip" id={id === 'rsvp' ? 'rsvp' : undefined} aria-labelledby={`${id}-h`}>
      <span className="node" aria-hidden="true" />
      {id === 'rsvp' ? <Art markup={RSVP_MOTIF} /> : <Art markup={motif(index)} />}
      <div className="strip-head">
        <p className="kicker"><Art markup={kicker} />{label}</p>
        <h2 id={`${id}-h`}>{heading}</h2>
        {lede && <p className="lede">{lede}</p>}
      </div>
      <div className="strip-body">{children}</div>
    </section>
  );
}
