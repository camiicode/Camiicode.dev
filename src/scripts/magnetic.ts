import gsap from 'gsap';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const STRENGTH = 0.3;
const MAX_OFFSET = 16;

/**
 * Magnetic pull for primary buttons and social links.
 * Only runs on fine pointers and when the visitor allows motion.
 */
export function initMagneticElements(): void {
  if (!window.matchMedia(FINE_POINTER).matches) return;
  if (window.matchMedia(REDUCED_MOTION).matches) return;

  const selector = '[data-magnetic], .btn, .social-icon, .social-link, .theme-toggle, .cv-lang';
  const elements = Array.from(document.querySelectorAll<HTMLElement>(selector));

  elements.forEach((element) => {
    const moveX = gsap.quickTo(element, 'x', { duration: 0.5, ease: 'power3.out' });
    const moveY = gsap.quickTo(element, 'y', { duration: 0.5, ease: 'power3.out' });

    const handleMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      const offsetX = (event.clientX - (rect.left + rect.width / 2)) * STRENGTH;
      const offsetY = (event.clientY - (rect.top + rect.height / 2)) * STRENGTH;

      moveX(gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET, offsetX));
      moveY(gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET, offsetY));
    };

    const handleLeave = () => {
      moveX(0);
      moveY(0);
    };

    element.addEventListener('pointermove', handleMove);
    element.addEventListener('pointerleave', handleLeave);
    element.addEventListener('blur', handleLeave);
  });
}

initMagneticElements();
