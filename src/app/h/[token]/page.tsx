import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isDeadLink } from '@/lib/page';
import { getHelperCard, helperAppUrl } from '@/lib/helper';
import styles from './helper.module.css';

/**
 * `/h/{token}`: a helper's invite. WhatsApp reads the preview card from this page; a person is sent on to the web
 * app at once. The card carries names and events only, so a forwarded link reveals nothing more.
 */
async function load(token: string) {
  try {
    return await getHelperCard(token);
  } catch (e) {
    if (isDeadLink(e)) notFound();
    throw e;
  }
}

const copy = (c: Awaited<ReturnType<typeof load>>) => {
  const couple = `${c.nameA} & ${c.nameB}`;
  return {
    title: `Help with ${couple}'s wedding`,
    // A used or expired invite has no name or events, and nor may an open co-host or planner invite: stay neutral.
    description:
      !c.firstName && c.events.length === 0
        ? 'Open this to see your invite.'
        : `${c.firstName ?? 'Hey'}, you've been asked to help. Get started.`,
  };
};

export async function generateMetadata({ params }: PageProps<'/h/[token]'>): Promise<Metadata> {
  const { title, description } = copy(await load((await params).token));
  return {
    title,
    description,
    openGraph: { type: 'website', siteName: 'Ona', title, description },
    other: { referrer: 'no-referrer' },
  };
}

export default async function HelperInvitePage({ params }: PageProps<'/h/[token]'>) {
  const { token } = await params;
  const card = await load(token);
  const url = helperAppUrl(token);
  const { title, description } = copy(card);
  return (
    <main className={styles.page}>
      {/* Crawlers don't follow meta refresh, so they read the card; people move on straight away. */}
      <meta httpEquiv="refresh" content={`0;url=${url}`} />
      <h1 className={styles.title}>{title}</h1>
      <p>{description}</p>
      {card.events.length > 0 && <p className={styles.events}>{card.events.map((e) => e.label).join(' · ')}</p>}
      <a className={styles.link} href={url}>Continue to Ona</a>
    </main>
  );
}
