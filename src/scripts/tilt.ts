import { mediaMatches } from '../lib/media';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const MAX_TILT = 7;

/** Pointer-driven 3D tilt with a radial highlight that tracks the cursor. */
export function initTilt(): () => void {
  if (!mediaMatches(FINE_POINTER) || mediaMatches(REDUCED_MOTION)) return () => {};

  const cleanups: Array<() => void> = [];

  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card) => {
    const handleMove = (event: PointerEvent): void => {
      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;

      const rotateX = (0.5 - y) * MAX_TILT * 2;
      const rotateY = (x - 0.5) * MAX_TILT * 2;

      card.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      card.style.setProperty('--glow-x', `${(x * 100).toFixed(2)}%`);
      card.style.setProperty('--glow-y', `${(y * 100).toFixed(2)}%`);
    };

    const reset = (): void => {
      card.style.transform = '';
    };

    card.addEventListener('pointermove', handleMove);
    card.addEventListener('pointerleave', reset);
    card.addEventListener('focusout', reset);

    cleanups.push(() => {
      card.removeEventListener('pointermove', handleMove);
      card.removeEventListener('pointerleave', reset);
      card.removeEventListener('focusout', reset);
      card.style.transform = '';
    });
  });

  return () => cleanups.forEach((fn) => fn());
}
