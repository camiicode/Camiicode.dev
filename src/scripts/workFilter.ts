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
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-work-card]'));
  const count = document.querySelector<HTMLElement>('[data-work-count]');

  const handler = (event: Event): void => {
    const button = event.currentTarget as HTMLButtonElement;
    const filter = button.dataset.filter ?? 'all';

    pills.forEach((pill) => {
      pill.setAttribute('aria-pressed', String(pill === button));
    });

    let visible = 0;
    cards.forEach((card) => {
      const category = card.dataset.category ?? '';
      const show = filter === 'all' || category === filter;
      card.hidden = !show;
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
