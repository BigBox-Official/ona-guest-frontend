import type { Metadata } from 'next';
import styles from './not-found.module.css';

// Every dead link is this one page (CLAUDE.md invariant 6): never says why. Fixed colours, so it
// doesn't depend on any invitation's theme. Static, so every dead link is the same bytes.
// The title is set twice on purpose: the `metadata` export puts it in the server HTML, and the element below keeps
// it after hydration (with the export alone, a browser tab was left with no title). React keeps one <title>.
export const metadata: Metadata = { title: "This invitation isn't available · Ona" };

const STRIPS = ['#B4532A', '#1F1B16', '#D9A441', '#E9DFCC', '#7A8B6F'];

export default function NotFound() {
  return (
    <main className={styles.page}>
      <title>This invitation isn&apos;t available · Ona</title>
      <div className={styles.card}>
        <span className={styles.mark} aria-hidden="true">
          {STRIPS.map((c) => <i key={c} style={{ background: c }} />)}
        </span>
        <h1 className={styles.title}>This invitation isn&apos;t available</h1>
        <p className={styles.message}>
          The link may be mistyped, or it may have changed. Ask whoever sent it to you for a new one.
        </p>
        <span className={styles.brand}>
          <span className={`${styles.mark} ${styles.small}`} aria-hidden="true">
            {STRIPS.slice(0, 3).map((c) => <i key={c} style={{ background: c }} />)}
          </span>
          Ona
        </span>
      </div>
    </main>
  );
}
