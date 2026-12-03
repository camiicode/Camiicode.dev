/**
 * Matches a media query without assuming the environment provides one.
 *
 * Client scripts run in the browser, but they are also imported by the unit
 * tests, where `matchMedia` does not exist. A missing implementation simply
 * means "not matched", which is the conservative answer for every capability
 * check in this project.
 */
export function mediaMatches(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;

  return window.matchMedia(query).matches;
}
