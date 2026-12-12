// Card back artwork. "Full" backs are whole-card illustrations (see tools/backs.mjs);
// "classic" is the original small mark on a plain back.
import { BACK_SYMBOLS } from './backs.generated.js';

export const FULL_BACKS = ['lotus', 'seal'];
export const isFull = (b) => FULL_BACKS.includes(b);

export function installBacks() {
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg"><defs>${BACK_SYMBOLS}</defs></svg>`, 'image/svg+xml');
  const defs = document.querySelector('svg defs');
  doc.querySelectorAll('symbol').forEach((s) => defs.appendChild(document.importNode(s, true)));
}

// Markup for the face of a back. Classic backs use the old "rosa" mark.
export function backArt(b) {
  if (isFull(b)) return `<svg class="bk-full" viewBox="0 0 200 320" preserveAspectRatio="none" aria-hidden="true"><use href="#b-${b}"/></svg>`;
  return `<svg aria-hidden="true"><use href="#b-rosa"/></svg>`;
}
