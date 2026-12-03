'use client';

import { useState } from 'react';

/** Copies a value; falls back to showing it so the guest can copy it by hand. */
export function CopyButton({ value, label = 'Copy', className = 'copy' }: { value: string; label?: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'failed'>('idle');
  async function copy() {
    let ok = true;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      ok = false;
    }
    setState(ok ? 'ok' : 'failed');
    setTimeout(() => setState('idle'), 2200);
  }
  return (
    <button type="button" className={`${className}${state === 'ok' ? ' ok' : ''}`} onClick={copy}>
      {state === 'ok' ? 'Copied' : state === 'failed' ? value : label}
    </button>
  );
}
