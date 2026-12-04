/**
 * What the builder asks of the preview page (`/preview/{invitationId}?t=`), in the address and then by message.
 *
 * Address: `cover=hide` opens the page with no cover (the default shows it, as a guest sees it); `focus={id}` scrolls straight to a
 * section with no animation. Message, from the framing page only: `{ type: 'ona-preview', focus?, cover? }` does the same without a
 * reload, so moving between editors never reloads the page. The page posts `{ type: 'ona-preview-ready' }` once it is listening,
 * so the builder can send what changed while it was loading.
 *
 * The preview never takes focus: the builder's fields are beside it and the person is still typing in them.
 */
export const PREVIEW_MESSAGE = 'ona-preview';
export const PREVIEW_READY_MESSAGE = 'ona-preview-ready';

/** The ids on the invitation page the builder may scroll to. */
export const PREVIEW_TARGETS = ['top', 'when', 'where', 'day', 'dress', 'aso', 'stay', 'gifts', 'faq', 'rsvp', 'signoff'] as const;
export type PreviewTarget = (typeof PREVIEW_TARGETS)[number];

export const isPreviewTarget = (value: unknown): value is PreviewTarget => PREVIEW_TARGETS.includes(value as PreviewTarget);

export type PreviewOptions = {
  coverHidden: boolean;
  focus: PreviewTarget | null;
  /** The only origin whose messages are believed, and the only one we post to (the couple's web app). */
  parentOrigin: string;
};

/** The shape of a message from the builder, once checked. */
export type PreviewCommand = { focus?: PreviewTarget | null; cover?: 'show' | 'hide' };

export function readPreviewCommand(data: unknown): PreviewCommand | null {
  if (!data || typeof data !== 'object' || (data as { type?: unknown }).type !== PREVIEW_MESSAGE) return null;
  const { focus, cover } = data as { focus?: unknown; cover?: unknown };
  return {
    ...(focus === null || isPreviewTarget(focus) ? { focus } : {}),
    ...(cover === 'show' || cover === 'hide' ? { cover } : {}),
  };
}
