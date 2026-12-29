'use client';

import type { RefObject } from 'react';
import {
  gsap,
  ScrollTrigger,
  useGSAP,
  MOTION_MEDIA_QUERY,
} from '@/lib/gsap';

export type LandingSectionId =
  | '#masalah'
  | '#sistem'
  | '#alur'
  | '#wilayah'
  | null;

const SECTION_IDS: Exclude<LandingSectionId, null>[] = [
  '#masalah',
  '#sistem',
  '#alur',
  '#wilayah',
];

export function useLandingMotion(
  containerRef: RefObject<HTMLDivElement | null>,
  onActiveSectionChange: (section: LandingSectionId) => void,
): void {
  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;

      // Functional triggers active for all users including reduced motion
      SECTION_IDS.forEach((id) => {
        const el = root.querySelector<HTMLElement>(id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 42%',
          end: 'bottom 42%',
          onEnter: () => onActiveSectionChange(id),
          onEnterBack: () => onActiveSectionChange(id),
          ...(id === '#masalah'
            ? { onLeaveBack: () => onActiveSectionChange(null) }
            : {}),
        });
      });

      root
        .querySelectorAll<HTMLElement>('[data-route-flow]')
        .forEach((el) => {
          const trigger =
            el.closest<HTMLElement>('[data-reveal-band="fleet"]') ?? el;
          ScrollTrigger.create({
            trigger,
            start: 'top bottom',
            end: 'bottom top',
            onToggle: (self) => {
              el.dataset.inView = String(self.isActive);
            },
          });
        });

      const mm = gsap.matchMedia();

      mm.add(MOTION_MEDIA_QUERY, () => {
        const foldLimit = window.innerHeight * 0.94;

        // Hero: NEVER set opacity: 0 on text or photo (eliminates hydration flash).
        // Animate only the crisp hardware meter bars and 4-color Ingub swatches.
        const heroBars = root.querySelectorAll<HTMLElement>(
          '[data-hero-swatch], [data-hero-meter]',
        );
        if (heroBars.length > 0) {
          gsap.fromTo(
            heroBars,
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.6,
              stagger: 0.055,
              ease: 'power3.out',
              transformOrigin: 'left center',
              force3D: true,
              clearProps: 'transform',
            },
          );
        }

        // Scroll-revealed sections: pre-hide ONLY elements currently below the fold
        // so already-visible elements never snap to opacity: 0 on scroll or reload.
        root
          .querySelectorAll<HTMLElement>(
            '[data-reveal-section], [data-reveal-band]',
          )
          .forEach((section) => {
            const items = Array.from(
              section.querySelectorAll<HTMLElement>('[data-reveal-item]'),
            );
            const bench = Array.from(
              section.querySelectorAll<HTMLElement>('[data-reveal-bench]'),
            );
            const candidates =
              items.length > 0 ? items : bench.length > 0 ? bench : [section];
            const belowFold = candidates.filter(
              (el) => el.getBoundingClientRect().top > foldLimit,
            );
            if (belowFold.length === 0) return;

            gsap.set(belowFold, { y: 18, opacity: 0, force3D: true });

            ScrollTrigger.create({
              trigger: section,
              start: 'top 92%',
              once: true,
              invalidateOnRefresh: true,
              onEnter: () => {
                gsap.to(belowFold, {
                  y: 0,
                  opacity: 1,
                  duration: 0.52,
                  stagger: 0.06,
                  ease: 'power2.out',
                  force3D: true,
                  overwrite: 'auto',
                  clearProps: 'transform,opacity',
                });
              },
            });
          });

        // Network ledger rows batch: pre-hide ONLY below-fold rows
        const networkRows = Array.from(
          root.querySelectorAll<HTMLElement>('[data-network-row]'),
        ).filter((el) => el.getBoundingClientRect().top > foldLimit);

        if (networkRows.length > 0) {
          gsap.set(networkRows, { y: 12, opacity: 0, force3D: true });

          ScrollTrigger.batch(networkRows, {
            start: 'top 94%',
            once: true,
            interval: 0.06,
            batchMax: 12,
            onEnter: (batch) => {
              gsap.to(batch, {
                y: 0,
                opacity: 1,
                duration: 0.4,
                stagger: 0.025,
                ease: 'power2.out',
                force3D: true,
                overwrite: 'auto',
                clearProps: 'transform,opacity',
              });
            },
          });
        }

        // Closing CTA band: pre-hide ONLY if currently below fold
        const closingEls = Array.from(
          root.querySelectorAll<HTMLElement>('[data-reveal-closing]'),
        ).filter((el) => el.getBoundingClientRect().top > foldLimit);

        closingEls.forEach((closingEl) => {
          gsap.set(closingEl, { y: 16, opacity: 0, force3D: true });

          ScrollTrigger.create({
            trigger: closingEl,
            start: 'top 94%',
            once: true,
            invalidateOnRefresh: true,
            onEnter: () => {
              gsap.to(closingEl, {
                y: 0,
                opacity: 1,
                duration: 0.48,
                ease: 'power2.out',
                force3D: true,
                overwrite: 'auto',
                clearProps: 'transform,opacity',
              });
            },
          });
        });
      });

      let cancelled = false;
      if (typeof document !== 'undefined' && 'fonts' in document) {
        document.fonts.ready.then(() => {
          if (!cancelled) ScrollTrigger.refresh();
        });
      }

      return () => {
        cancelled = true;
        mm.revert();
      };
    },
    { scope: containerRef },
  );
}
