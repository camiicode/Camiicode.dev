import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  CUSTOM_CURSOR_CLASS,
  INTERACTIVE_SELECTOR,
  TEXT_ENTRY_SELECTOR,
  resolveCursorTarget,
} from '../../src/lib/cursorTarget';
import { initCursor } from '../../src/scripts/cursor';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');
const css = (): string => read('src/styles/global.css');

const RESET_ANCHOR = '/* Custom cursor reset';
const FALLBACK_ANCHOR = '/* Native pointer fallback';

interface ContractBlock {
  selectors: string[];
  declarations: string;
}

/** Reads one contract rule from the stylesheet by its leading comment. */
function contractBlock(anchor: string): ContractBlock {
  const source = css();
  const start = source.indexOf(anchor);

  expect(start, `the stylesheet must keep the "${anchor}" block`).toBeGreaterThan(-1);

  const rule = source.slice(start).split('}')[0];
  const [selectorList, declarationList] = rule.split('{');

  const selectors = selectorList
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(',')
    .map((selector) => selector.trim())
    .filter(Boolean);

  return { selectors, declarations: declarationList ?? '' };
}

/** Strips the custom-cursor guard so both contract lists compare equal. */
function interactiveSelectors(selectors: string[]): string[] {
  return selectors
    .map((selector) =>
      selector
        .replace(/^html\.has-custom-cursor\s*/, '')
        .replace(/^html:not\(\.has-custom-cursor\)\s*/, ''),
    )
    .filter(Boolean);
}

const ORIGINAL_MATCH_MEDIA = window.matchMedia;

function stubMedia(matches: (query: string) => boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: matches(query),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

beforeEach(() => {
  document.body.innerHTML = '';
  document.documentElement.className = '';
});

afterEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: ORIGINAL_MATCH_MEDIA,
  });
  document.body.innerHTML = '';
  document.documentElement.className = '';
});

describe('interactive selector contract', () => {
  it('covers every kind of interactive surface the site ships', () => {
    [
      'a[href]',
      'button',
      'summary',
      "[role='button']",
      'label[for]',
      "[data-magnetic]",
      '[data-cursor]',
      '[data-tilt]',
      '[data-cursor-interactive]',
    ].forEach((selector) => {
      expect(INTERACTIVE_SELECTOR, `${selector} must resolve to a custom cursor`).toContain(
        selector,
      );
    });
  });

  it('covers button-like and toggle inputs without swallowing text fields', () => {
    ["input[type='submit']", "input[type='checkbox']", "input[type='range']"].forEach(
      (selector) => {
        expect(INTERACTIVE_SELECTOR).toContain(selector);
      },
    );

    expect(TEXT_ENTRY_SELECTOR).toContain('textarea');
    expect(TEXT_ENTRY_SELECTOR).toContain('select');
    expect(TEXT_ENTRY_SELECTOR).toContain("[contenteditable='true']");
    expect(TEXT_ENTRY_SELECTOR).toContain('input:not(');
  });

  it('mirrors the runtime list in the stylesheet reset, with nothing left over', () => {
    const reset = contractBlock(RESET_ANCHOR);

    expect(reset.declarations).toContain('cursor: none');
    expect(interactiveSelectors(reset.selectors)).toEqual(
      INTERACTIVE_SELECTOR.split(',').map((selector) => selector.trim()),
    );
  });

  it('gives every one of those selectors a native pointer in the fallback path', () => {
    const fallback = contractBlock(FALLBACK_ANCHOR);

    expect(fallback.declarations).toContain('cursor: pointer');
    expect(interactiveSelectors(fallback.selectors)).toEqual(
      INTERACTIVE_SELECTOR.split(',').map((selector) => selector.trim()),
    );
  });

  it('leaves exactly one pointer declaration, inside the fallback contract', () => {
    const declarations = (css().match(/cursor:\s*pointer/g) ?? []).length;
    const fallback = contractBlock(FALLBACK_ANCHOR);

    expect(declarations).toBe(1);
    expect(fallback.declarations).toContain('cursor: pointer');
  });

  it('keeps the native caret on text entry while the ring is active', () => {
    const source = css();
    const caretRule = source.slice(source.indexOf('/* Text entry'));

    expect(caretRule).toContain('cursor: text');
    expect(caretRule).toContain("[contenteditable='true']");
    expect(caretRule).toContain('select');
  });

  it('uses one root class for the active cursor in both the script and the stylesheet', () => {
    expect(CUSTOM_CURSOR_CLASS).toBe('has-custom-cursor');
    expect(read('src/scripts/cursor.ts')).toContain('CUSTOM_CURSOR_CLASS');
    expect(css()).toContain('html.has-custom-cursor');
  });
});

describe('resolveCursorTarget across interactive kinds', () => {
  it.each([
    ['a role="button"', '<div role="button" tabindex="0">Play</div>', 'div'],
    ['a summary', '<details><summary>More</summary><p>Body</p></details>', 'summary'],
    [
      'an opted-in surface',
      '<div data-cursor-interactive tabindex="0"><span>Card</span></div>',
      'span',
    ],
    ['a labelled control', '<label for="mail">Email</label>', 'label'],
    ['a tilted card', '<div data-tilt><h2>Project</h2></div>', 'h2'],
    ['a checkbox', '<input type="checkbox" aria-label="Notify" />', 'input'],
    ['a submit button', '<input type="submit" value="Send" />', 'input'],
  ])('resolves %s to the magnetic state', (_label, markup, target) => {
    document.body.innerHTML = markup;

    const element = document.querySelector<HTMLElement>(target)!;
    const resolved = resolveCursorTarget(element);

    expect(resolved.state).toBe('magnet');
    expect(resolved.element).not.toBeNull();
  });

  it.each([
    ['a text input', '<input type="text" aria-label="Name" />'],
    ['an untyped input', '<input aria-label="Name" />'],
    ['a textarea', '<textarea aria-label="Message"></textarea>'],
    ['a select', '<select aria-label="Language"><option>EN</option></select>'],
    ['an editable region', '<div contenteditable="true">Draft</div>'],
  ])('leaves %s to the native caret', (_label, markup) => {
    document.body.innerHTML = markup;

    const element = document.querySelector<HTMLElement>('input, textarea, select, div')!;

    expect(resolveCursorTarget(element)).toEqual({ state: 'default', element: null });
  });

  it('does not let an ancestor cursor label take the caret away from a text field', () => {
    document.body.innerHTML =
      '<article data-cursor="view"><input type="email" aria-label="Email" /></article>';

    expect(resolveCursorTarget(document.querySelector('input'))).toEqual({
      state: 'default',
      element: null,
    });
  });
});

describe('custom cursor fallback', () => {
  const mountainMarkup = `
    <div data-cursor-root data-state="default" data-visible="false">
      <div data-cursor-ring></div>
      <div data-cursor-dot></div>
    </div>
  `;

  it('stays off on a coarse pointer and leaves the native cursor enabled', () => {
    document.body.innerHTML = mountainMarkup;
    document.documentElement.classList.add(CUSTOM_CURSOR_CLASS);

    expect(document.querySelector('[data-cursor-root]')).not.toBeNull();

    stubMedia((query) => !query.includes('pointer: fine') && !query.includes('reduced-motion'));

    initCursor();

    expect(document.documentElement.classList.contains(CUSTOM_CURSOR_CLASS)).toBe(false);
  });

  it('stays off when the visitor asks for reduced motion', () => {
    document.body.innerHTML = mountainMarkup;
    document.documentElement.classList.add(CUSTOM_CURSOR_CLASS);

    expect(document.querySelector('[data-cursor-ring]')).not.toBeNull();

    stubMedia((query) => query.includes('pointer: fine') || query.includes('reduced-motion'));

    initCursor();

    expect(document.documentElement.classList.contains(CUSTOM_CURSOR_CLASS)).toBe(false);
  });
});
