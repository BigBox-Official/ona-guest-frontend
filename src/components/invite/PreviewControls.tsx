'use client';

import { useEffect } from 'react';
import { PREVIEW_READY_MESSAGE, readPreviewCommand, type PreviewOptions, type PreviewTarget } from './preview';

/** Scroll with no animation, however the page's own CSS scrolls. */
function scrollToTarget(id: PreviewTarget | null | undefined) {
  if (!id) return;
  if (id === 'top') window.scrollTo({ top: 0, behavior: 'instant' });
  else document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
}

/**
 * Preview only: scrolls to the section the builder is editing, on load and whenever it says so. Nothing here focuses an element,
 * so a field being typed in beside the frame keeps the keyboard.
 */
export function PreviewControls({ preview }: { preview: PreviewOptions }) {
  useEffect(() => {
    scrollToTarget(preview.focus);
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== preview.parentOrigin) return;
      const command = readPreviewCommand(event.data);
      if (command) scrollToTarget(command.focus);
    };
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: PREVIEW_READY_MESSAGE }, preview.parentOrigin);
    return () => window.removeEventListener('message', onMessage);
  }, [preview.focus, preview.parentOrigin]);
  return null;
}
