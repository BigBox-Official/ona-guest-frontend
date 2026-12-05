'use client';

import { useEffect } from 'react';
import { PREVIEW_READY_MESSAGE, PREVIEW_TARGETS, readPreviewCommand, type PreviewOptions, type PreviewTarget } from './preview';

/**
 * Scroll this page's own window with no animation, however its CSS scrolls. Not `scrollIntoView`: inside a frame it also scrolls the
 * page that embeds us (the builder), which would push its header off the screen.
 */
function scrollToTarget(id: PreviewTarget | null | undefined) {
  if (!id) return;
  if (id === 'top') return void window.scrollTo({ top: 0, behavior: 'instant' });
  // A section that is switched off (or empty) isn't on the page: go to where it would sit, which is the next section that is.
  const from = PREVIEW_TARGETS.indexOf(id);
  for (const candidate of PREVIEW_TARGETS.slice(from)) {
    const el = candidate === 'top' ? null : document.getElementById(candidate);
    if (!el) continue;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
    return;
  }
}

/**
 * Preview only: scrolls to the section the builder is editing, on load and whenever it says so. Nothing here focuses an element,
 * so a field being typed in beside the frame keeps the keyboard.
 */
export function PreviewControls({ preview }: { preview: PreviewOptions }) {
  useEffect(() => {
    // Once now, once the first frame has laid out, and once everything (fonts, images) has loaded and moved things.
    scrollToTarget(preview.focus);
    const frame = requestAnimationFrame(() => scrollToTarget(preview.focus));
    const onLoad = () => scrollToTarget(preview.focus);
    if (document.readyState !== 'complete') window.addEventListener('load', onLoad, { once: true });
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== preview.parentOrigin) return;
      const command = readPreviewCommand(event.data);
      if (command) scrollToTarget(command.focus);
    };
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: PREVIEW_READY_MESSAGE }, preview.parentOrigin);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('message', onMessage);
    };
  }, [preview.focus, preview.parentOrigin]);
  return null;
}
