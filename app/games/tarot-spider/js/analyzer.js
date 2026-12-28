// Themes: counts across saved readings, each set against the range a fair
// shuffle usually gives. Pure functions, no DOM, so they run in tests too.
//
// A "chance range" is the middle 80% (10th to 90th percentile) of what a fair
// shuffle would give for the same number of cards. Inside it is ordinary; a
// count above or below it is worth a look.

export const MIN_READINGS = 6;
const LOW_Q = 0.1, HIGH_Q = 0.9;
const MAJORS = 22;

// Cards a reading counts: turned up or peeked. Face-down cards don't count.
// Older readings stored plain card numbers.
export function countedCards(r) {
  return positioned(r).filter((c) => c.state !== 'hidden');
}

// The reading's cards in position order (present, unfolding, leads), each
// tagged with its position index. Older readings stored plain card numbers.
export function positioned(r) {
  return (r.cards || [])
    .map((c, pos) => ({ ...(typeof c === 'number' ? { n: c, state: 'revealed' } : c), pos }))
    .filter((c) => c && (c.n !== undefined || c.suit));
}
export const POSITIONS = 3;

// A card's id across readings: majors are "M<n>". Court cards, when they join
// the reading deck, will be "C<suit><rank>" (e.g. "CC13", Guardian of Cups).
export function cardKey(c) {
  if (c.suit && c.rank) return `C${c.suit}${c.rank}`;
  return `M${c.n}`;
}

// How many cards the reading deck held: 22 majors, or more once courts join
// (a reading records its own pool when that happens).
const poolOf = (r) => r.pool || MAJORS;

// The 10th–90th percentile of Binomial(n, p), worked out in log space so it
// holds for any number of readings.
export function chanceRange(n, p) {
  if (n <= 0 || p <= 0) return [0, 0];
  if (p >= 1) return [n, n];
  const lp = Math.log(p), lq = Math.log(1 - p);
  const logs = new Array(n + 1);
  logs[0] = n * lq;
  for (let k = 1; k <= n; k++) logs[k] = logs[k - 1] + Math.log((n - k + 1) / k) + lp - lq;
  const top = Math.max(...logs);
  const w = logs.map((l) => Math.exp(l - top));
  const total = w.reduce((a, b) => a + b, 0);
  let acc = 0, lo = null, hi = null;
  for (let k = 0; k <= n; k++) {
    acc += w[k] / total;
    if (lo === null && acc >= LOW_Q) lo = k;
    if (hi === null && acc >= HIGH_Q - 1e-12) { hi = k; break; }
  }
  return [lo, hi ?? n];
}

function rate(count, lo, hi) {
  return count > hi ? 'above' : count < lo ? 'below' : 'within';
}

// Which groups a card belongs to: one element or one planet, and the sefirot
// it touches (two for a major's path; one for a court).
export function groupsOf(c, corr) {
  if (c.suit && c.rank) {
    const s = corr.courts.ranks[String(c.rank)];
    return { element: corr.courts.suits[c.suit], planet: null, sefirot: s ? [s] : [] };
  }
  const m = corr.majors[c.n];
  if (!m) return { element: null, planet: null, sefirot: [] };
  const element = corr.elements.includes(m.attr) ? m.attr : (corr.signs[m.attr] || null);
  const planet = corr.planets.includes(m.attr) ? m.attr : null;
  return { element, planet, sefirot: m.between };
}

// How many cards in a deck of majors (and, later, courts) belong to a group.
function deckShare(corr, test) {
  let k = 0;
  corr.majors.forEach((m) => { if (test(groupsOf({ n: m.n }, corr))) k++; });
  return k;
}

/**
 * readings: saved readings ({ at, cards:[{n,state}], pool? })
 * corr: content/correspondences.json
 * opts.since: ISO date or Date; readings before it are left out
 */
export function analyze(readings, corr, opts = {}) {
  const since = opts.since ? new Date(opts.since).getTime() : -Infinity;
  const inPeriod = readings.filter((r) => new Date(r.at).getTime() >= since);
  const base = { readings: inPeriod.length, cards: 0, enough: inPeriod.length >= (opts.min ?? MIN_READINGS) };

  // Count cards, and the expected number of each a fair shuffle would give:
  // per reading, (cards counted) × (share of the reading deck).
  const cardCount = new Map();
  const cardAt = new Map(); // key → counts per position
  const perPosition = new Array(POSITIONS).fill(0); // expected per card, per position
  const pairs = new Map();
  let N = 0, expectedPerMajor = 0;
  const shareSum = { el: {}, pl: {}, sef: {} };
  const count = { el: {}, pl: {}, sef: {} };
  corr.elements.forEach((e) => { count.el[e] = 0; shareSum.el[e] = 0; });
  corr.planets.forEach((p) => { count.pl[p] = 0; shareSum.pl[p] = 0; });
  corr.sefirot.forEach((s) => { count.sef[s.n] = 0; shareSum.sef[s.n] = 0; });

  const deck = {
    el: Object.fromEntries(corr.elements.map((e) => [e, deckShare(corr, (g) => g.element === e)])),
    pl: Object.fromEntries(corr.planets.map((p) => [p, deckShare(corr, (g) => g.planet === p)])),
    sef: Object.fromEntries(corr.sefirot.map((s) => [s.n, deckShare(corr, (g) => g.sefirot.includes(s.n))])),
  };

  inPeriod.forEach((r) => {
    const cs = countedCards(r);
    const pool = poolOf(r);
    N += cs.length;
    expectedPerMajor += cs.length / pool;
    Object.keys(deck.el).forEach((e) => { shareSum.el[e] += cs.length * deck.el[e] / pool; });
    Object.keys(deck.pl).forEach((p) => { shareSum.pl[p] += cs.length * deck.pl[p] / pool; });
    Object.keys(deck.sef).forEach((s) => { shareSum.sef[s] += cs.length * deck.sef[s] / pool; });
    const keys = [];
    cs.forEach((c) => {
      const key = cardKey(c);
      keys.push(key);
      cardCount.set(key, (cardCount.get(key) || 0) + 1);
      if (c.pos < POSITIONS) {
        if (!cardAt.has(key)) cardAt.set(key, new Array(POSITIONS).fill(0));
        cardAt.get(key)[c.pos]++;
        perPosition[c.pos] += 1 / pool;
      }
      const g = groupsOf(c, corr);
      if (g.element) count.el[g.element]++;
      if (g.planet) count.pl[g.planet]++;
      g.sefirot.forEach((s) => { count.sef[s]++; });
    });
    const uniq = [...new Set(keys)].sort();
    for (let i = 0; i < uniq.length; i++) for (let j = i + 1; j < uniq.length; j++) {
      const k = `${uniq[i]}|${uniq[j]}`;
      pairs.set(k, (pairs.get(k) || 0) + 1);
    }
  });
  base.cards = N;

  // A count against its range: n trials at the average chance per card.
  const measure = (key, c, expected) => {
    const [lo, hi] = chanceRange(N, N ? expected / N : 0);
    return { key, count: c, expected: Math.round(expected * 10) / 10, lo, hi, state: rate(c, lo, hi) };
  };

  // Where each card lands. A spot lights when the count there is past its chance
  // range (not just a high share: a card seen twice, both in one spot, stays unlit).
  // Each position holds one card per reading, so its trials are that position's cards.
  const posCounts = new Array(POSITIONS).fill(0);
  inPeriod.forEach((r) => countedCards(r).forEach((c) => { if (c.pos < POSITIONS) posCounts[c.pos]++; }));
  const placesOf = (key, total) => {
    const at = cardAt.get(key) || new Array(POSITIONS).fill(0);
    return at.map((count, pos) => {
      const n = posCounts[pos];
      const [lo, hi] = chanceRange(n, n ? perPosition[pos] / n : 0);
      return { pos, count, lo, hi, state: rate(count, lo, hi), share: total ? Math.round((count / total) * 100) : 0 };
    });
  };
  const majors = corr.majors.map((m) => {
    const x = measure(`M${m.n}`, cardCount.get(`M${m.n}`) || 0, expectedPerMajor);
    return { ...x, places: placesOf(x.key, x.count) };
  });
  const elements = corr.elements.map((e) => measure(e, count.el[e], shareSum.el[e]));
  const planets = corr.planets.map((p) => measure(p, count.pl[p], shareSum.pl[p]));
  // A sefira counts every card that touches it, so with paths each card counts twice
  // across the tree; its range uses its own share of the deck.
  const sefirot = corr.sefirot.map((s) => measure(s.n, count.sef[s.n], shareSum.sef[s.n]));

  const byOff = (a, b) => (b.state === 'above') - (a.state === 'above') || b.count - a.count;
  const outside = majors.filter((x) => x.state !== 'within').sort(byOff);

  const pairList = [...pairs.entries()]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, 5)
    .map(([k, c]) => ({ cards: k.split('|'), count: c }));

  // Cards that keep landing in the same spot, past chance.
  const byPosition = Array.from({ length: POSITIONS }, (_, pos) => ({
    pos,
    cards: majors
      .filter((x) => x.places[pos].state === 'above')
      .map((x) => ({ key: x.key, count: x.places[pos].count, total: x.count, share: x.places[pos].share }))
      .sort((a, b) => b.count - a.count || b.share - a.share),
  }));

  return { ...base, majors, elements, planets, sefirot, outside, pairs: pairList, byPosition };
}

// Start of a period, for the 30 Days / 90 Days buttons.
export function periodStart(days, now = new Date()) {
  if (!days) return null;
  return new Date(now.getTime() - days * 86400000).toISOString();
}
