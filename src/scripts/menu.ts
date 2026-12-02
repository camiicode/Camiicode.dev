import gsap from 'gsap';

const MENU_OPEN_EVENT = 'cc:menu-open';
const MENU_CLOSE_EVENT = 'cc:menu-close';
const MENU_NAVIGATE_EVENT = 'cc:menu-navigate';

interface MenuNavigateDetail {
  hash: string;
}

const menu = document.querySelector<HTMLElement>('[data-menu]');
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const header = document.querySelector<HTMLElement>('[data-site-header]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Header chrome: solid backdrop once the hero starts scrolling away. */
if (header) {
  const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();
}

if (menu && toggle) {
  const lines = Array.from(toggle.querySelectorAll<HTMLElement>('[data-menu-line]'));
  const links = Array.from(menu.querySelectorAll<HTMLElement>('[data-menu-link]'));
  const linkInners = Array.from(menu.querySelectorAll<HTMLElement>('[data-menu-link-inner]'));
  const footer = menu.querySelector<HTMLElement>('[data-menu-footer]');
  const backgroundNodes = Array.from(document.querySelectorAll<HTMLElement>('main, .site-footer'));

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

  const setBackgroundInert = (inert: boolean): void => {
    backgroundNodes.forEach((node) => {
      node.inert = inert;
    });
  };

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

    menu.inert = true;
    menu.style.pointerEvents = 'none';
    menu.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
    document.documentElement.classList.remove('menu-open');
    setBackgroundInert(false);

    timeline.timeScale(1.2).reverse();
    window.dispatchEvent(new Event(MENU_CLOSE_EVENT));
  };

  toggle.addEventListener('click', () => {
    if (isOpen) closeMenu();
    else openMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) closeMenu();
  });

  links.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();

      const hash = link.getAttribute('href') ?? '';
      links.forEach((item) => item.classList.toggle('is-active', item === link));

      closeMenu(false);
      window.dispatchEvent(
        new CustomEvent<MenuNavigateDetail>(MENU_NAVIGATE_EVENT, { detail: { hash } }),
      );
    });
  });
}

/* Language selector -------------------------------------------------- */
const langButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lang-option]'));

if (langButtons.length > 0) {
  const applyLanguage = (lang: 'es' | 'en'): void => {
    document.documentElement.lang = lang;

    langButtons.forEach((button) => {
      const isActive = button.dataset.langOption === lang;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    try {
      localStorage.setItem('cc-lang', lang);
    } catch {
      /* Storage may be unavailable in private mode. */
    }
  };

  let storedLanguage: string | null = null;
  try {
    storedLanguage = localStorage.getItem('cc-lang');
  } catch {
    storedLanguage = null;
  }

  applyLanguage(storedLanguage === 'en' ? 'en' : 'es');

  langButtons.forEach((button) => {
    button.addEventListener('click', () => {
      applyLanguage(button.dataset.langOption === 'en' ? 'en' : 'es');
    });
  });
}
