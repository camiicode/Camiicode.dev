import gsap from 'gsap';

import { mediaMatches } from '../lib/media';

const MENU_OPEN_EVENT = 'cc:menu-open';
const MENU_CLOSE_EVENT = 'cc:menu-close';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const LANGUAGE_STORAGE_KEY = 'cc-lang';

type Language = 'es' | 'en';

function applyLanguage(language: Language): void {
  document.documentElement.lang = language;

  document.querySelectorAll<HTMLButtonElement>('[data-lang-option]').forEach((button) => {
    const isActive = button.dataset.langOption === language;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });

  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    /* Storage may be unavailable in private mode. */
  }
}

function readStoredLanguage(): Language {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

/** Re-applies the stored language to the buttons of the swapped document. */
function initLanguage(): void {
  if (document.querySelectorAll('[data-lang-option]').length === 0) return;

  applyLanguage(readStoredLanguage());
}

/**
 * Binds the overlay to the current document and returns its teardown.
 *
 * The overlay markup is replaced on every client-side navigation, so the
 * teardown must leave the shared `<html>` element in a clean state: no
 * `menu-open` class, no `inert` background, no GSAP timeline left running.
 */
export function initMenu(): () => void {
  const reducedMotion = mediaMatches(REDUCED_MOTION);

  initLanguage();

  const cleanups: Array<() => void> = [];
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const header = document.querySelector<HTMLElement>('[data-site-header]');

  if (header) {
    const syncHeader = (): void => {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    };

    window.addEventListener('scroll', syncHeader, { passive: true });
    cleanups.push(() => window.removeEventListener('scroll', syncHeader));
    syncHeader();
  }

  const setBackgroundInert = (inert: boolean): void => {
    document.querySelectorAll<HTMLElement>('main, .site-footer').forEach((node) => {
      node.inert = inert;
    });
  };

  const resetOverlay = (): void => {
    document.documentElement.classList.remove('menu-open');
    setBackgroundInert(false);

    if (!menu || !toggle) return;

    menu.inert = true;
    menu.style.pointerEvents = 'none';
    menu.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
  };

  if (!menu || !toggle) {
    return () => cleanups.forEach((fn) => fn());
  }

  const lines = Array.from(toggle.querySelectorAll<HTMLElement>('[data-menu-line]'));
  const links = Array.from(menu.querySelectorAll<HTMLElement>('[data-menu-link]'));
  const linkInners = Array.from(menu.querySelectorAll<HTMLElement>('[data-menu-link-inner]'));
  const footer = menu.querySelector<HTMLElement>('[data-menu-footer]');

  gsap.set(menu, { autoAlpha: 0 });
  gsap.set(linkInners, { yPercent: 115 });

  const timeline = gsap.timeline({
    paused: true,
    defaults: { ease: 'power4.out' },
    onReverseComplete: () => {
      gsap.set(menu, { autoAlpha: 0, pointerEvents: 'none' });
    },
  });

  timeline
    .to(menu, { autoAlpha: 1, duration: reducedMotion ? 0.01 : 0.45, ease: 'power2.out' }, 0)
    .to(lines[0], { rotate: 45, y: 5, duration: reducedMotion ? 0.01 : 0.4, ease: 'power3.inOut' }, 0)
    .to(lines[1], { rotate: -45, y: -5, duration: reducedMotion ? 0.01 : 0.4, ease: 'power3.inOut' }, 0)
    .to(
      linkInners,
      { yPercent: 0, duration: reducedMotion ? 0.01 : 0.9, stagger: reducedMotion ? 0 : 0.075 },
      0.12,
    )
    .fromTo(
      footer,
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: reducedMotion ? 0.01 : 0.55 },
      0.32,
    );

  let isOpen = false;

  const openMenu = (): void => {
    if (isOpen) return;
    isOpen = true;

    menu.inert = false;
    menu.style.pointerEvents = 'auto';
    menu.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Cerrar menú');
    document.documentElement.classList.add('menu-open');
    setBackgroundInert(true);

    timeline.timeScale(1).play();
    window.dispatchEvent(new Event(MENU_OPEN_EVENT));

    if (!reducedMotion) {
      window.setTimeout(() => links[0]?.focus({ preventScroll: true }), 420);
    }
  };

  const closeMenu = (restoreFocus = true): void => {
    if (!isOpen) return;
    isOpen = false;

    // Move focus out of the overlay before hiding it from assistive tech.
    if (restoreFocus || menu.contains(document.activeElement)) {
      toggle.focus({ preventScroll: true });
    }

    resetOverlay();

    timeline.timeScale(1.2).reverse();
    window.dispatchEvent(new Event(MENU_CLOSE_EVENT));
  };

  const onToggle = (): void => {
    if (isOpen) closeMenu();
    else openMenu();
  };

  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && isOpen) closeMenu();
  };

  toggle.addEventListener('click', onToggle);
  cleanups.push(() => toggle.removeEventListener('click', onToggle));

  document.addEventListener('keydown', onKeydown);
  cleanups.push(() => document.removeEventListener('keydown', onKeydown));

  /**
   * Menu entries are real routes, so the browser follows them. The overlay only
   * closes first; navigation is never intercepted.
   */
  links.forEach((link) => {
    const onClick = (): void => closeMenu(false);

    link.addEventListener('click', onClick);
    cleanups.push(() => link.removeEventListener('click', onClick));
  });

  return () => {
    cleanups.forEach((fn) => fn());

    timeline.kill();
    gsap.killTweensOf(
      [menu, footer, ...lines, ...linkInners].filter((node): node is HTMLElement => Boolean(node)),
    );
    resetOverlay();
  };
}
