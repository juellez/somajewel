// SomaJewel hub for games: sign-in, the shared mood check, and logging
// Interstitials (a somatic practice done in a game, just now).
//
//   import * as hub from '../../assets/games/hub.js';
//   const session = await hub.start({ source: 'tarot-spider' });
//   if (session.logged_in) { … }
//   const check = hub.moodCheck({ session });   // append check.node; read check.mood / check.note
//   await hub.logInterstitial({ mood: check.mood, note: check.note });
//
// Practices are logged only as they happen. If the hub can't be reached, the
// entry waits in this browser and is sent on the next start (the hub accepts
// it up to 48 hours late, still for the day it happened). Each one has its
// own id, so a resend is never counted twice.

const BASE = new URL('../../', import.meta.url); // the SomaJewel app folder
const API = new URL('api.php', BASE).href;
const ICONS = new URL('assets/icons.svg', BASE).href;
const QUEUE_KEY = 'sj_interstitial_queue';

let session = null;
let source = '';

function deviceZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
}

function readQueue() {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') || []; } catch (e) { return []; }
}
function writeQueue(q) {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) { /* storage unavailable */ }
}

function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Asks the hub who's signed in. Also sends anything waiting in the queue. */
export async function start(opts = {}) {
  source = opts.source || source;
  try {
    const here = location.href.split('#')[0];
    const res = await fetch(`${API}?action=session&return=${encodeURIComponent(here)}`, {
      credentials: 'same-origin',
      headers: { 'X-USP-Timezone': deviceZone() },
    });
    session = await res.json();
  } catch (e) {
    session = { logged_in: false, offline: true, moods: [] };
  }
  if (session.logged_in) flush();
  return session;
}

export function current() { return session; }

/** The SomaJewel sign-in page, returning here afterwards. */
export function loginUrl() { return session && session.login_url; }

async function send(item) {
  const res = await fetch(`${API}?action=interstitial`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-USP-Nonce': session.nonce, 'X-USP-Timezone': deviceZone() },
    body: JSON.stringify(item),
  });
  if (res.ok) return { ok: true, ...(await res.json()) };
  // 401/403: signed out or the nonce expired. Keep it for the next start.
  if (res.status === 401 || res.status === 403 || res.status >= 500) return { ok: false, retry: true };
  const data = await res.json().catch(() => ({}));
  return { ok: false, retry: false, error: data.error || 'rejected' }; // e.g. too_late: drop it
}

/** Sends what's waiting. */
export async function flush() {
  if (!session || !session.logged_in) return;
  const left = [];
  for (const item of readQueue()) {
    try {
      const r = await send(item);
      if (!r.ok && r.retry) left.push(item);
    } catch (e) {
      left.push(item);
    }
  }
  writeQueue(left);
}

/**
 * Logs an Interstitial for a practice done just now: { mood, note? }.
 * Signed out: does nothing and returns { ok: false, signedOut: true }.
 */
export async function logInterstitial({ mood, note = '' }) {
  if (!session || !session.logged_in) return { ok: false, signedOut: true };
  const item = { source, id: newId(), at: new Date().toISOString(), mood, note };
  try {
    const r = await send(item);
    if (!r.ok && r.retry) writeQueue([...readQueue(), item]);
    return r;
  } catch (e) {
    writeQueue([...readQueue(), item]); // offline: send on the next start
    return { ok: false, queued: true };
  }
}

/**
 * The shared mood check: the same moods, icons and look as SomaJewel's, with
 * an optional note. Returns { node, mood, note, reset() }. Style it with
 * assets/games/mood-check.css (its colors are CSS variables a game can set).
 */
export function moodCheck({ prompt, notePlaceholder = 'Optional note', onChange } = {}) {
  const moods = (session && session.moods) || [];
  let mood = '';
  const node = document.createElement('div');
  node.className = 'sjm';
  const label = document.createElement('p');
  label.className = 'sjm__prompt';
  label.textContent = prompt || (session && session.mood_prompt) || 'How do you feel now?';
  const pad = document.createElement('div');
  pad.className = 'sjm__moods';
  pad.setAttribute('role', 'radiogroup');
  pad.setAttribute('aria-label', label.textContent);
  for (const m of moods) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sjm__mood';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    b.setAttribute('aria-label', m.label);
    b.innerHTML = `<svg class="sjm__icon" aria-hidden="true" focusable="false"><use href="${ICONS}#i-${m.icon}"></use></svg>`;
    const span = document.createElement('span');
    span.className = 'sjm__label';
    span.textContent = m.label;
    b.append(span);
    b.addEventListener('click', () => {
      mood = mood === m.key ? '' : m.key;
      pad.querySelectorAll('.sjm__mood').forEach((x) => x.setAttribute('aria-checked', String(x === b && mood !== '')));
      if (onChange) onChange(mood);
    });
    pad.append(b);
  }
  const note = document.createElement('textarea');
  note.className = 'sjm__note';
  note.rows = 2;
  note.placeholder = notePlaceholder;
  note.setAttribute('aria-label', notePlaceholder);
  node.append(label, pad, note);
  return {
    node,
    get mood() { return mood; },
    get note() { return note.value.trim(); },
    set note(v) { note.value = v; },
    reset() {
      mood = '';
      note.value = '';
      pad.querySelectorAll('.sjm__mood').forEach((x) => x.setAttribute('aria-checked', 'false'));
    },
  };
}
