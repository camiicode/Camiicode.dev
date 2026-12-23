/**
 * Case study page enhancements: reduced-motion guard for hero and gallery
 * videos. Videos never autoplay under a reduced-motion preference.
 */
export function initCaseStudy(): () => void {
  const root = document.querySelector<HTMLElement>('[data-case-study]');
  if (!root) return () => {};

  const videos = Array.from(root.querySelectorAll<HTMLVideoElement>('[data-case-video]'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const apply = (): void => {
    videos.forEach((video) => {
      if (reducedMotion.matches) {
        video.pause();
        video.removeAttribute('autoplay');
      } else {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }
    });
  };

  apply();
  reducedMotion.addEventListener('change', apply);

  return () => {
    reducedMotion.removeEventListener('change', apply);
    videos.forEach((video) => video.pause());
  };
}
