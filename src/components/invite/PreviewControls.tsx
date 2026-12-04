'use client';

import { useEffect } from 'react';
import { PREVIEW_READY_MESSAGE, readPreviewCommand, type PreviewOptions, type PreviewTarget } from './preview';

/**
 * Scroll this page's own window with no animation, however its CSS scrolls. Not `scrollIntoView`: inside a frame it also scrolls the
 * page that embeds us (the builder), which would push its header off the screen.
 */
function scrollToTarget(id: PreviewTarget | null | undefined) {
  if (!id) return;
  const top = id === 'top' ? 0 : document.getElementById(id)?.getBoundingClientRect().top;
  if (top === undefined) return;
  window.scrollTo({ top: id === 'top' ? 0 : top + window.scrollY, behavior: 'instant' });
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
