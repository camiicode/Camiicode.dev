import { animationAudit } from '../lib/animationAudit';
import { applyStoredLanguage } from '../lib/language';
import { applyStoredTheme } from '../lib/theme';
import { initCursor } from './cursor';
import { initLanguage } from './language';
import { AnimationLifecycle, type LifecycleInitializer } from './lifecycle';
import { initMagnetic } from './magnetic';
import { initMenu } from './menu';
import { initScroll, scrollTriggerCount } from './scroll';
import { initScrollProgress } from './scrollProgress';
import { initTheme } from './theme';
import { initTilt } from './tilt';
import { initWorkFilter } from './workFilter';
import { initWorkReel } from './workReel';
import { initHome } from './home';
import { initHomepage } from './homepage';
void initHomepage;
import { initCaseStudy } from './caseStudy';

/**
 * Page-scoped initializers, in the order they need the document to be ready.
 *
 * Every one of them binds the current page and returns its own teardown: the
 * view transition router reuses the same `window` and `document` for every
 * page, so anything left bound would keep running against removed nodes.
 */
const INITIALIZERS: readonly LifecycleInitializer[] = [
  { id: 'theme', init: initTheme },
  { id: 'scroll', init: initScroll },
  { id: 'scrollProgress', init: initScrollProgress },
  { id: 'menu', init: initMenu },
  { id: 'language', init: initLanguage },
  { id: 'cursor', init: initCursor },
  { id: 'magnetic', init: initMagnetic },
  { id: 'tilt', init: initTilt },
  { id: 'workFilter', init: initWorkFilter },
  { id: 'workReel', init: initWorkReel },
  { id: 'caseStudy', init: initCaseStudy },
  { id: 'home', init: initHome },
];

const lifecycle = new AnimationLifecycle(INITIALIZERS);

// Fires for the initial document and for every client-side navigation. Mounting
// twice is a no-op, so a duplicated event cannot bind an initializer twice.
document.addEventListener('astro:page-load', () => lifecycle.mount());

// Runs while the old page is still mounted, so listeners are removed from the
// nodes they were attached to rather than from a document that already changed.
document.addEventListener('astro:before-swap', () => lifecycle.unmount());

// Fires after the new markup is in place but before it is painted: the only
// moment where the palette and the language can be restored without a flash.
document.addEventListener('astro:after-swap', () => {
  applyStoredTheme();
  applyStoredLanguage();
});

// Safety net: if the router never announces the first page, the site must still
// behave like a normal document.
window.addEventListener(
  'load',
  () => {
    if (!lifecycle.mounted) lifecycle.mount();
  },
  { once: true },
);

/**
 * Read-only audit surface for the lifecycle E2E suite: instance counts and the
 * live ScrollTrigger total, so a leak shows up as a number rather than a hunch.
 */
window.__ccAnimation = {
  snapshot: () => {
    const page = lifecycle.snapshot();

    return {
      ...animationAudit,
      cursorActive: animationAudit.cursorBinds - animationAudit.cursorUnbinds,
      threeActive: animationAudit.threeCreated - animationAudit.threeDisposed,
      scrollTriggers: scrollTriggerCount(),
      mounted: page.mounted,
      generation: page.generation,
      mounts: page.mounts,
    };
  },
};
