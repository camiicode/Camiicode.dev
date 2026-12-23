/**
 * Editorial reel interaction for the Work listing: prev/next controls, index
 * synchronization with the numbered list and keyboard support.
 */
export function initWorkReel(): () => void {
  const root = document.querySelector<HTMLElement>('[data-work-reel]');
  if (!root) return () => {};

  const frames = Array.from(root.querySelectorAll<HTMLElement>('[data-reel-frame]'));
  const prev = root.querySelector<HTMLButtonElement>('[data-reel-prev]');
  const next = root.querySelector<HTMLButtonElement>('[data-reel-next]');
  const indexEl = root.querySelector<HTMLElement>('[data-reel-index]');
  const activeCase = document.querySelector<HTMLElement>('[data-active-case]');
  const listItems = Array.from(document.querySelectorAll<HTMLElement>('[data-work-item]'));

  const total = frames.length;
  let current = 0;

  const sync = (): void => {
    frames.forEach((frame, i) => frame.classList.toggle('is-active', i === current));
    listItems.forEach((item, i) => item.classList.toggle('is-active', i === current));

    const label = `${String(current + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    if (indexEl) indexEl.textContent = label;
    if (activeCase) activeCase.textContent = `Case Study ${label}`;

    const frame = frames[current];
    if (frame) {
      frame.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const goTo = (index: number): void => {
    if (total === 0) return;
    current = ((index % total) + total) % total;
    sync();
  };

  const handlePrev = (): void => goTo(current - 1);
  const handleNext = (): void => goTo(current + 1);

  prev?.addEventListener('click', handlePrev);
  next?.addEventListener('click', handleNext);

  const keyHandler = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowLeft') {
      handlePrev();
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      handleNext();
      event.preventDefault();
    }
  };
  root.addEventListener('keydown', keyHandler);

  frames.forEach((frame, index) => {
    frame.addEventListener('click', () => goTo(index));
  });

  sync();

  return () => {
    prev?.removeEventListener('click', handlePrev);
    next?.removeEventListener('click', handleNext);
    root.removeEventListener('keydown', keyHandler);
  };
}
