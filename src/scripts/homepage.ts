/**
 * Homepage below-the-fold interactions: reveal on scroll, horizontal timeline,
 * featured work carousel, lab mask reveal and orb parallax.
 *
 * Ported from the owner's `temp-index.html` prototype. Every listener and
 * timer is torn down on unmount so Astro View Transitions cannot accumulate
 * duplicates, and all motion is skipped under `prefers-reduced-motion: reduce`.
 */
export function initHomepage(): () => void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const reveals = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
  let revealObserver: IntersectionObserver | null = null;
  if (!reducedMotion.matches && reveals.length > 0 && typeof IntersectionObserver !== 'undefined') {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    reveals.forEach((el) => revealObserver?.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // ---------- About timeline ----------
  const wrap = document.getElementById('timelineWrap') as HTMLElement | null;
  const track = document.getElementById('track') as HTMLElement | null;
  const trackFill = document.getElementById('trackFill') as HTMLElement | null;
  const trackBar = document.getElementById('trackBar') as HTMLElement | null;
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('.node'));

  let timelineMaxShift = 0;
  let timelineResizeHandler: (() => void) | null = null;
  let timelineScrollHandler: (() => void) | null = null;

  if (wrap && track) {
    const layoutTimeline = (): void => {
      const stickyH = window.innerHeight;
      const lastNode = nodes[nodes.length - 1];
      // Shift distance that brings the last milestone card's center onto the
      // active focal slot (viewport center). Using the last node's offset keeps
      // the trailing gutter (padding) accounted for, which scrollWidth omits.
      const maxShift = lastNode
        ? Math.max(0, lastNode.offsetLeft + lastNode.offsetWidth / 2 - window.innerWidth / 2)
        : 0;
      wrap.style.height = `${stickyH + maxShift}px`;
      timelineMaxShift = maxShift;
    };

    const updateTimeline = (): void => {
      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = wrap.offsetHeight - vh;
      const scrolled = Math.min(Math.max(-rect.top, 0), total);
      const p = total > 0 ? scrolled / total : 0;

      track.style.transform = `translateX(${-(p * timelineMaxShift)}px)`;
      const pct = `${(p * 100).toFixed(1)}%`;
      if (trackFill) trackFill.style.width = pct;
      if (trackBar) trackBar.style.width = pct;

      const center = window.innerWidth / 2;
      let closest = 0;
      let minDist = Infinity;
      nodes.forEach((node, i) => {
        const r = node.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const d = Math.abs(cx - center);
        if (d < minDist) {
          minDist = d;
          closest = i;
        }
      });
      nodes.forEach((node, i) => node.classList.toggle('active', i === closest));
    };

    layoutTimeline();
    updateTimeline();

    timelineResizeHandler = () => {
      layoutTimeline();
      updateTimeline();
    };
    timelineScrollHandler = () => updateTimeline();

    window.addEventListener('resize', timelineResizeHandler);
    window.addEventListener('scroll', timelineScrollHandler, { passive: true });
  }

  // ---------- Featured carousel ----------
  const slides = Array.from(document.querySelectorAll<HTMLElement>('.slide'));
  const dotsContainer = document.getElementById('dots') as HTMLElement | null;
  const indexEl = document.getElementById('carouselIndex') as HTMLElement | null;
  const prevBtn = document.getElementById('prev') as HTMLButtonElement | null;
  const nextBtn = document.getElementById('next') as HTMLButtonElement | null;
  const carousel = document.getElementById('carousel') as HTMLElement | null;

  let current = 0;
  let autoplayTimer: number | null = null;
  const slideHandlers: Array<() => void> = [];

  if (slides.length > 0 && dotsContainer) {
    slides.forEach((_, i) => {
      const btn = document.createElement('button');
      btn.className = `dot-btn${i === 0 ? ' active' : ''}`;
      btn.setAttribute('aria-label', `Go to slide ${i + 1}`);
      const handler = () => goTo(i);
      btn.addEventListener('click', handler);
      slideHandlers.push(() => btn.removeEventListener('click', handler));
      dotsContainer.appendChild(btn);
    });
    const dots = Array.from(dotsContainer.children) as HTMLElement[];

    const resetAutoplay = (): void => {
      if (autoplayTimer !== null) window.clearInterval(autoplayTimer);
      if (reducedMotion.matches) {
        autoplayTimer = null;
        return;
      }
      autoplayTimer = window.setInterval(() => goTo(current + 1), 6000);
    };

    function goTo(i: number): void {
      if (i === current) return;
      slides[current].classList.remove('active');
      dots[current]?.classList.remove('active');
      current = (i + slides.length) % slides.length;
      slides[current].classList.add('active');
      dots[current]?.classList.add('active');
      if (indexEl) {
        indexEl.textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      }
      resetAutoplay();
    }

    const next = (): void => goTo(current + 1);
    const prev = (): void => goTo(current - 1);

    const nextHandler = (): void => next();
    const prevHandler = (): void => prev();
    nextBtn?.addEventListener('click', nextHandler);
    prevBtn?.addEventListener('click', prevHandler);
    slideHandlers.push(() => nextBtn?.removeEventListener('click', nextHandler));
    slideHandlers.push(() => prevBtn?.removeEventListener('click', prevHandler));

    if (carousel) {
      const enterHandler = (): void => {
        if (autoplayTimer !== null) window.clearInterval(autoplayTimer);
        autoplayTimer = null;
      };
      const leaveHandler = (): void => resetAutoplay();
      carousel.addEventListener('mouseenter', enterHandler);
      carousel.addEventListener('mouseleave', leaveHandler);
      slideHandlers.push(() => carousel.removeEventListener('mouseenter', enterHandler));
      slideHandlers.push(() => carousel.removeEventListener('mouseleave', leaveHandler));

      let touchStartY = 0;
      const touchStartHandler = (e: TouchEvent): void => {
        touchStartY = e.touches[0]?.clientY ?? 0;
      };
      const touchEndHandler = (e: TouchEvent): void => {
        const dy = (e.changedTouches[0]?.clientY ?? 0) - touchStartY;
        if (Math.abs(dy) > 50) {
          dy < 0 ? next() : prev();
        }
      };
      carousel.addEventListener('touchstart', touchStartHandler, { passive: true });
      carousel.addEventListener('touchend', touchEndHandler, { passive: true });
      slideHandlers.push(() => carousel.removeEventListener('touchstart', touchStartHandler));
      slideHandlers.push(() => carousel.removeEventListener('touchend', touchEndHandler));
    }

    resetAutoplay();
  }

  // ---------- Lab mask reveal ----------
  const maskSec = document.getElementById('maskSec') as HTMLElement | null;
  const maskImage = document.getElementById('maskImage') as HTMLElement | null;
  const maskSticky = document.getElementById('maskSticky') as HTMLElement | null;

  let maskScrollHandler: (() => void) | null = null;
  let maskResizeHandler: (() => void) | null = null;

  if (maskSec && maskImage) {
    const updateMask = (): void => {
      const rect = maskSec.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = maskSec.offsetHeight - vh;
      const scrolled = Math.min(Math.max(-rect.top, 0), total);
      const p = total > 0 ? scrolled / total : 0;
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

      const top = 50 - e * 50;
      const bottom = 50 + e * 50;
      const left = 50 - e * 50;
      const right = 50 + e * 50;

      const points = [
        `${left}% ${top}%`,
        `${right}% ${top}%`,
        `${right}% 50%`,
        `${left}% 50%`,
        `${left}% 50%`,
        `${right}% 50%`,
        `${right}% ${bottom}%`,
        `${left}% ${bottom}%`,
      ].join(', ');

      maskImage.style.clipPath = `polygon(${points})`;
      (maskImage.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = `polygon(${points})`;
      maskSticky?.classList.toggle('revealed', e > 0.92);
    };

    updateMask();
    maskScrollHandler = () => updateMask();
    maskResizeHandler = () => updateMask();
    window.addEventListener('scroll', maskScrollHandler, { passive: true });
    window.addEventListener('resize', maskResizeHandler);
  }

  // ---------- Orb parallax ----------
  const sections = Array.from(document.querySelectorAll<HTMLElement>('section[id]'));
  let orbScrollHandler: (() => void) | null = null;

  const updateOrbs = (): void => {
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.top < vh && rect.bottom > 0) {
        const p = rect.top / vh;
        sec.querySelectorAll<HTMLElement>('.fx__orb').forEach((orb, i) => {
          const dir = i === 0 ? 1 : -1;
          orb.style.transform = `translate3d(0, ${(p * 60 * dir).toFixed(1)}px, 0)`;
        });
      }
    });
  };
  updateOrbs();
  orbScrollHandler = () => updateOrbs();
  window.addEventListener('scroll', orbScrollHandler, { passive: true });

  // ---------- Reduced motion listener ----------
  const motionChangeHandler = (): void => {
    if (reducedMotion.matches) {
      reveals.forEach((el) => el.classList.add('is-visible'));
    }
  };
  if (typeof reducedMotion.addEventListener === 'function') {
    reducedMotion.addEventListener('change', motionChangeHandler);
  }

  return () => {
    revealObserver?.disconnect();
    revealObserver = null;

    if (timelineResizeHandler) window.removeEventListener('resize', timelineResizeHandler);
    if (timelineScrollHandler) window.removeEventListener('scroll', timelineScrollHandler);
    timelineResizeHandler = null;
    timelineScrollHandler = null;

    slideHandlers.forEach((teardown) => teardown());

    if (maskScrollHandler) window.removeEventListener('scroll', maskScrollHandler);
    if (maskResizeHandler) window.removeEventListener('resize', maskResizeHandler);
    maskScrollHandler = null;
    maskResizeHandler = null;

    if (orbScrollHandler) window.removeEventListener('scroll', orbScrollHandler);
    orbScrollHandler = null;

    if (autoplayTimer !== null) window.clearInterval(autoplayTimer);
    autoplayTimer = null;

    if (typeof reducedMotion.removeEventListener === 'function') {
      reducedMotion.removeEventListener('change', motionChangeHandler);
    }
  };
}
