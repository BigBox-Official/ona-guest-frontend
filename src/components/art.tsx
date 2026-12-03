import type { ComponentProps } from 'react';

/**
 * Decorative SVG art (art-data.ts) is written as markup strings, as in the locked prototype. This turns
 * one `<svg …>…</svg>` string into a real `<svg>` element: its attributes become props and its inner
 * markup is set as the element's content. The strings are written in this repo, never guest input.
 */
const SVG = /^<svg\s([^>]*)>([\s\S]*)<\/svg>$/;
const ATTR = /([\w:-]+)="([^"]*)"/g;
const camel = (name: string) => name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function parse(markup: string) {
  const match = SVG.exec(markup);
  if (!match) throw new Error('Art: not an <svg> string');
  const props: Record<string, unknown> = {};
  for (const [, name, value] of match[1].matchAll(ATTR)) {
    if (name === 'class') props.className = value;
    else if (name === 'style') {
      props.style = Object.fromEntries(
        value.split(';').filter(Boolean).map((d) => {
          const [k, v] = d.split(':');
          const key = k.trim();
          return [key.startsWith('--') ? key : camel(key), v.trim()];
        }),
      );
    } else props[name.startsWith('aria-') || name.startsWith('data-') ? name : camel(name)] = value;
  }
  return { props, inner: match[2] };
}

export function Art({ markup, ...extra }: { markup: string } & ComponentProps<'svg'>) {
  const { props, inner } = parse(markup);
  return <svg {...props} {...extra} dangerouslySetInnerHTML={{ __html: inner }} />;
}
