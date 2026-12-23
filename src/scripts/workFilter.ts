/**
 * Lightweight, progressive-enhancement category filter for the Work listing.
 *
 * Degrades gracefully when JavaScript is disabled: all cards stay visible and
 * the count keeps its server-rendered total.
 */
export function initWorkFilter(): () => void {
  const root = document.querySelector<HTMLElement>('[data-work-filter]');
  if (!root) return () => {};

  const pills = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-filter]'));
  const frames = Array.from(document.querySelectorAll<HTMLElement>('[data-reel-frame]'));
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-work-item]'));
  const count = document.querySelector<HTMLElement>('[data-work-count]');

  const handler = (event: Event): void => {
    const button = event.currentTarget as HTMLButtonElement;
    const filter = button.dataset.filter ?? 'all';

    pills.forEach((pill) => {
      pill.setAttribute('aria-pressed', String(pill === button));
    });

    let visible = 0;
    const showFor = (element: HTMLElement): boolean => {
      const category = element.dataset.category ?? '';
      return filter === 'all' || category === filter;
    };

    frames.forEach((frame) => {
      const show = showFor(frame);
      frame.hidden = !show;
    });

    items.forEach((item) => {
      const show = showFor(item);
      item.hidden = !show;
      if (show) visible += 1;
    });

    if (count) {
      count.textContent = `${String(visible).padStart(2, '0')} case studies`;
    }
  };

  pills.forEach((pill) => pill.addEventListener('click', handler));

  return () => {
    pills.forEach((pill) => pill.removeEventListener('click', handler));
  };
}
