import type { Page } from '@/lib/page';
import { Art } from '@/components/art';
import { DIVIDERS, HERO_RING, sharedDefs, SIGNOFF_DIVIDER } from '@/components/art-data';
import { dayMonth, initial, numericDate, shortDate } from '@/lib/format';
import { coupleOf, HERO_SUB, openLinkInvite, plusOnesCopy, startsAtOf } from '@/lib/invite';
import { Frame, Names, WeaveBand } from './Frame';
import { JourneyEffects } from './JourneyEffects';
import { Opening } from './Opening';
import { PreviewControls } from './PreviewControls';
import type { PreviewOptions } from './preview';
import { RsvpSection } from './RsvpSection';
import { AsoebiSection, DaySection, DressSection, FaqSection, GiftsSection, StaySection, WhenSection, WhereSection } from './sections';

function Hero({ page }: { page: Page }) {
  const { invitation: inv, greeting } = page;
  const event = inv.event;
  const content = inv.content!;
  const allowance = page.allowance ?? 0;
  const sub = event?.kind === 'other' && event.name ? `invite you to ${event.name}` : (HERO_SUB[event?.kind ?? 'white'] ?? HERO_SUB.white);
  const venue = content.where?.venue;
  const replyBy = content.rsvp.replyBy;
  return (
    <header className="hero" id="top">
      <WeaveBand />
      <Art markup={HERO_RING} />
      <div className="hero-card">
        <p className="eyebrow">Together with their families</p>
        <Names a={inv.nameA} b={inv.nameB} id="hero-title" />
        <p className="sub">{sub}</p>
        <p className="date-line">
          <span>{event?.date ? shortDate(event.date) : 'Date to be announced'}</span>
          {venue && <><span className="dot" /><span>{venue}</span></>}
        </p>
        <p className="for">
          {greeting ? <>Reserved for <b>{greeting}</b> <span>{plusOnesCopy(allowance)}</span></> : openLinkInvite(allowance)}
        </p>
        <a className="btn" href="#rsvp">{replyBy ? `Respond by ${dayMonth(replyBy)}` : 'Respond'}</a>
        <p className="scroll-hint">Scroll for the details ↓</p>
      </div>
    </header>
  );
}

function Signoff({ page }: { page: Page }) {
  const { nameA, nameB, emblem, event } = page.invitation;
  return (
    <footer className="signoff" id="signoff">
      <svg className="emblem" viewBox="0 0 120 120" aria-hidden="true"><use href={`#em-${emblem ?? 'monogram'}`} /></svg>
      <Art markup={SIGNOFF_DIVIDER} />
      <p className="names">{nameA} <span className="amp-inline">&amp;</span> {nameB}</p>
      {event?.date && <p className="date-line"><span>{numericDate(event.date)}</span></p>}
      <p className="made">Invitation made with <a>Ọ̀nà</a></p>
    </footer>
  );
}

/** The live invitation: cover, hero, the journey of sections, the sign-off, music. */
export function Invitation({ page, editToken, preview }: { page: Page; editToken?: string; preview?: PreviewOptions }) {
  const { invitation: inv } = page;
  const content = inv.content!;
  const startsAt = startsAtOf(page);
  const { where, day, dress, asoebi, stay, gifts, faq } = content;
  const sections = [
    (i: number) => <WhenSection key="when" index={i} invitation={inv} startsAt={startsAt} hasTime={!!page.event?.hasTime} replyBy={content.rsvp.replyBy} />,
    ...(where ? [(i: number) => <WhereSection key="where" index={i} where={where} />] : []),
    ...(day ? [(i: number) => <DaySection key="day" index={i} day={day} />] : []),
    ...(dress ? [(i: number) => <DressSection key="dress" index={i} dress={dress} />] : []),
    ...(asoebi ? [(i: number) => <AsoebiSection key="aso" index={i} asoebi={asoebi} />] : []),
    ...(stay ? [(i: number) => <StaySection key="stay" index={i} stay={stay} />] : []),
    ...(gifts ? [(i: number) => <GiftsSection key="gifts" index={i} gifts={gifts} currency={inv.currency} />] : []),
    ...(faq ? [(i: number) => <FaqSection key="faq" index={i} faq={faq} />] : []),
    (i: number) => <RsvpSection key="rsvp" page={page} index={i} editToken={editToken} />,
  ];
  const monogram = `${initial(inv.nameA)}&${initial(inv.nameB)}`;
  return (
    <Frame invitation={inv}>
      {page.mode === 'preview' && <p className="preview-flag" role="status">Preview · Replies are off</p>}
      <Art markup={sharedDefs(monogram)} />
      <Opening
        mode={page.mode}
        token={page.token}
        openLinkCode={page.openLinkCode}
        couple={coupleOf(page)}
        who={{ greeting: page.greeting, plusOnes: plusOnesCopy(page.allowance ?? 0) }}
        initials={[initial(inv.nameA), initial(inv.nameB)]}
        music={page.music ?? null}
        preview={page.mode === 'preview' ? preview : undefined}
      />
      {page.mode === 'preview' && preview && <PreviewControls preview={preview} />}
      <div className="layout">
        <Hero page={page} />
        <main className="journey" id="journey">
          <div className="seam" aria-hidden="true"><div className="seam-fill" id="seam-fill" /></div>
          {sections.map((render, i) => [i ? <Art key={`d${i}`} markup={DIVIDERS[(i - 1) % 2]} /> : null, render(i)])}
        </main>
        <Signoff page={page} />
      </div>
      <JourneyEffects />
    </Frame>
  );
}
