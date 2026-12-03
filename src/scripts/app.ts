import { applyStoredLanguage } from '../lib/language';
import { applyStoredTheme } from '../lib/theme';
import { initCursor } from './cursor';
import { initLanguage } from './language';
import { initMagnetic } from './magnetic';
import { initMenu } from './menu';
import { initScroll } from './scroll';
import { initTilt } from './tilt';

type Teardown = () => void;

/**
 * Page-scoped initializers, in the order they need the document to be ready.
 *
 * Each one returns its own teardown because the view transition router reuses
 * the same `window` and `document` for every page: without a teardown the
 * previous page's listeners, GSAP tweens and ScrollTriggers would keep running
 * against nodes that no longer exist.
 */
const INITIALIZERS: ReadonlyArray<() => Teardown> = [
  initScroll,
  initMenu,
  initLanguage,
  initCursor,
  initMagnetic,
  initTilt,
];

let teardowns: Teardown[] = [];
let booted = false;

function teardown(): void {
  teardowns.forEach((fn) => fn());
  teardowns = [];
}

function boot(): void {
  teardown();

  teardowns = INITIALIZERS.map((init) => init()).filter(
    (fn): fn is Teardown => typeof fn === 'function',
  );

  booted = true;
}

// Fires for the initial document and for every client-side navigation.
document.addEventListener('astro:page-load', boot);

// Runs while the old page is still mounted, so listeners are removed from the
// nodes they were attached to rather than from a document that already changed.
document.addEventListener('astro:before-swap', teardown);

// Fires after the new markup is in place but before it is painted: the only
// moment where the palette can be restored without a flash.
document.addEventListener('astro:after-swap', () => {
  applyStoredTheme();
  applyStoredLanguage();
});

// Safety net: if the router never announces the first page, the site must still
// behave like a normal document.
window.addEventListener(
  'load',
  () => {
    if (!booted) boot();
  },
  { once: true },
);
