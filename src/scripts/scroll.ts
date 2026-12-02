import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { getHeroScroll } from '../lib/heroScroll';

gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const heroScroll = getHeroScroll();

/** Lenis smooth scrolling, driven by the GSAP ticker and synced to ScrollTrigger. */
function createSmoothScroll(): Lenis | null {
  if (prefersReducedMotion) return null;

  const lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.4,
    wheelMultiplier: 1,
  });

  lenis.on('scroll', () => ScrollTrigger.update());

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  return lenis;
}

const lenis = createSmoothScroll();

/** Route in-page anchors through Lenis so the easing matches the page. */
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]:not([data-menu-link])').forEach((link) => {
  link.addEventListener('click', (event) => {
    const href = link.getAttribute('href');
    if (!href || href === '#') return;

    const target = document.querySelector<HTMLElement>(href);
    if (!target) return;

    event.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: -72 });
    else target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  });
});

/** The hero progress that drives the Three.js scene. */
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

/** Word-by-word reveal for the main headings. */
document.querySelectorAll<HTMLElement>('[data-split]').forEach((element) => {
  const words = splitWords(element);
  if (words.length === 0 || prefersReducedMotion) return;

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
  if (prefersReducedMotion) {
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

/** Hero portrait drifts against the pointer to read as depth over the 3D diamond. */
const heroPortrait = document.querySelector<HTMLElement>('[data-hero-portrait]');
if (heroPortrait && !prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
  const drift = { duration: 0.9, ease: 'power3.out' } as const;
  const xTo = gsap.quickTo(heroPortrait, 'x', drift);
  const yTo = gsap.quickTo(heroPortrait, 'y', drift);

  window.addEventListener(
    'pointermove',
    (event) => {
      xTo(((event.clientX / window.innerWidth) * 2 - 1) * -16);
      yTo(((event.clientY / window.innerHeight) * 2 - 1) * -12);
    },
    { passive: true },
  );
}

/** Section reveals. */
gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
  if (prefersReducedMotion) return;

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
  if (prefersReducedMotion) return;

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
  if (cards.length === 0 || prefersReducedMotion) return;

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

window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

/** The full-screen menu locks page scrolling while it is open. */
window.addEventListener('cc:menu-open', () => {
  lenis?.stop();
});

window.addEventListener('cc:menu-close', () => {
  lenis?.start();
});

/** Menu links close the overlay first, then request the scroll here. */
window.addEventListener('cc:menu-navigate', (event) => {
  const hash = (event as CustomEvent<{ hash?: string }>).detail?.hash;
  lenis?.start();

  if (!hash || hash === '#') return;

  const target = document.querySelector<HTMLElement>(hash);
  if (!target) return;

  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.2 });
  else target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
});
