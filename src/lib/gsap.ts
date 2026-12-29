'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export const MOTION_MEDIA_QUERY = '(prefers-reduced-motion: no-preference)';
export const CIVIC_EASE = 'power3.out';
export const CIVIC_TACTILE_EASE = 'power2.out';

export function prefersMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(MOTION_MEDIA_QUERY).matches;
}

export { gsap, ScrollTrigger, useGSAP };
