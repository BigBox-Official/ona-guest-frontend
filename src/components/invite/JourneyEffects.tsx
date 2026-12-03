'use client';

import { useEffect } from 'react';

/**
 * The seam fill (transform only) and the section reveal, both on scroll. Sections already in view at load
 * stay as they are; the rest fade in as they come up. Reduced motion skips the reveal (DESIGN §8.4).
 */
export function JourneyEffects() {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fill = document.getElementById('seam-fill');
    const journey = document.getElementById('journey');
    let ticking = false;
    const seam = () => {
      if (fill && journey) {
        const rect = journey.getBoundingClientRect();
        fill.style.transform = `scaleY(${Math.min(1, Math.max(0, (innerHeight * 0.6 - rect.top) / rect.height))})`;
      }
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(seam);
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', seam);
    seam();

    let observer: IntersectionObserver | undefined;
    if (!reduce && 'IntersectionObserver' in window) {
      const o = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.remove('rv');
              o.unobserve(entry.target);
            }
          }),
        { rootMargin: '0px 0px -12% 0px' },
      );
      observer = o;
      document.querySelectorAll('.strip, .journey > .divider').forEach((el) => {
        if (el.getBoundingClientRect().top > innerHeight) {
          el.classList.add('rv');
          o.observe(el);
        }
      });
    }
    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', seam);
      observer?.disconnect();
    };
  }, []);
  return null;
}
