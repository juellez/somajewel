// Deck building and shuffling for Tarot Spider.
// Minor arcana: 4 suits x 14 ranks (Ace=1 ... 10, Child=11, Explorer=12, Guardian=13, Elder=14).
// Spider uses 112 minors (8 suit-runs) plus 3 majors that travel in the stock.

export const RED_SUITS = ['C', 'P'];
export const SUIT_NAMES = { C: 'Cups', W: 'Wands', S: 'Swords', P: 'Pentacles' };
export const FACE_NAMES = { 11: 'Child', 12: 'Explorer', 13: 'Guardian', 14: 'Elder' };
export const FACE_LETTERS = { 11: 'C', 12: 'X', 13: 'G', 14: 'E' };

export function suitsFor(count) {
  if (count === 1) return Array(8).fill('S');
  if (count === 2) return [...Array(4).fill('S'), ...Array(4).fill('C')];
  if (count === 3) return ['S', 'C', 'W', 'S', 'C', 'W', 'S', 'C'];
  return ['C', 'W', 'S', 'P', 'C', 'W', 'S', 'P'];
}

export function buildMinors(suitCount) {
  const out = [];
  let id = 0;
  for (const s of suitsFor(suitCount)) {
    for (let r = 1; r <= 14; r++) out.push({ id: id++, s, r, up: false });
  }
  return out;
}

// Cryptographic randomness so the shuffle is honest.
export function rand(n) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % n;
}

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Extra mixing while the player is "shuffling": random swaps, as many as their timing allows.
export function stir(arr, swaps) {
  for (let t = 0; t < swaps; t++) {
    const i = rand(arr.length), j = rand(arr.length);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

export function pickMajors(k = 3) {
  return shuffle([...Array(22).keys()]).slice(0, k);
}

// Lay out a fresh game from a shuffled minor deck.
// 52 cards to the board (columns 1-2 get 6, the rest 5), 60 to the stock (6 deals of 10),
// and the 3 majors tucked into the stock at random spots.
export function dealFrom(deck, majors) {
  const cols = Array.from({ length: 10 }, () => []);
  for (let i = 0; i < 52; i++) cols[i % 10].push({ ...deck[i], up: false });
  cols.forEach((c) => { c[c.length - 1].up = true; });
  const stock = deck.slice(52).map((c) => ({ ...c, up: false }));
  for (const n of majors) stock.splice(rand(stock.length + 1), 0, { major: true, n, id: 'M' + n });
  return { cols, stock, altar: majors.map((n) => ({ n, shown: false })), found: [] };
}
