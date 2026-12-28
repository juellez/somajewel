// Shuffle ritual, altar, interlude, menu, toasts and the check-in pill.
import * as game from './game.js';
import { stir } from './deck.js';
import { render } from './ui.js';
import { backArt, isFull } from './art.js';
import * as hub from '../../../assets/games/hub.js';
import { analyze, periodStart } from './analyzer.js';

const $ = (id) => document.getElementById(id);
let content = { majors: [], mantras: [], tasks: [], positions: {} };
export function setContent(c) { content = c; }

// ---------- toast ----------
let toastTimer = null;
export function toast(text, action, onAction) {
  $('toast-text').textContent = text;
  const btn = $('toast-act');
  btn.hidden = !action;
  if (action) { btn.textContent = action; btn.onclick = () => { $('toast').hidden = true; onAction(); }; }
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, action ? 9000 : 3200);
}

// ---------- check-in pill ----------
let pillTimer = null;
export function checkIn(minutes) {
  $('pill-text').textContent = `${minutes} min in · how's your breath?`;
  $('pill').hidden = false;
  clearTimeout(pillTimer);
  pillTimer = setTimeout(() => { $('pill').hidden = true; }, 15000);
}
$('pill-x').onclick = () => { $('pill').hidden = true; };
$('toast-x').onclick = () => { $('toast').hidden = true; clearTimeout(toastTimer); };
$('toast-text').onclick = () => { $('toast').hidden = true; clearTimeout(toastTimer); };

// ---------- sheets ----------
document.querySelectorAll('.sheet').forEach((s) => {
  s.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { s.hidden = true; return; }
    // Ignore the click from the same tap that opened this sheet (on phones it lands on the backdrop).
    if (e.target === s && performance.now() - (+s.dataset.openedAt || 0) > 450) s.hidden = true;
  });
});

// ---------- shuffle ritual ----------
let deck = null, shuffling = false, mixes = 0, raf = 0, lastTap = 0, shuffleMs = 0, lastFrame = 0;
const FULL_SHUFFLE_MS = 700; // one "full shuffle" per animation cycle, at a human pace

export function openShuffle() {
  deck = game.freshDeck();
  shuffling = false; mixes = 0; shuffleMs = 0;
  $('sh-deck').classList.remove('shuffling');
  $('sh-count').innerHTML = '&nbsp;';
  const mark = document.querySelector('#sh-deck .sh-card:nth-child(4)');
  document.querySelectorAll('#sh-suits button').forEach((b) => b.classList.toggle('on', +b.dataset.v === game.settings.suits));
  mark.innerHTML = `<span class="sh-mark ${isFull(game.settings.back) ? 'full' : ''}">${backArt(game.settings.back)}</span>`;
  $('shuffle').hidden = false;
}

// The deck is already fairly shuffled when this screen opens; while shuffling we keep mixing
// (random swaps), so the moment you stop picks the deal. The counter shows full shuffles at a human pace.
function loop(now) {
  if (!shuffling) return;
  if (lastFrame) shuffleMs += now - lastFrame;
  lastFrame = now;
  stir(deck, 7);
  mixes += 7;
  const n = Math.floor(shuffleMs / FULL_SHUFFLE_MS);
  $('sh-count').textContent = n ? `${n} full shuffle${n === 1 ? '' : 's'}` : 'shuffling…';
  raf = requestAnimationFrame(loop);
}

function toggleShuffle() {
  shuffling = !shuffling;
  $('sh-deck').classList.toggle('shuffling', shuffling);
  lastFrame = 0;
  if (shuffling) raf = requestAnimationFrame(loop); else cancelAnimationFrame(raf);
}

function dealNow() {
  shuffling = false; cancelAnimationFrame(raf);
  $('shuffle').hidden = true;
  game.startGame(deck);
}

$('sh-deck').addEventListener('click', () => {
  const now = performance.now();
  if (now - lastTap < 350) { lastTap = 0; dealNow(); return; }
  lastTap = now;
  toggleShuffle();
});
$('sh-deal').onclick = dealNow;
$('sh-suits').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  game.settings.suits = +b.dataset.v;
  game.saveSettings();
  shuffling = false; cancelAnimationFrame(raf);
  openShuffle();
});

// ---------- major card faces ----------
// If a major has an "image" in content/majors.json, the art shows with a small caption; otherwise numeral + name.
function majorInner(m) {
  if (m.image) return { cls: 'art', html: `<img src="${escAttr(m.image)}" alt=""><span class="cap"><b>${escAttr(m.numeral)}</b><small>${escAttr(m.name.toUpperCase())}</small></span>` };
  return { cls: '', html: `<b>${escAttr(m.numeral)}</b><hr><small>${escAttr(m.name.toUpperCase())}</small>` };
}
function escAttr(t) { return String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

// ---------- altar ----------
let altarSel = null;
export function openAltar() {
  const G = game.G;
  if (!G) return;
  // Slots fill in the order the majors turned up: 1st, 2nd, 3rd, then the empty spots.
  const shown = G.altar.filter((a) => a.shown).sort((a, b) => (a.order || 0) - (b.order || 0));
  const slots = [...shown, ...G.altar.filter((a) => !a.shown)];
  if (!shown.some((a) => a.n === altarSel)) altarSel = shown.length ? shown[shown.length - 1].n : null;
  const cards = $('altar-cards');
  cards.innerHTML = slots.map((a) => {
    if (!a.shown) return `<div class="altar-blank" aria-label="Not yet revealed"></div>`;
    const m = content.majors[a.n];
    const f = majorInner(m);
    return `<button class="major ${f.cls} ${a.n === altarSel ? 'on' : ''}" data-n="${a.n}" aria-label="View ${escAttr(m.numeral)} ${escAttr(m.name)}">${f.html}</button>`;
  }).join('');
  cards.querySelectorAll('button.major').forEach((b) => { b.onclick = () => { altarSel = +b.dataset.n; openAltar(); }; });
  const m = altarSel !== null ? content.majors[altarSel] : null;
  $('altar-detail').innerHTML = m
    ? `<div class="detail"><div class="nm"><b>${m.numeral}</b><span>${m.name.toUpperCase()}</span></div><div class="kw">${m.keywords}</div><p>${m.meaning} <em>${m.prompt}</em></p></div>`
    : `<div class="detail"><p>No majors have turned up yet. They arrive as you deal from the stock.</p></div>`;
  const waiting = G.altar.filter((a) => !a.shown).length;
  $('altar-foot').textContent = waiting ? 'Majors turn up as you deal from the stock.' : '';
  $('altar-foot').hidden = !waiting;
  if ($('altar').hidden) $('altar').dataset.openedAt = performance.now();
  $('altar').hidden = false;
}

// ---------- interlude ----------
let picked = null;
export function openInterlude(result) {
  const G = game.G;
  const mins = Math.floor((G ? G.elapsed : 0) / 60000), secs = Math.floor(((G ? G.elapsed : 0) % 60000) / 1000);
  const t = `${mins}:${String(secs).padStart(2, '0')}`;
  $('il-kicker').textContent = result === 'won' ? 'GAME COMPLETE' : 'GAME ENDED';
  $('il-sub').textContent = result === 'won' ? `Won in ${t}` : `Played ${t}. Finished is finished.`;
  const mantras = content.mantras.length ? content.mantras : ['I finish what I begin.'];
  $('il-mantra').textContent = mantras[game.settings.mantra % mantras.length];
  game.settings.mantra++; game.saveSettings();
  const pool = [...content.tasks];
  const three = [];
  while (three.length < 3 && pool.length) three.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  // Any of these can be a somatic practice when you pair it with noticing your
  // body: signed in, the next screen offers SomaJewel's mood check, and logging
  // it records an Interstitial. There's no skip; one breath is the smallest option.
  const options = [
    ...three.map((t2) => ({ label: t2, kind: 'task' })),
    { label: 'Three more slow breaths', kind: 'breath' },
    { label: 'Something else', kind: 'other' },
  ];
  picked = null;
  const session = hub.current() || {};
  $('il-choose').hidden = false;
  $('il-notice').hidden = true;
  document.querySelector('#interlude .il-wrap').classList.remove('noticing');

  const box = $('il-tasks');
  box.innerHTML = options.map((o, k) => `<button class="task" data-k="${k}"><span class="dot"></span><span>${o.label}</span></button>`).join('');
  box.querySelectorAll('.task').forEach((b) => {
    b.onclick = () => {
      const k = +b.dataset.k;
      picked = picked === k ? null : k;
      box.querySelectorAll('.task').forEach((x) => x.classList.toggle('on', +x.dataset.k === picked));
      $('il-go').disabled = picked === null;
      $('il-go').textContent = picked === null ? 'Choose One' : 'I Did It';
    };
  });
  $('il-go').disabled = true;
  $('il-go').textContent = 'Choose One';

  const finish = () => { $('interlude').hidden = true; openShuffle(); };

  $('il-go').onclick = () => {
    if (picked === null) return;
    const o = options[picked];
    if (o.kind === 'breath') game.stats.breaths++; else game.stats.tasks++;
    game.saveStats();
    if (!session.logged_in) { finish(); return; }

    // Now, notice: the mood check, with the note started for you.
    $('il-did').textContent = o.kind === 'other' ? 'Something else' : o.label;
    const check = hub.moodCheck({ notePlaceholder: 'Optional note', onChange: (m) => { $('il-log').disabled = !m; } });
    check.note = o.kind === 'other' ? 'Other: ' : `${o.label}: `;
    $('il-mood').replaceChildren(check.node);
    $('il-log').disabled = true;
    $('il-log').onclick = () => {
      if (!check.mood) return;
      hub.logInterstitial({ mood: check.mood, note: check.note }); // queued if SomaJewel can't be reached
      finish();
    };
    $('il-skip').onclick = (e) => { e.preventDefault(); finish(); };
    $('il-choose').hidden = true;
    $('il-notice').hidden = false;
    document.querySelector('#interlude .il-wrap').classList.add('noticing'); // just the practice and your body
    $('interlude').scrollTop = 0;
  };

  const signin = $('il-signin');
  signin.hidden = !!session.logged_in || !session.login_url;
  if (!signin.hidden) signin.innerHTML = `<a href="${escAttr(session.login_url)}">Sign in with SomaJewel</a> to save your games and log what you notice as practice.`;
  const s = game.stats;
  $('il-today').textContent = `All time · ${s.played} played · ${s.won} won · ${s.tasks} tiny things · ${s.breaths} breaths`;
  $('interlude').hidden = false;
  $('interlude').scrollTop = 0;
}

// breath word follows the animation
setInterval(() => {
  const t = (performance.now() % 10000) / 10000;
  $('breath-word').textContent = t < 0.4 ? 'IN' : t < 0.55 ? 'HOLD' : 'OUT';
}, 200);

// ---------- menu ----------
function fmtTime(ms) {
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return h ? `${h}h ${m}m` : `${m}m`;
}

/** The menu's account line: who you're signed in as, or a way to sign in. */
function renderAccount() {
  const box = $('mn-account');
  const s = hub.current() || {};
  if (s.logged_in) {
    box.innerHTML = `<span>Signed in as <b>${esc(s.name || '')}</b><span class="sub">Saved to your SomaJewel account.</span></span><a href="../../">SomaJewel</a>`;
  } else if (s.login_url) {
    box.innerHTML = `<span>Playing as a guest<span class="sub">Saved in this browser only.</span></span><a href="${escAttr(s.login_url)}">Sign in</a>`;
  } else {
    box.innerHTML = '<span>Playing offline<span class="sub">Saved in this browser.</span></span>';
  }
}

export function openMenu() {
  renderAccount();
  $('mn-restart').disabled = !game.G; // first visit: no deal to restart yet
  document.querySelectorAll('#menu .seg').forEach((seg) => {
    const key = seg.dataset.opt;
    seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', String(game.settings[key]) === b.dataset.v));
  });
  const s = game.stats;
  const cells = [
    [fmtTime(s.timeMs), 'time played'], [s.played, 'games played'], [s.won, 'won'], [s.lost, 'lost'],
    [s.restarts, 'restarted'], [s.tasks, 'tiny things done'], [s.breaths, 'breaths taken']
  ];
  const by = s.bySuits || {};
  [1, 2, 4].forEach((n) => { const b = by[n] || { played: 0, won: 0 }; cells.push([`${b.won} / ${b.played}`, `${n} suit${n > 1 ? 's' : ''} · won / played`]); });
  $('stats').innerHTML = cells.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
  $('menu').hidden = false;
}

document.querySelectorAll('#menu .seg').forEach((seg) => {
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const key = seg.dataset.opt;
    const v = b.dataset.v;
    game.settings[key] = (key === 'suits' || key === 'checkin') ? +v : v;
    game.saveSettings();
    if (key === 'theme') document.body.dataset.theme = v;
    openMenu();
    render();
  });
});

$('mn-new').onclick = () => {
  $('menu').hidden = true;
  if (game.G && game.G.status === 'play' && game.G.moves > 0) { game.endGame(); openReading('lost'); }
  else openShuffle();
};
$('mn-restart').onclick = () => {
  $('menu').hidden = true;
  if (!game.G) return; // nothing dealt yet
  $('shuffle').hidden = true;
  game.restartDeal();
};
$('mn-readings').onclick = () => { $('menu').hidden = true; openReadingsList(); };
// Readings from the top bar, any time: during a game, on the deal screen, after one.
$('btn-readings').onclick = () => { $('menu').hidden = true; openReadingsList(); };

// ---------- reading ----------
const POS = ['present', 'unfolding', 'leads'];
const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
let current = null;   // reading being shown
let afterReading = null;
let saved = null; // what a saved reading held when opened; null for a new one

// A finished game's reading stays unfinished, on this device, until you save it
// or choose not to, so an interruption (a call, the app closing) can't lose it.
const PENDING = 'ts.pending';
let pending = null; // { result } while the open reading is the unfinished one
function keepPending() {
  if (!pending || !current) return;
  try { localStorage.setItem(PENDING, JSON.stringify({ r: current, result: pending.result })); } catch { /* storage full or off */ }
}
function dropPending() {
  pending = null;
  try { localStorage.removeItem(PENDING); } catch { /* */ }
}
export function resumePendingReading() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PENDING) || 'null'); } catch { /* */ }
  if (!p || !p.r || !Array.isArray(p.r.cards)) return false;
  pending = { result: p.result };
  showReading(p.r, () => openInterlude(p.result));
  return true;
}

function fmtClock(ms) { const m = Math.floor(ms / 60000), s2 = Math.floor((ms % 60000) / 1000); return `${m}:${String(s2).padStart(2, '0')}`; }
function fmtDate(iso) { return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); }
function promptFor(m, pos) { return (m.prompts && m.prompts[pos]) || m.prompt; }
function posLabel(p) { return (content.positions[p] && content.positions[p].label) || p; }

// Older readings stored plain card numbers; newer ones store {n, state}.
function cardsOf(r) { return r.cards.map((c) => (typeof c === 'number' ? { n: c, state: 'revealed' } : c)); }

// The cards' names, as a reading's title until you give it one.
function cardTitle(r) {
  const names = cardsOf(r).filter((c) => c.state !== 'hidden').map((c) => content.majors[c.n].name);
  return names.length ? names.join(' · ') : 'Face down';
}
function titleOf(r) { return (r.title && r.title.trim()) || cardTitle(r); }
const isSaved = (r) => game.loadReadings().some((x) => x.id === r.id);

function readingText(r) {
  const lines = [`Tarot Spider reading · ${fmtDate(r.at)}`, `${r.result === 'won' ? 'Won' : 'Played'} in ${fmtClock(r.elapsed)}`, ''];
  if (r.title && r.title.trim()) lines.unshift(r.title.trim());
  cardsOf(r).forEach((c, k) => {
    if (c.state === 'hidden') { lines.push(`${k + 1}. ${posLabel(POS[k])}: not revealed this game`, ''); return; }
    const m = content.majors[c.n];
    lines.push(`${k + 1}. ${posLabel(POS[k])}: ${m.numeral} ${m.name}${c.state === 'peeked' ? ' (peeked)' : ''}`);
    lines.push(m.positions ? m.positions[POS[k]] : '');
    lines.push(m.keywords);
    lines.push(`Reflect: ${promptFor(m, POS[k])}`);
    lines.push('');
  });
  if (r.journal && r.journal.trim()) { lines.push('My reflection:'); lines.push(r.journal.trim()); }
  return lines.join('\n');
}

function showReading(r, then) {
  current = r; afterReading = then;
  $('rd-sub').textContent = `${fmtDate(r.at)} · ${r.result === 'won' ? 'won in' : 'played'} ${fmtClock(r.elapsed)}`;
  renderReadingCards(r);
  $('rd-journal').value = r.journal || '';
  $('rd-title').value = r.title || '';
  saved = isSaved(r) ? { title: r.title || '', journal: r.journal || '' } : null;
  $('rd-go').textContent = saved ? 'Save Changes' : 'Save Reading';
  $('rd-skip').textContent = saved ? 'Close' : 'Continue Without Saving';
  $('rd-confirm').hidden = true;
  updateDayOne();
  $('reading').hidden = false;
  $('reading').scrollTop = 0;
}

function renderReadingCards(r) {
  const cards = cardsOf(r);
  $('rd-title').placeholder = cardTitle(r);
  // The questions, one after another, above your reflection.
  $('rd-questions').textContent = cards.map((c, k) => (c.state === 'hidden' ? '' : promptFor(content.majors[c.n], POS[k]))).filter(Boolean).join(' ');
  $('rd-cards').innerHTML = cards.map((c, k) => {
    const pos = `<div class="pos">${esc(posLabel(POS[k]).toUpperCase())}</div>`;
    if (c.state === 'hidden') return `<div class="rd-slot">${pos}<div class="major hidden ${isFull(game.settings.back) ? 'full' : ''}">${backArt(game.settings.back)}<small>NOT REVEALED</small></div></div>`;
    const m = content.majors[c.n];
    const f = majorInner(m);
    return `<div class="rd-slot">${pos}<div class="major ${f.cls} ${c.state === 'peeked' ? 'peeked' : ''}">${f.html}</div>${c.state === 'peeked' ? '<div class="peek-tag">PEEKED</div>' : ''}</div>`;
  }).join('');
  $('rd-positions').innerHTML = cards.map((c, k) => {
    const head = `<b>${k + 1} · ${esc(posLabel(POS[k]).toUpperCase())}</b>`;
    if (c.state === 'hidden') {
      return `<div class="rd-pos"><div class="t">${head}<span>Not revealed this game</span></div><p class="q">This card stayed in the stock. You can leave it there, or take a peek.</p><button class="ghost peek" data-k="${k}">Peek</button></div>`;
    }
    const m = content.majors[c.n];
    const text = m.positions ? m.positions[POS[k]] : m.meaning;
    return `<div class="rd-pos"><div class="t">${head}<span>${esc(m.numeral)} ${esc(m.name)}${c.state === 'peeked' ? ' · peeked' : ''}</span></div><div class="kw">${esc(m.keywords)}</div><p>${esc(text)}</p></div>`;
  }).join('');
  $('rd-positions').querySelectorAll('.peek').forEach((b) => {
    b.onclick = () => {
      const k = +b.dataset.k;
      r.cards = cardsOf(r);
      r.cards[k].state = 'peeked';
      if (saved) game.saveReading(r); // a saved reading keeps the peek; a new one waits for Save
      keepPending();
      renderReadingCards(r);
      updateDayOne();
    };
  });
}

function updateDayOne() {
  if (!current) return;
  current.journal = $('rd-journal').value;
  current.title = $('rd-title').value;
  keepPending();
  $('rd-dayone').href = `dayone://post?entry=${encodeURIComponent(readingText(current))}&tags=${encodeURIComponent('tarot spider,tarot')}`;
}
$('rd-journal').addEventListener('input', updateDayOne);
$('rd-title').addEventListener('input', updateDayOne);

$('rd-copy').onclick = async () => {
  updateDayOne();
  const text = readingText(current);
  const b = $('rd-copy');
  b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
  const done = () => { b.textContent = 'Copied ✓'; setTimeout(() => { b.textContent = 'Copy Reading'; }, 1600); };
  try { await navigator.clipboard.writeText(text); done(); }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch { toast('Copy was blocked here. Use Open in Day One instead.'); }
    ta.remove();
  }
};
$('rd-dayone').addEventListener('click', (e) => { const a = e.currentTarget; a.classList.remove('flash'); void a.offsetWidth; a.classList.add('flash'); updateDayOne(); });

function leaveReading() {
  dropPending();
  $('reading').hidden = true;
  if (afterReading) afterReading();
}
$('rd-go').onclick = () => {
  updateDayOne();
  current.title = current.title.trim();
  game.saveReading(current);
  const was = saved;
  leaveReading();
  if (!afterReading || was) toast('Reading saved.');
};
// Leaving without saving: ask first if there's writing that would be lost.
$('rd-skip').onclick = (e) => {
  e.preventDefault();
  updateDayOne();
  const before = saved || { title: '', journal: '' };
  const changed = current.title.trim() !== before.title.trim() || current.journal.trim() !== before.journal.trim();
  if (changed && $('rd-confirm').hidden) {
    $('rd-confirm').querySelector('p').textContent = saved ? 'Let these changes go?' : 'Let this reflection go?';
    $('rd-confirm').hidden = false;
    $('rd-confirm').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return;
  }
  leaveReading();
};
$('rd-keep').onclick = (e) => { e.preventDefault(); $('rd-go').click(); };
$('rd-letgo').onclick = (e) => { e.preventDefault(); leaveReading(); };

export function openReading(result, delay = 0) {
  const G = game.G;
  if (!G) { openInterlude(result); return; }
  // Only the majors that turned up on their own count; the rest stay face down (peek is optional).
  const shown = G.altar.filter((a) => a.shown).sort((a, b) => (a.order || 0) - (b.order || 0));
  const waiting = G.altar.filter((a) => !a.shown);
  const cards = [...shown.map((a) => ({ n: a.n, state: 'revealed' })), ...waiting.map((a) => ({ n: a.n, state: 'hidden' }))];
  const r = { id: Date.now().toString(36), at: new Date().toISOString(), result, elapsed: G.elapsed, moves: G.moves, suits: G.suits, cards, title: '', journal: '' };
  // Kept right away, even before the reading appears.
  pending = { result };
  try { localStorage.setItem(PENDING, JSON.stringify({ r, result })); } catch { /* */ }
  const show = () => { if (pending && pending.result === result) showReading(r, () => openInterlude(result)); };
  if (delay) setTimeout(show, delay); else show();
}

// ---------- readings: Journal | Themes ----------
let rdTab = 'journal';
let themeDays = 0; // 0 = all time
let treePick = null; // sefira shown in the detail panel
let showAllMajors = false;

const cap = (w) => (w ? w[0].toUpperCase() + w.slice(1) : '');
const SPOT = ['Present', 'Unfolding', 'Leads To'];
// Where a card lands: the busy spots lit, with the share of its appearances there.
function spots(places) {
  return `<div class="th-spots">${places.map((p) => (p.state === 'above'
    ? `<span class="on"><i></i>${SPOT[p.pos]} <b>${p.share}%</b></span>`
    : `<span><i></i>${SPOT[p.pos]}</span>`)).join('')}</div>`;
}
const shortName = (n) => content.majors[n].name.replace(/^The /, '');

function thumbs(r) {
  return cardsOf(r).map((c) => (c.state === 'hidden'
    ? '<i class="th back" aria-hidden="true"></i>'
    : `<i class="th${c.state === 'peeked' ? ' peek' : ''}" aria-hidden="true">${esc(content.majors[c.n].numeral)}</i>`)).join('');
}

function renderJournal(all) {
  $('rd-list').innerHTML = all.length
    ? all.map((r) => {
      const how = r.result === 'won' ? `Won ${fmtClock(r.elapsed)}` : 'Called it';
      const note = (r.journal || '').trim();
      return `<button class="rd-item" data-id="${esc(r.id)}"><span class="rd-thumbs">${thumbs(r)}</span><span class="rd-text"><b>${esc(titleOf(r))}</b><span>${esc(fmtDate(r.at))} · ${how}</span>${note ? `<em>${esc(note)}</em>` : ''}</span></button>`;
    }).join('')
    : '<p class="sub">No saved readings yet. After a game, tap Save Reading to keep one here.</p>';
  $('rd-list').querySelectorAll('.rd-item').forEach((b) => {
    // Opened from the journal, a reading's Close (or Save Changes) comes back to the journal.
    b.onclick = () => { const r = all.find((x) => x.id === b.dataset.id); $('readings').hidden = true; if (r) showReading(r, openReadingsList); };
  });
}

// One count against its chance range: the band is the range, the line is the count.
function band(x, max) {
  const pc = (v) => Math.max(0, Math.min(100, (v / max) * 100));
  return `<div class="band ${x.state}"><span class="range" style="left:${pc(x.lo)}%;width:${pc(x.hi) - pc(x.lo)}%"></span><span class="bar" style="width:${pc(x.count)}%"></span><span class="num" style="left:${Math.max(pc(x.count), pc(x.hi))}%">${x.count}</span></div>`;
}
const scaleOf = (rows) => Math.max(1, ...rows.map((x) => Math.max(x.hi, x.count))) * 1.15;

function cardAttr(n) {
  const c = content.corr, m = c.majors[n];
  const parts = [];
  if (c.signs[m.attr]) parts.push(cap(m.attr), cap(c.signs[m.attr]));
  else parts.push(cap(m.attr));
  parts.push(m.letter);
  parts.push(m.between.map((s) => c.sefirot[s - 1].name).join('–'));
  return parts.join(' · ');
}

function themeRow(x, label, sub, copy, max) {
  const extra = x.state === 'above' ? copy.high : x.state === 'below' ? copy.low : '';
  return `<div class="th-row ${x.state}"><div class="th-label">${label}${sub ? `<span> · ${esc(sub)}</span>` : ''}</div>${band(x, max)}<p class="th-about">${esc(copy.synopsis)}</p>${extra ? `<p class="th-note">${esc(extra)}</p>` : ''}</div>`;
}

function renderThemes(all) {
  const box = $('rd-themes');
  const { corr, themes } = content;
  if (!corr || !themes) { box.innerHTML = '<p class="sub">Themes couldn’t load. Try again in a moment.</p>'; return; }
  const a = analyze(all, corr, { since: periodStart(themeDays) });
  const chips = [[30, '30 Days'], [90, '90 Days'], [0, 'All Time']]
    .map(([d, t]) => `<button class="th-chip" data-days="${d}" aria-pressed="${d === themeDays}">${t}</button>`).join('');
  let html = `<div class="th-chips">${chips}</div><p class="sub">${a.readings} reading${a.readings === 1 ? '' : 's'} · ${a.cards} card${a.cards === 1 ? '' : 's'}</p>`;
  if (!a.enough) {
    html += `<p class="th-wait">Themes appear after 6 readings${a.readings ? `. ${6 - a.readings} to go` : ''}.</p>`;
  } else {
    html += '<div class="th-key"><span><i class="k-range"></i>Chance range</span><span><i class="k-in"></i>Within</span><span><i class="k-out"></i>Outside</span></div>';
    // Cards outside their chance range
    const out = a.outside;
    const outMax = scaleOf(out.length ? out : a.majors);
    html += '<section class="th-sec"><h3 class="kicker">OUTSIDE CHANCE RANGE</h3>' + (out.length
      ? out.map((x) => {
        const n = Number(x.key.slice(1));
        return `<div class="th-card ${x.state}"><i class="th" aria-hidden="true">${esc(content.majors[n].numeral)}</i><div><div class="th-label">${esc(content.majors[n].name)}</div>${band(x, outMax)}${x.state === 'above' ? spots(x.places) : ''}<p class="th-attr">${esc(cardAttr(n))}</p></div></div>`;
      }).join('')
      : '<p class="th-about">Every card is within its chance range.</p>') + '</section>';
    // By position: cards that keep landing in the same spot
    html += '<section class="th-sec"><h3 class="kicker">BY POSITION</h3><p class="th-attr">Cards that keep landing in the same spot, past chance. The % is the share of that card\u2019s appearances; even is about 33%.</p><div class="th-bypos">' +
      a.byPosition.map((p) => `<div class="bp-col"><span class="bp-label">${SPOT[p.pos].toUpperCase()}</span><div class="bp-cards">${p.cards.length
        ? p.cards.map((c) => { const n = Number(c.key.slice(1)); return `<div class="bp-card"><i class="th" aria-hidden="true">${esc(content.majors[n].numeral)}</i><span>${esc(shortName(n))}</span><b>${c.share}%</b><small>${c.count} of ${c.total}</small></div>`; }).join('')
        : '<span class="bp-none">No pattern yet</span>'}</div></div>`).join('') + '</div></section>';
    // Elements
    const elMax = scaleOf(a.elements);
    html += '<section class="th-sec"><h3 class="kicker">ELEMENTS</h3>' + a.elements.map((x) => {
      const cards = corr.majors.filter((m) => (corr.signs[m.attr] || m.attr) === x.key).map((m) => shortName(m.n)).join(', ');
      return themeRow(x, esc(themes.elements[x.key].name), cards, themes.elements[x.key], elMax);
    }).join('') + '</section>';
    // Planets
    const plMax = scaleOf(a.planets);
    html += '<section class="th-sec"><h3 class="kicker">PLANETS</h3>' + a.planets.map((x) => {
      const t = themes.planets[x.key];
      const card = corr.majors.find((m) => m.attr === x.key);
      return themeRow(x, `${esc(t.glyph)} ${esc(t.name)}`, card ? content.majors[card.n].name : '', t, plMax);
    }).join('') + '</section>';
    html += treeSection(a);
    // Often together
    if (a.pairs.length) {
      const nm = (k) => content.majors[Number(k.slice(1))].name;
      html += '<section class="th-sec"><h3 class="kicker">OFTEN TOGETHER</h3><div class="th-pairs">' + a.pairs.map((p) =>
        `<div><span>${esc(nm(p.cards[0]))} <i>+</i> ${esc(nm(p.cards[1]))}</span><span>${p.count} readings</span></div>`).join('') + '</div></section>';
    }
    // All 22 majors, on request
    html += `<button class="th-more" id="th-more" aria-expanded="${showAllMajors}">${showAllMajors ? 'Hide All 22 Majors' : 'See All 22 Majors'}</button>`;
    if (showAllMajors) {
      const mx = scaleOf(a.majors);
      html += '<section class="th-sec th-all">' + [...a.majors].sort((x, y) => y.count - x.count || Number(x.key.slice(1)) - Number(y.key.slice(1))).map((x) =>
        `<div class="th-allrow ${x.state}"><span class="th-label">${esc(content.majors[Number(x.key.slice(1))].name)}</span>${band(x, mx)}</div>`).join('') + '</section>';
    }
    html += '<p class="th-foot">Patterns firm up as readings add up. The band shows how much of what you see is ordinary chance.</p>';
  }
  box.innerHTML = html;
  box.querySelectorAll('.th-chip').forEach((b) => { b.onclick = () => { themeDays = Number(b.dataset.days); renderThemes(all); }; });
  box.querySelectorAll('.tree-node').forEach((b) => {
    b.onclick = () => { treePick = treePick === b.dataset.n ? null : b.dataset.n; keepScroll(() => renderThemes(all)); };
  });
  const more = $('th-more');
  if (more) more.onclick = () => { showAllMajors = !showAllMajors; keepScroll(() => renderThemes(all)); };
}

// Re-render without jumping: the sheet keeps its scroll position.
function keepScroll(fn) {
  const body = $('readings').querySelector('.sheet-body');
  const y = body.scrollTop;
  fn();
  body.scrollTop = y;
}

// The Tree of Life: each path a major (thicker = more often), each sefira lit
// by its count against its chance range, with a small band under its name.
function treeSection(a) {
  const { corr, themes } = content;
  const W = 320, H = 600; // room below Malkuth for its name and band
  const S = Object.fromEntries(corr.sefirot.map((s) => [s.n, s]));
  const majorCount = Object.fromEntries(a.majors.map((x) => [Number(x.key.slice(1)), x]));
  const lines = corr.majors.map((m) => {
    const [p, q] = m.between.map((n) => S[n]);
    const x = majorCount[m.n];
    const w = Math.min(7, 1 + x.count * 0.6);
    const o = x.state === 'above' ? 0.95 : Math.min(0.75, 0.2 + x.count * 0.06);
    return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke-width="${w.toFixed(1)}" stroke-opacity="${o.toFixed(2)}"/>`;
  }).join('');
  const mx = scaleOf(a.sefirot);
  const nodes = a.sefirot.map((x) => {
    const s = S[x.key];
    const picked = String(x.key) === treePick;
    return `<button class="tree-node ${x.state}${picked ? ' picked' : ''}" data-n="${x.key}" aria-pressed="${picked}" aria-label="${esc(s.name)}" style="left:${(s.x / W) * 100}%;top:${(s.y / H) * 100}%"><span class="dot">${x.key}</span><span class="nm">${esc(s.name)}</span>${band(x, mx).replace('class="band', 'class="band mini')}</button>`;
  }).join('');
  let detail = '<p class="th-attr tree-hint">Tap a sefira for its count and meaning.</p>';
  const pick = treePick && a.sefirot.find((x) => String(x.key) === treePick);
  if (pick) {
    const t = themes.sefirot[pick.key];
    const extra = pick.state === 'above' ? t.high : pick.state === 'below' ? t.low : '';
    detail = `<div class="tree-detail"><div class="td-head"><b>${esc(S[pick.key].name)}</b><span>${esc(t.gloss)}</span></div><p class="th-about">${esc(t.synopsis)}</p>${extra ? `<p class="th-note">${esc(extra)}</p>` : ''}<p class="th-attr">${pick.count} cards · chance range ${pick.lo}–${pick.hi}</p></div>`;
  }
  return `<section class="th-sec"><h3 class="kicker">TREE OF LIFE</h3><div class="tree"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${lines}</svg>${nodes}</div>${detail}</section>`;
}

function showRdTab(tab) {
  rdTab = tab;
  $('rt-journal').setAttribute('aria-selected', String(tab === 'journal'));
  $('rt-themes').setAttribute('aria-selected', String(tab === 'themes'));
  $('rd-list').hidden = tab !== 'journal';
  $('rd-themes').hidden = tab !== 'themes';
  $('rd-export').hidden = tab !== 'journal' || !game.loadReadings().length;
}
$('rt-journal').onclick = () => showRdTab('journal');
$('rt-themes').onclick = () => { renderThemes(game.loadReadings()); showRdTab('themes'); };

export function openReadingsList() {
  const all = game.loadReadings();
  renderJournal(all);
  if (rdTab === 'themes') renderThemes(all);
  showRdTab(rdTab);
  $('readings').hidden = false;
}

// Export: every saved reading as JSON (for analysis) and CSV (for a spreadsheet).
function exportRows(all) {
  return all.map((r) => ({
    id: r.id,
    at: r.at,
    title: (r.title || '').trim(),
    result: r.result,
    minutes: Math.round((r.elapsed || 0) / 600) / 100,
    moves: r.moves ?? null,
    suits: r.suits ?? null,
    cards: cardsOf(r).map((c, k) => ({ position: POS[k], n: c.n, numeral: content.majors[c.n].numeral, name: content.majors[c.n].name, state: c.state })),
    reflection: (r.journal || '').trim(),
  }));
}
function csvOf(rows) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['date', 'title', 'result', 'minutes', 'moves', 'suits'];
  POS.forEach((p) => head.push(`${p}_card`, `${p}_n`, `${p}_state`));
  head.push('reflection');
  const lines = [head.join(',')];
  rows.forEach((r) => {
    const cells = [r.at, r.title, r.result, r.minutes, r.moves, r.suits];
    POS.forEach((p, k) => { const c = r.cards[k] || {}; cells.push(c.name, c.n, c.state); });
    cells.push(r.reflection);
    lines.push(cells.map(q).join(','));
  });
  return lines.join('\r\n');
}
async function sendFiles(files) {
  // A phone gets the share sheet (Save to Files, AirDrop, Mail); elsewhere, downloads.
  if (navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ files, title: 'Tarot Spider readings' }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  files.forEach((f) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
}
$('rd-export').onclick = () => {
  const rows = exportRows(game.loadReadings());
  const day = new Date().toISOString().slice(0, 10);
  const json = JSON.stringify({ app: 'tarot-spider', format: 1, exported_at: new Date().toISOString(), positions: POS, readings: rows }, null, 2);
  sendFiles([
    new File([json], `tarot-spider-readings-${day}.json`, { type: 'application/json' }),
    new File([csvOf(rows)], `tarot-spider-readings-${day}.csv`, { type: 'text/csv' }),
  ]);
};
