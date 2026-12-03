import type { Metadata, Viewport } from 'next';
import { fontClasses } from './fonts';
import './globals.css';

// Default look; each invitation sets its own theme and palette on the root in milestone 1.
// The invite never follows the OS dark mode (DESIGN §2), so color-scheme comes from the tokens.
export const metadata: Metadata = {
  // Absolute URLs for link previews: crawlers need them.
  metadataBase: new URL(process.env.PUBLIC_BASE_URL ?? 'http://localhost:3001'),
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={fontClasses} data-ona-theme="woven" data-ona-palette="clay">
      <body>{children}</body>
    </html>
  );
}
