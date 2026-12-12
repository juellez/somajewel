// Game state, actions, undo, saving and stats.
import { buildMinors, shuffle, pickMajors, dealFrom } from './deck.js';
import { isRun, canDrop, destinations, usefulMoves, completedRunAt } from './rules.js';

const KEY = { game: 'ts.game', settings: 'ts.settings', stats: 'ts.stats' };

function load(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? { ...fallback, ...JSON.parse(v) } : { ...fallback }; }
  catch { return { ...fallback }; }
}
function store(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage unavailable */ }
  if (key !== KEY.game) saveHooks.forEach((fn) => fn()); // stats, settings, readings: sync (js/sync.js)
}
const saveHooks = new Set();
/** Called after stats, settings or readings are saved. */
export function onSave(fn) { saveHooks.add(fn); }

/** Takes the server's copy of stats, settings and readings (signed in). */
export function adoptSaved(data) {
  if (data.stats && typeof data.stats === 'object') { Object.assign(stats, data.stats); try { localStorage.setItem(KEY.stats, JSON.stringify(stats)); } catch { /* */ } }
  if (data.settings && typeof data.settings === 'object') { Object.assign(settings, data.settings); try { localStorage.setItem(KEY.settings, JSON.stringify(settings)); } catch { /* */ } }
  if (Array.isArray(data.readings)) { try { localStorage.setItem('ts.readings', JSON.stringify(data.readings)); } catch { /* */ } }
}

export const settings = load(KEY.settings, { suits: 2, theme: 'rosa', back: 'lotus', dealRule: 'gentle', checkin: 20, mantra: 0 });
export const stats = load(KEY.stats, { played: 0, won: 0, lost: 0, restarts: 0, timeMs: 0, tasks: 0, breaths: 0 });
if (!stats.bySuits) stats.bySuits = { 1: { played: 0, won: 0 }, 2: { played: 0, won: 0 }, 4: { played: 0, won: 0 } };
function tally(won) {
  const b = stats.bySuits[G.suits] || (stats.bySuits[G.suits] = { played: 0, won: 0 });
  b.played++; if (won) b.won++;
}
if (!['lotus', 'seal', 'classic'].includes(settings.back)) settings.back = 'lotus';
if (!['classic', 'gentle', 'free'].includes(settings.dealRule)) settings.dealRule = 'gentle';
export function saveSettings() { store(KEY.settings, settings); }
export function saveStats() { store(KEY.stats, stats); }

// Readings: the 3 majors from each finished game, with the player's reflection.
export function loadReadings() {
  try { return JSON.parse(localStorage.getItem('ts.readings') || '[]'); } catch { return []; }
}
export function saveReading(r) {
  const all = loadReadings();
  const i = all.findIndex((x) => x.id === r.id);
  if (i >= 0) all[i] = r; else all.unshift(r);
  store('ts.readings', all);
}

const listeners = new Set();
export function onChange(fn) { listeners.add(fn); }
function emit(evt) { listeners.forEach((fn) => fn(evt)); }

export let G = null;          // current game
let initial = null;           // snapshot right after the deal, for "restart this deal"
let history = [];             // undo stack of snapshots
let seq = 0;                  // bumps on every action
let auto = null;              // double-tap cycling memory

const snap = () => JSON.stringify(G);

export function freshDeck() { return shuffle(buildMinors(settings.suits)); }

export function startGame(deck) {
  G = { ...dealFrom(deck, pickMajors(3)), moves: 0, elapsed: 0, status: 'play', suits: settings.suits, holdOn: settings.suits === 4, hold: null };
  initial = snap();
  history = [];
  auto = null;
  save();
  emit({ type: 'deal' });
}

export function resume() {
  try {
    const raw = localStorage.getItem(KEY.game);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved.G || saved.G.status !== 'play') return false;
    G = saved.G; initial = saved.initial; history = [];
    return true;
  } catch { return false; }
}

function save() { store(KEY.game, { G, initial }); }

function act(fn) {
  history.push(snap());
  if (history.length > 400) history.shift();
  fn();
  seq++;
  settle();
  save();
}

function flipTop(col) {
  const top = col[col.length - 1];
  if (top && !top.up) top.up = true;
}

// Clear any finished runs, then check for a win.
function settle() {
  let cleared = false;
  G.cols.forEach((col) => {
    while (completedRunAt(col)) {
      const run = col.splice(col.length - 14, 14);
      G.found.push(run[0].s);
      flipTop(col);
      cleared = true;
    }
  });
  if (cleared) emit({ type: 'cleared' });
  if (G.found.length === 8 && G.status === 'play') {
    G.status = 'won';
    stats.won++; stats.played++; tally(true); saveStats();
    emit({ type: 'won' });
  }
}

function rawMove(from, i, to) {
  if (from === 'H') { G.cols[to].push(G.hold); G.hold = null; G.moves++; return; }
  const run = G.cols[from].splice(i);
  if (to === 'H') G.hold = run[0]; else G.cols[to].push(...run);
  flipTop(G.cols[from]);
  G.moves++;
}

export function move(from, i, to) {
  if (!G || G.status !== 'play' || from === to) return false;
  if (!isRun(G.cols[from], i) || !canDrop(G.cols, G.cols[from][i], to)) return false;
  auto = null;
  act(() => rawMove(from, i, to));
  emit({ type: 'move' });
  return true;
}

// Double-tap: go to the best spot; double-tap the same card again to try the next spot,
// and after the last spot it goes home.
export function autoMove(from, i) {
  if (!G || G.status !== 'play') return false;
  const card = G.cols[from][i];
  if (auto && auto.id === card.id && auto.seq === seq) {
    undo(true);
    const next = auto.idx + 1;
    if (next < auto.dests.length) {
      const a = auto;
      act(() => rawMove(a.from, a.i, a.dests[next]));
      auto = { ...a, idx: next, seq };
    } else auto = null;
    emit({ type: 'move' });
    return true;
  }
  const dests = destinations(G.cols, from, i);
  if (G.holdOn && !G.hold && i === G.cols[from].length - 1) dests.push('H');
  if (!dests.length) return false;
  // A move that turns up a new card (or completes a suit) changes the board, so it
  // stands: the next double-tap is a fresh move (e.g. onto the card just turned up),
  // not "try the next spot / go back".
  const turnsUp = i > 0 && !G.cols[from][i - 1].up;
  const found = G.found.length;
  act(() => rawMove(from, i, dests[0]));
  auto = turnsUp || G.found.length !== found ? null : { id: card.id, from, i, dests, idx: 0, seq };
  emit({ type: 'move' });
  return true;
}

function reveal(n) {
  const slot = G.altar.find((a) => a.n === n);
  if (slot && !slot.shown) { slot.shown = true; slot.order = G.altar.filter((a) => a.shown).length; }
}

// ---- Hold (4 suits only): one card, never dealt onto; must be empty to deal unless the deal rule is Free.
const fitsOn = (card, col) => !col.length || (col[col.length - 1].up && col[col.length - 1].r === card.r + 1);
function holdTargets() {
  if (!G.hold) return [];
  const h = G.hold, same = [], other = [];
  let empty = -1;
  G.cols.forEach((col, t) => {
    if (!col.length) { if (empty < 0) empty = t; return; }
    if (fitsOn(h, col)) (col[col.length - 1].s === h.s ? same : other).push(t);
  });
  return empty >= 0 ? [...same, ...other, empty] : [...same, ...other];
}
export function toHold(from) {
  if (!G || G.status !== 'play' || !G.holdOn || G.hold) return false;
  const col = G.cols[from];
  if (!col.length || !col[col.length - 1].up) return false;
  auto = null;
  act(() => rawMove(from, col.length - 1, 'H'));
  emit({ type: 'move' });
  return true;
}
export function fromHold(to) {
  if (!G || G.status !== 'play' || !G.hold || !fitsOn(G.hold, G.cols[to])) return false;
  auto = null;
  act(() => rawMove('H', 0, to));
  emit({ type: 'move' });
  return true;
}
export function autoFromHold() {
  const t = holdTargets()[0];
  return t === undefined ? false : fromHold(t);
}
function holdHint() {
  if (!G.holdOn) return null;
  if (G.hold) { const t = holdTargets()[0]; return t === undefined ? null : { fromHold: true, to: t }; }
  const f = G.cols.findIndex((c) => c.length > 1 && !c[c.length - 2].up && c[c.length - 1].up);
  return f >= 0 ? { toHold: true, from: f } : null;
}

export function canDeal() {
  if (!G || G.status !== 'play' || !G.stock.some((c) => !c.major)) return 'empty';
  if (G.cols.some((c) => c.length === 0) && !gapsAllowed()) return 'gaps';
  if (G.holdOn && G.hold && (settings.dealRule || 'gentle') !== 'free') return 'hold';
  return 'ok';
}

// Empty columns when dealing:
//  classic: never deal with an empty column.
//  gentle:  allow it on the last deal, when every column is already one clean suit run with
//           nothing face-down (filling a gap would only split a run), or when there aren't
//           enough spare cards to fill the gaps.
//  free:    always allow it.
function gapsAllowed() {
  const rule = settings.dealRule || 'gentle';
  if (rule === 'free') return true;
  if (rule === 'classic') return false;
  if (stockDealsLeft() <= 1) return true;
  const filled = G.cols.filter((c) => c.length);
  const empty = G.cols.length - filled.length;
  if (filled.every((c) => c.every((x) => x.up) && isRun(c, 0))) return true;
  const spare = filled.reduce((n, c) => n + c.length - 1, 0);
  return spare < empty;
}

export function deal() {
  if (canDeal() !== 'ok') return false;
  const arrived = [];
  auto = null;
  act(() => {
    for (let c = 0; c < 10; c++) {
      let x = G.stock.pop();
      while (x && x.major) {
        reveal(x.n);
        arrived.push(x.n);
        x = G.stock.pop();
      }
      if (!x) break;
      x.up = true;
      G.cols[c].push(x);
    }
    // a major sitting on top of an empty stock still arrives
    while (G.stock.length && G.stock[G.stock.length - 1].major) {
      const x = G.stock.pop();
      reveal(x.n);
      arrived.push(x.n);
    }
    G.moves++;
  });
  emit({ type: 'deal-row', arrived });
  return true;
}

export function undo(silent = false) {
  if (!history.length || !G || G.status !== 'play') return false;
  G = JSON.parse(history.pop());
  if (!silent) { auto = null; seq++; save(); emit({ type: 'undo' }); }
  return true;
}

export function hint() {
  if (!G) return null;
  const m = usefulMoves(G.cols)[0];
  if (m) return m;
  if (G.hold) { const h = holdHint(); if (h) return h; }
  if (canDeal() === 'ok') return { deal: true };
  return holdHint();
}

export function isStuck() {
  if (!G || G.status !== 'play') return false;
  const dealState = canDeal();
  return (dealState === 'empty' || dealState === 'hold') && usefulMoves(G.cols).length === 0 && !holdHint();
}

export function stockDealsLeft() {
  return G ? Math.ceil(G.stock.filter((c) => !c.major).length / 10) : 0;
}

export function restartDeal() {
  if (!initial) return;
  G = JSON.parse(initial);
  history = []; auto = null;
  stats.restarts++; saveStats();
  save();
  emit({ type: 'deal' });
}

// Ending a game that isn't won (gave up, stuck, or started a new one).
export function endGame() {
  if (!G || G.status !== 'play') return;
  G.status = 'lost';
  stats.lost++; stats.played++; tally(false); saveStats();
  save();
  emit({ type: 'lost' });
}

export function tick(ms) {
  if (!G || G.status !== 'play') return;
  G.elapsed += ms;
  stats.timeMs += ms;
  if ((G.elapsed / 1000) % 10 === 0) { save(); saveStats(); }
}
