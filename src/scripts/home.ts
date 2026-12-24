import { initHomepage } from './homepage';

export function initHome(): () => void {
  return initHomepage();
}
