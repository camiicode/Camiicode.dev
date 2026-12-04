import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import {
  CURSOR_NO_PULL_SELECTOR,
  CURSOR_RING_SIZES,
  MAGNET_PULL,
  cursorPullOffset,
  isInsideNoPullRegion,
  resolveCursorTarget,
  shouldMagnetise,
} from '../../src/lib/cursorTarget';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('resolveCursorTarget', () => {
  it('resolves a full-screen menu entry to the precise state', () => {
    document.body.innerHTML = `
      <div data-menu>
        <nav class="site-menu__nav">
          <a class="menu-link" href="/work" data-menu-link data-cursor-no-pull>
            <span class="menu-link__inner">Trabajo</span>
          </a>
        </nav>
      </div>
    `;

    const anchor = document.querySelector<HTMLElement>('.menu-link')!;
    const inner = document.querySelector<HTMLElement>('.menu-link__inner')!;

    expect(resolveCursorTarget(anchor)).toEqual({ state: 'precise', element: anchor });
    // The pointer usually lands on the inner span, not the anchor itself.
    expect(resolveCursorTarget(inner)).toEqual({ state: 'precise', element: anchor });
  });

  it('keeps the magnetic state for a compact control outside the opt-out region', () => {
    document.body.innerHTML = '<a class="btn" href="/contact">Contacto</a>';

    const button = document.querySelector<HTMLElement>('.btn')!;

    expect(resolveCursorTarget(button)).toEqual({ state: 'magnet', element: button });
  });

  it('resolves non-interactive nodes to the default state', () => {
    document.body.innerHTML = '<div class="wrapper"><p>Text</p></div>';

    expect(resolveCursorTarget(document.querySelector('p'))).toEqual({
      state: 'default',
      element: null,
    });
    expect(resolveCursorTarget(null)).toEqual({ state: 'default', element: null });
  });

  it('lets an explicit cursor label win over the opt-out region', () => {
    document.body.innerHTML = `
      <div data-cursor-no-pull>
        <article data-cursor="view"><h2>Case study</h2></article>
      </div>
    `;

    const card = document.querySelector<HTMLElement>('[data-cursor="view"]')!;

    expect(resolveCursorTarget(card)).toEqual({ state: 'view', element: card });
  });

  it('detects the opt-out attribute through an ancestor', () => {
    document.body.innerHTML = `
      <div class="site-menu__footer-inner" data-cursor-no-pull>
        <button class="theme-toggle" type="button">Theme</button>
      </div>
    `;

    const toggle = document.querySelector<HTMLElement>('.theme-toggle')!;

    expect(isInsideNoPullRegion(toggle)).toBe(true);
    expect(resolveCursorTarget(toggle)).toEqual({ state: 'precise', element: toggle });
  });
});

describe('cursorPullOffset', () => {
  const rect = { left: 100, top: 200, width: 400, height: 100 };
  const pointer = { x: 120, y: 250 };

  it('pulls the ring a fixed fraction of the way towards a magnetised centre', () => {
    const offset = cursorPullOffset('magnet', pointer, rect);

    expect(MAGNET_PULL).toBe(0.55);
    // Centre x is 300, so the pull is (300 - 120) * 0.55.
    expect(offset.x).toBeCloseTo(99, 5);
    expect(offset.y).toBeCloseTo(0, 5);
  });

  it('never pulls the ring in the precise state', () => {
    expect(cursorPullOffset('precise', pointer, rect)).toEqual({ x: 0, y: 0 });
    expect(cursorPullOffset('default', pointer, rect)).toEqual({ x: 0, y: 0 });
    expect(cursorPullOffset('magnet', pointer, null)).toEqual({ x: 0, y: 0 });
  });
});

describe('shouldMagnetise', () => {
  it('translates a standalone control but not one inside an opt-out region', () => {
    document.body.innerHTML = `
      <footer><a class="social-link" href="/contact">Contacto</a></footer>
      <div data-cursor-no-pull><button class="theme-toggle" type="button">Theme</button></div>
    `;

    expect(shouldMagnetise(document.querySelector<HTMLElement>('.social-link')!)).toBe(true);
    expect(shouldMagnetise(document.querySelector<HTMLElement>('.theme-toggle')!)).toBe(false);
  });
});

describe('cursor ring sizing', () => {
  it('keeps a deliberate, link-sized ring in the precise state', () => {
    expect(CURSOR_RING_SIZES.precise).toBe(CURSOR_RING_SIZES.magnet);
    expect(CURSOR_RING_SIZES.precise).toBeGreaterThan(CURSOR_RING_SIZES.default);
  });
});

describe('menu opt-out wiring', () => {
  it('marks every full-screen menu entry with the opt-out attribute', () => {
    const menu = read('src/components/astro/Menu.astro');

    expect(CURSOR_NO_PULL_SELECTOR).toBe('[data-cursor-no-pull]');
    expect(menu).toMatch(/class="menu-link"[\s\S]{0,500}?data-cursor-no-pull/);
    expect(menu).toMatch(/site-menu__footer-inner[^>]*data-cursor-no-pull/);
  });

  it('routes the cursor and magnetic scripts through the shared resolution helpers', () => {
    const cursor = read('src/scripts/cursor.ts');
    const magnetic = read('src/scripts/magnetic.ts');

    expect(cursor).toContain("from '../lib/cursorTarget'");
    expect(cursor).not.toContain('* 0.55');
    expect(magnetic).toContain('shouldMagnetise');
  });

  it('styles the precise cursor state so the ring stays visible over menu rows', () => {
    const css = read('src/styles/global.css');

    expect(css).toMatch(/\.cursor\[data-state='precise'\]\s+\.cursor__ring/);
  });
});
