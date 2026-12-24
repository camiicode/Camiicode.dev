/**
 * Global top scroll progress bar (`#progress`), rendered in BaseLayout on every
 * route. Binds per page through AnimationLifecycle so listeners never leak across
 * Astro View Transitions.
 */
export function initScrollProgress(): () => void {
  const progress = document.getElementById('progress') as HTMLElement | null;
  if (!progress) return () => {};

  const update = (): void => {
    const root = document.documentElement;
    const max = root.scrollHeight - root.clientHeight;
    const ratio = max > 0 ? root.scrollTop / max : 0;
    const pct = Math.min(100, Math.max(0, ratio * 100));
    progress.style.width = `${pct}%`;
  };

  // Reset on (re)mount, then measure the current position.
  progress.style.width = '0%';
  update();

  const onScroll = (): void => update();
  const onResize = (): void => update();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
  };
}