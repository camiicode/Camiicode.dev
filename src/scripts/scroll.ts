import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getHeroScroll } from '../lib/heroScroll';
import { mediaMatches } from '../lib/media';
import { onCoalescedResize } from '../lib/resize';
import { getSmoothScroll, releaseSmoothScroll } from '../lib/smoothScroll';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function hasBrowserMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

/** Splits a heading into masked words so each one can slide into place. */
function splitWords(element: HTMLElement): HTMLElement[] {
  if (element.dataset.splitReady === 'true') return [];

  const text = element.textContent?.trim();
  if (!text) return [];

  const words = text.split(/\s+/);
  element.textContent = '';

  const inners = words.map((word, index) => {
    const mask = document.createElement('span');
    mask.className = 'split-word';

    const inner = document.createElement('span');
    inner.className = 'split-word__inner';
    inner.textContent = word;

    mask.append(inner);
    element.append(mask);
    if (index < words.length - 1) element.append(document.createTextNode(' '));

    return inner;
  });

  element.dataset.splitReady = 'true';

  return inners;
}

/**
 * Binds every scroll-driven effect of the current page and returns its teardown.
 *
 * All tweens and ScrollTriggers are created inside a GSAP context, so a single
 * `revert()` releases them before the router swaps the document.
 */
export function initScroll(): () => void {
  // ScrollTrigger and Lenis both assume a real layout engine and a `matchMedia`
  // implementation, which the unit-test environment does not provide.
  if (!hasBrowserMedia()) return () => {};

  gsap.registerPlugin(ScrollTrigger);

  const reducedMotion = mediaMatches(REDUCED_MOTION);

  // A visitor who turns motion off mid-session must lose the smoothing too.
  if (reducedMotion) releaseSmoothScroll();

  const smooth = reducedMotion ? null : getSmoothScroll();
  const heroScroll = getHeroScroll();

  // Everything this page creates is above this line, so anything newer is hers
  // to kill on teardown even if it escaped the GSAP context.
  const baseline = new Set(ScrollTrigger.getAll());
  let disposed = false;

  smooth?.start();

  const context = gsap.context(() => {
    /** The hero progress that drives the Three.js scene. */
    if (document.querySelector('[data-hero]')) {
      ScrollTrigger.create({
        trigger: '[data-hero]',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          heroScroll.progress = self.progress;
        },
        onRefresh: (self) => {
          heroScroll.progress = self.progress;
        },
      });
    }

    /** Word-by-word reveal for the main headings. */
    document.querySelectorAll<HTMLElement>('[data-split]').forEach((element) => {
      const words = splitWords(element);
      if (words.length === 0 || reducedMotion) return;

      const playsOnLoad = element.dataset.split === 'load';

      gsap.from(words, {
        yPercent: 115,
        duration: 0.9,
        ease: 'power4.out',
        stagger: 0.05,
        delay: playsOnLoad ? 0.2 : 0,
        scrollTrigger: playsOnLoad
          ? undefined
          : {
              trigger: element,
              start: 'top 88%',
              once: true,
            },
      });
    });

    /** Hero copy entrance. */
    const heroReveal = gsap.utils.toArray<HTMLElement>('[data-hero-reveal]');
    if (heroReveal.length > 0) {
      if (reducedMotion) {
        gsap.set(heroReveal, { opacity: 1, y: 0 });
      } else {
        gsap.from(heroReveal, {
          y: 30,
          opacity: 0,
          duration: 1,
          ease: 'power3.out',
          stagger: 0.09,
          delay: 0.15,
        });
      }
    }

    /** Section reveals. */
    gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
      if (reducedMotion) return;

      gsap.from(element, {
        y: 44,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: element,
          start: 'top 86%',
          once: true,
        },
      });
    });

    /** Ambient background: glow orbs and grid crossings drift at different speeds. */
    gsap.utils.toArray<HTMLElement>('[data-fx]').forEach((layer) => {
      if (reducedMotion) return;

      layer.querySelectorAll<HTMLElement>('[data-fx-orb]').forEach((orb) => {
        const speed = Number(orb.dataset.fxSpeed ?? 0.2);

        gsap.to(orb, {
          yPercent: speed * 100,
          xPercent: speed * -40,
          ease: 'none',
          scrollTrigger: {
            trigger: layer,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
      });

      layer.querySelectorAll<HTMLElement>('[data-fx-row]').forEach((row, index) => {
        const speed = Number(row.dataset.fxSpeed ?? 0.4);

        gsap.to(row, {
          y: speed * 110,
          ease: 'none',
          scrollTrigger: {
            trigger: layer,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        });

        gsap.fromTo(
          row,
          { opacity: 0.16 },
          {
            opacity: 0.72,
            ease: 'none',
            scrollTrigger: {
              trigger: layer,
              start: `top ${80 - index * 4}%`,
              end: 'center center',
              scrub: true,
            },
          },
        );
      });
    });

    /** Cards: staggered vertical drift between columns plus an entrance fade. */
    document.querySelectorAll<HTMLElement>('[data-parallax-grid]').forEach((grid) => {
      const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-parallax-card]'));
      if (cards.length === 0 || reducedMotion) return;

      const template = window.getComputedStyle(grid).gridTemplateColumns;
      const columns = Math.max(1, template.split(' ').filter(Boolean).length);

      cards.forEach((card, index) => {
        const column = index % columns;
        const depth = column % 2 === 0 ? 26 : -26;

        gsap.fromTo(
          card,
          { y: -depth },
          {
            y: depth,
            ease: 'none',
            scrollTrigger: {
              trigger: grid,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );

        const reveal = card.querySelector<HTMLElement>('[data-card-reveal]');
        if (!reveal) return;

        gsap.from(reveal, {
          y: 28,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          delay: column * 0.07,
          scrollTrigger: {
            trigger: card,
            start: 'top 92%',
            once: true,
          },
        });
      });
    });
  });

  /** One recalculation per resize burst, never one per event. */
  const stopResize = onCoalescedResize(() => ScrollTrigger.refresh());

  /** Layout shifts once the webfonts land, so the measurements must be redone. */
  if ('fonts' in document) {
    document.fonts.ready
      .then(() => {
        if (!disposed) ScrollTrigger.refresh();
      })
      .catch(() => {});
  }

  /** Hero portrait drifts against the pointer to read as depth over the 3D diamond. */
  const heroPortrait = document.querySelector<HTMLElement>('[data-hero-portrait]');
  let removePortraitDrift = (): void => {};

  if (heroPortrait && !reducedMotion && mediaMatches('(pointer: fine)')) {
    const drift = { duration: 0.9, ease: 'power3.out' } as const;
    const xTo = gsap.quickTo(heroPortrait, 'x', drift);
    const yTo = gsap.quickTo(heroPortrait, 'y', drift);

    const onPointerMove = (event: PointerEvent): void => {
      xTo(((event.clientX / window.innerWidth) * 2 - 1) * -16);
      yTo(((event.clientY / window.innerHeight) * 2 - 1) * -12);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    removePortraitDrift = () => {
      window.removeEventListener('pointermove', onPointerMove);
      gsap.killTweensOf(heroPortrait);
    };
  }

  /** Route in-page anchors through Lenis so the easing matches the page. */
  const onAnchorClick = (event: MouseEvent): void => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || link.hasAttribute('data-menu-link')) return;

    const href = link.getAttribute('href');
    if (!href || href === '#') return;

    const anchor = document.querySelector<HTMLElement>(href);
    if (!anchor) return;

    event.preventDefault();
    if (smooth) smooth.scrollTo(anchor, { offset: -72 });
    else anchor.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const onMenuOpen = (): void => smooth?.stop();
  const onMenuClose = (): void => smooth?.start();

  document.addEventListener('click', onAnchorClick);
  window.addEventListener('cc:menu-open', onMenuOpen);
  window.addEventListener('cc:menu-close', onMenuClose);

  ScrollTrigger.refresh();

  return () => {
    disposed = true;

    stopResize();

    document.removeEventListener('click', onAnchorClick);
    window.removeEventListener('cc:menu-open', onMenuOpen);
    window.removeEventListener('cc:menu-close', onMenuClose);

    removePortraitDrift();
    context.revert();

    // The context owns every trigger; this kills any that escaped it.
    ScrollTrigger.getAll().forEach((trigger) => {
      if (!baseline.has(trigger)) trigger.kill();
    });

    if (reducedMotion) releaseSmoothScroll();
    else smooth?.start();
  };
}

/** Live ScrollTrigger total, reported by the animation audit. */
export function scrollTriggerCount(): number {
  return ScrollTrigger.getAll().length;
}
