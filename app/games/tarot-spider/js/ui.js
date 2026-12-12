// Board rendering and touch input.
import * as game from './game.js';
import { RED_SUITS, FACE_LETTERS, FACE_NAMES, suitsFor } from './deck.js';
import { isRun, canDrop } from './rules.js';
import { backArt, isFull } from './art.js';

const table = document.getElementById('table');
const layer = document.getElementById('layer');
let geo = null;
let majors = [];
let hooks = { openAltar() {}, toast() {}, callIt() {} };

export function init(majorList, h) {
  majors = majorList;
  hooks = { ...hooks, ...h };
  layer.addEventListener('pointerdown', onDown);
  // Stop the page/viewer from treating board touches as scroll, zoom or swipe gestures.
  table.addEventListener('touchstart', (e) => { if (e.target.closest('[data-altar], .card, .slot, .hold-slot')) e.preventDefault(); }, { passive: false });
  table.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  stockBtn.addEventListener('click', tapStock);
  window.addEventListener('resize', () => render());
}

function layout() {
  const W = table.clientWidth, H = table.clientHeight;
  const land = W > H * 1.15;
  const g = land ? 7 : 3, pad = land ? 12 : 8;
  let cw, ch, x0, top, boardY, availH;
  const gap = 5, clothPad = 6;
  if (!land) {
    cw = Math.min(78, Math.floor((W - 2 * pad - 9 * g) / 10));
    ch = Math.round(cw * 1.6);
    x0 = Math.round((W - (10 * cw + 9 * g)) / 2);
    // top row: altar cloth (3 spots) on the left, done piles (1/2/4) on the right
    const G0 = game.G || {};
    const nPiles = new Set(suitsFor(G0.suits || 4)).size, hasHold = !!G0.holdOn;
    const slots = 3 + nPiles + (hasHold ? 1 : 0);
    const tw = Math.min(58, Math.floor((W - 2 * pad - 2 * clothPad - (slots - 1) * gap - 16 - (hasHold ? 8 : 0)) / slots));
    const th = Math.round(tw * 1.6);
    const ty = 10;
    top = { tw, th, cloth: [pad, ty - clothPad, 3 * tw + 2 * gap + 2 * clothPad, th + 2 * clothPad], altarX: pad + clothPad, altarY: ty, pilesRight: W - pad, pilesY: ty, pilesRow: true };
    if (hasHold) top.hold = [W - pad - nPiles * tw - (nPiles - 1) * gap - 12 - tw, ty, tw, th];
    boardY = ty + th + clothPad + 14;
    availH = H - boardY - 8;
  } else {
    const byW = Math.floor((W - 2 * pad - 9 * g - 24 - g) / 12);
    const byH = Math.floor((H - 24) / 1.6 / 2.6);
    cw = Math.min(96, byW, byH);
    ch = Math.round(cw * 1.6);
    x0 = pad;
    const px = x0 + 10 * cw + 9 * g + 24;
    const panelW = W - px - pad;
    const tw = Math.min(60, Math.floor((panelW - 2 * clothPad - 2 * gap) / 3));
    const th = Math.round(tw * 1.6);
    top = { tw, th, cloth: [px, 12, 3 * tw + 2 * gap + 2 * clothPad, th + 2 * clothPad], altarX: px + clothPad, altarY: 12 + clothPad, pilesRight: px + 3 * tw + 2 * gap + 2 * clothPad, pilesY: 12 + th + 2 * clothPad + 14, pilesRow: true };
    if (game.G && game.G.holdOn) top.hold = [top.pilesRight - tw, top.pilesY + th + 12, tw, th];
    boardY = 12;
    availH = H - 24;
  }
  const colX = Array.from({ length: 10 }, (_, k) => x0 + k * (cw + g));
  return { W, H, land, g, gap, cw, ch, colX, boardY, availH, top, down: Math.max(3, Math.round(cw * 0.15)), up: Math.round(cw * 0.64) };
}

// Card offsets for one column. When it would run past the bottom, the middle of the face-up
// run is scrunched first (keeping the first face-up card and the last two readable),
// then face-down cards, then everything evenly, so the bottom card is always in view.
function offsets(col) {
  const { ch, cw, availH } = geo;
  const offs = col.map((c) => (c.up ? geo.up : geo.down));
  offs[offs.length - 1] = 0;
  const total = () => offs.reduce((a, b) => a + b, 0) + ch;
  if (total() <= availH) return offs;
  const firstUp = col.findIndex((c) => c.up);
  const minUp = Math.max(5, Math.round(cw * 0.16));
  const middle = [];
  for (let i = firstUp + 1; i < col.length - 3; i++) middle.push(i);
  let excess = total() - availH;
  if (middle.length) {
    const room = middle.length * (geo.up - minUp);
    const cut = Math.min(excess, room) / middle.length;
    middle.forEach((i) => { offs[i] = geo.up - cut; });
    excess = total() - availH;
  }
  if (excess > 0) {
    for (let i = 0; i < col.length - 1 && excess > 0; i++) {
      if (!col[i].up) { const c = Math.min(excess, offs[i] - 2); offs[i] -= c; excess -= c; }
    }
  }
  if (excess > 0) {
    const sum = offs.reduce((a, b) => a + b, 0);
    const k = Math.max(0, (availH - ch) / sum);
    for (let i = 0; i < offs.length; i++) offs[i] *= k;
  }
  return offs;
}

function face(c) {
  const lab = c.r === 1 ? 'A' : c.r;
  const sub = c.r > 10 ? `<i>${FACE_LETTERS[c.r]}</i>` : '';
  const nm = c.r > 10 && geo.cw >= 46 ? `<div class="fname">${FACE_NAMES[c.r].toUpperCase()}</div>` : '';
  return `<div class="ix"><span><b>${lab}</b><svg><use href="#s-${c.s}"/></svg></span>${sub}</div><svg class="mid"><use href="#s-${c.s}"/></svg>${nm}`;
}

function back() {
  return backArt(game.settings.back);
}

const stockBtn = document.getElementById('btn-stock');
function renderStock() {
  const left = game.stockDealsLeft();
  stockBtn.classList.toggle('empty', left === 0);
  stockBtn.setAttribute('aria-label', left ? `Deal a new row, ${left} left` : 'Stock is empty');
  stockBtn.innerHTML = left
    ? `<span class="stk"></span><span class="stk"></span><span class="stk top ${isFull(game.settings.back) ? 'full' : ''}">${backArt(game.settings.back)}<em>${left}</em></span>`
    : '';
}

export function render() {
  const G = game.G;
  if (!G) { layer.innerHTML = ''; return; }
  geo = layout();
  table.style.setProperty('--cw', geo.cw + 'px');
  const { cw, ch } = geo;
  let html = '';

  // altar cloth with three spots
  const T = geo.top;
  const [cx, cy, cwid, chei] = T.cloth;
  html += `<div class="cloth" data-altar="1" role="button" aria-label="Open altar" style="left:${cx}px;top:${cy}px;width:${cwid}px;height:${chei}px"></div>`;
  const order = [...G.altar].sort((a, b) => (a.shown === b.shown ? (a.order || 0) - (b.order || 0) : a.shown ? -1 : 1));
  const newest = Math.max(0, ...G.altar.map((a) => a.order || 0));
  order.forEach((a, k) => {
    const x = T.altarX + k * (T.tw + geo.gap);
    const st = `left:${x}px;top:${T.altarY}px;width:${T.tw}px;height:${T.th}px;--tw:${T.tw}px`;
    if (!a.shown) { html += `<div class="altar-spot empty" data-altar="1" style="${st}"></div>`; return; }
    const m = majors[a.n] || { numeral: '', short: '' };
    const glow = G.altarNew && a.order === newest ? 'glow' : '';
    const art = m.image ? `<img src="${String(m.image).replace(/"/g, '&quot;')}" alt="">` : '';
    html += `<div class="altar-spot ${glow} ${art ? 'art' : ''}" data-altar="1" style="${st}">${art}<b>${m.numeral}</b><small>${m.short}</small></div>`;
  });

  // hold (4 suits): one card, never dealt onto
  if (T.hold) {
    const [hx, hy, hw, hh] = T.hold;
    const st = `left:${hx}px;top:${hy}px;width:${hw}px;height:${hh}px`;
    if (G.hold) {
      const c = G.hold;
      html += `<div class="card up hold-card ${RED_SUITS.includes(c.s) ? 'red' : 'blk'}" data-hold="1" style="${st};--cw:${hw}px;z-index:2">${face(c)}</div>`;
    }
    html += `<div class="hold-slot" data-hold="1" aria-label="Hold" style="${st}"></div>`;
  }

  // done piles, one per suit in play, count shown on the pile itself
  const suits = [...new Set(suitsFor(G.suits || 4))].sort((a, b) => 'CWSP'.indexOf(a) - 'CWSP'.indexOf(b));
  suits.forEach((s, k) => {
    const n = G.found.filter((f) => f === s).length;
    const x = T.pilesRight - (suits.length - k) * T.tw - (suits.length - k - 1) * geo.gap;
    const st = `left:${x}px;top:${T.pilesY}px;width:${T.tw}px;height:${T.th}px;--tw:${T.tw}px`;
    const cls = RED_SUITS.includes(s) ? 'red' : 'blk';
    html += n
      ? `<div class="pile done ${cls}" style="${st}" aria-label="${n} completed"><svg><use href="#s-${s}"/></svg><b>${n}</b></div>`
      : `<div class="pile" style="${st}" aria-label="none completed"><svg><use href="#s-${s}"/></svg></div>`;
  });

  // columns
  G.cols.forEach((col, ci) => {
    const x = geo.colX[ci];
    if (!col.length) {
      html += `<div class="slot" data-col="${ci}" style="left:${x}px;top:${geo.boardY}px;width:${cw}px;height:${ch}px"></div>`;
      return;
    }
    const offs = offsets(col);
    let y = geo.boardY;
    col.forEach((c, i) => {
      const cls = c.up ? `up ${RED_SUITS.includes(c.s) ? 'red' : 'blk'}` : `down ${isFull(game.settings.back) ? 'full' : ''}`;
      html += `<div class="card ${cls}" data-col="${ci}" data-i="${i}" style="left:${x}px;top:${Math.round(y)}px;width:${cw}px;height:${ch}px;z-index:${i + 1}">${c.up ? face(c) : (i === col.length - 1 ? back() : '')}</div>`;
      y += offs[i];
    });
  });
  renderStock();
  layer.innerHTML = html;
  renderStatus();
}

// Quiet status line under the dock. No buttons here, so nothing to hit by accident.
function renderStatus() {
  const st = document.getElementById('status');
  if (!st) return;
  const stuck = game.isStuck();
  st.textContent = stuck ? 'No moves left · Undo, or Menu › New Game to call it' : '';
  st.classList.toggle('on', stuck);
}

// ---------- input ----------
let drag = null;
let lastTap = { key: null, t: 0 };
const DOUBLE_MS = 450;   // time window for a double-tap
const TAP_SLOP = 10;     // px a finger can wander and still count as a tap

function cardEls(col, from) {
  return [...layer.querySelectorAll(`.card[data-col="${col}"]`)].filter((el) => +el.dataset.i >= from);
}

function onDown(e) {
  const el = e.target.closest('[data-altar], .card, .slot, .hold-slot');
  if (!el || !game.G) return;
  if (el.dataset.altar) { game.G.altarNew = false; hooks.openAltar(); render(); return; }
  if (el.dataset.hold) {
    if (!game.G.hold) return;
    const hc = layer.querySelector('.hold-card');
    drag = { hold: true, x0: e.clientX, y0: e.clientY, moved: false, run: true, els: hc ? [hc] : [], pid: e.pointerId };
    layer.setPointerCapture(e.pointerId);
    layer.addEventListener('pointermove', onMove);
    layer.addEventListener('pointerup', onUp, { once: true });
    layer.addEventListener('pointercancel', onCancel, { once: true });
    return;
  }
  if (!el.classList.contains('up')) return;
  e.preventDefault();
  const col = +el.dataset.col, i = +el.dataset.i;
  const run = isRun(game.G.cols[col], i);
  drag = { col, i, run, x0: e.clientX, y0: e.clientY, moved: false, els: run ? cardEls(col, i) : [] , pid: e.pointerId };
  layer.setPointerCapture(e.pointerId);
  layer.addEventListener('pointermove', onMove);
  layer.addEventListener('pointerup', onUp, { once: true });
  layer.addEventListener('pointercancel', onCancel, { once: true });
}

function onMove(e) {
  if (!drag || !drag.run) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
  drag.moved = true;
  drag.els.forEach((el) => { el.classList.add('drag'); el.style.transform = `translate(${dx}px, ${dy}px)`; });
}

function cleanup() {
  layer.removeEventListener('pointermove', onMove);
  try { layer.releasePointerCapture(drag.pid); } catch { /* already released */ }
}

function onCancel() { cleanup(); drag = null; render(); }

function onUp(e) {
  if (!drag) return;
  cleanup();
  const d = drag; drag = null;
  if (d.moved) {
    const rect = table.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const H = geo.top.hold;
    if (!d.hold && H && x > H[0] - 10 && x < H[0] + H[2] + 10 && y > H[1] - 10 && y < H[1] + H[3] + 10) {
      if (d.i === game.G.cols[d.col].length - 1 && game.toHold(d.col)) return;
      render(); return;
    }
    let best = -1, bestDist = Infinity;
    geo.colX.forEach((cx, k) => {
      const dist = Math.abs(cx + geo.cw / 2 - x);
      if (dist < bestDist) { bestDist = dist; best = k; }
    });
    if (d.hold) { if (bestDist < geo.cw * 1.1 && game.fromHold(best)) return; render(); return; }
    const lead = game.G.cols[d.col][d.i];
    if (best !== d.col && bestDist < geo.cw * 1.1 && canDrop(game.G.cols, lead, best) && game.move(d.col, d.i, best)) return;
    render();
    return;
  }
  // tap / double-tap
  if (d.hold) {
    const now = performance.now();
    if (lastTap.key === 'hold' && now - lastTap.t < DOUBLE_MS) { lastTap = { key: null, t: 0 }; if (!game.autoFromHold()) { const hc = layer.querySelector('.hold-card'); if (hc) { hc.classList.remove('nope'); void hc.offsetWidth; hc.classList.add('nope'); } } }
    else lastTap = { key: 'hold', t: now };
    return;
  }
  // Double-tap is matched by column, not exact card, so a second tap that lands a little
  // higher or lower in the same stack still counts. The first tap's card is the one moved.
  const now = performance.now();
  if (lastTap.key === 'c' + d.col && now - lastTap.t < DOUBLE_MS) {
    const i = lastTap.i;
    lastTap = { key: null, t: 0 };
    const col = game.G.cols[d.col];
    const use = i < col.length && col[i].up ? i : d.i;
    if (!isRun(col, use) || !game.autoMove(d.col, use)) nope(d.col, use);
  } else {
    lastTap = { key: 'c' + d.col, i: d.i, t: now };
  }
}

function nope(col, i) {
  const el = layer.querySelector(`.card[data-col="${col}"][data-i="${i}"]`);
  if (el) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
}

function tapStock() {
  const why = game.canDeal();
  if (why === 'gaps') { hooks.toast('Fill empty columns first.'); return; }
  if (why === 'hold') { hooks.toast('Empty the hold first.'); return; }
  if (why === 'ok') game.deal();
}

// Hint: quiet by default. Highlights a move, or nudges the Deal pile.
// When nothing is left, tapping Hint shows a short notice with an optional Call it (never automatic).
export function showHint() {
  if (game.isStuck()) { const st = document.getElementById('status'); st.classList.remove('pulse'); void st.offsetWidth; st.classList.add('pulse'); return; }
  const h = game.hint();
  const btn = document.getElementById('btn-hint');
  if (!h) { btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse'); return; }
  if (h.deal) { flash([stockBtn]); return; }
  const holdEl = layer.querySelector('.hold-card') || layer.querySelector('.hold-slot');
  if (h.fromHold) {
    const dest = game.G.cols[h.to];
    const target = dest.length ? layer.querySelector(`.card[data-col="${h.to}"][data-i="${dest.length - 1}"]`) : layer.querySelector(`.slot[data-col="${h.to}"]`);
    flash([holdEl, target].filter(Boolean)); return;
  }
  if (h.toHold) {
    const c = game.G.cols[h.from];
    flash([layer.querySelector(`.card[data-col="${h.from}"][data-i="${c.length - 1}"]`), holdEl].filter(Boolean)); return;
  }
  const els = cardEls(h.from, h.i);
  const dest = game.G.cols[h.to];
  const target = dest.length ? layer.querySelector(`.card[data-col="${h.to}"][data-i="${dest.length - 1}"]`) : layer.querySelector(`.slot[data-col="${h.to}"]`);
  flash([...els, target].filter(Boolean));
}

function flash(els) {
  els.forEach((el) => el.classList.add('hint'));
  setTimeout(() => els.forEach((el) => el.classList.remove('hint')), 1400);
}
