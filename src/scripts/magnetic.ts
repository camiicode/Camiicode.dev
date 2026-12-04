import gsap from 'gsap';

import { shouldMagnetise } from '../lib/cursorTarget';
import { mediaMatches } from '../lib/media';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const STRENGTH = 0.3;
const MAX_OFFSET = 16;
const SELECTOR = '[data-magnetic], .btn, .social-icon, .social-link, .theme-toggle, .cv-lang';

/**
 * Magnetic pull for primary buttons and social links.
 * Only runs on fine pointers and when the visitor allows motion.
 */
export function initMagnetic(): () => void {
  if (!mediaMatches(FINE_POINTER) || mediaMatches(REDUCED_MOTION)) return () => {};

  const cleanups: Array<() => void> = [];

  document.querySelectorAll<HTMLElement>(SELECTOR).forEach((element) => {
    // Controls inside a `data-cursor-no-pull` subtree stay still under the
    // pointer, matching the precise cursor state they resolve to.
    if (!shouldMagnetise(element)) return;

    const moveX = gsap.quickTo(element, 'x', { duration: 0.5, ease: 'power3.out' });
    const moveY = gsap.quickTo(element, 'y', { duration: 0.5, ease: 'power3.out' });

    const handleMove = (event: PointerEvent): void => {
      const rect = element.getBoundingClientRect();
      const offsetX = (event.clientX - (rect.left + rect.width / 2)) * STRENGTH;
      const offsetY = (event.clientY - (rect.top + rect.height / 2)) * STRENGTH;

      moveX(gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET, offsetX));
      moveY(gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET, offsetY));
    };

    const handleLeave = (): void => {
      moveX(0);
      moveY(0);
    };

    element.addEventListener('pointermove', handleMove);
    element.addEventListener('pointerleave', handleLeave);
    element.addEventListener('blur', handleLeave);

    cleanups.push(() => {
      element.removeEventListener('pointermove', handleMove);
      element.removeEventListener('pointerleave', handleLeave);
      element.removeEventListener('blur', handleLeave);
      gsap.killTweensOf(element);
    });
  });

  return () => cleanups.forEach((fn) => fn());
}
