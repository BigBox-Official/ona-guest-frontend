import type { Metadata } from 'next';
import type { GuestPageOgEntity } from '@/api/sdk';
import { OG_SIZE, ogAlt } from '@/lib/og-look';

/** The page's link-preview tags from the API's `og` block. `image` is a path on this host (metadataBase makes it absolute). */
export function ogMetadata(og: GuestPageOgEntity, image: string): Metadata {
  const alt = ogAlt(og);
  const images = [{ url: image, ...OG_SIZE, alt }];
  return {
    title: og.title,
    description: og.description,
    openGraph: { type: 'website', title: og.title, description: og.description, images },
    twitter: { card: 'summary_large_image', title: og.title, description: og.description, images: [{ url: image, alt }] },
  };
}
