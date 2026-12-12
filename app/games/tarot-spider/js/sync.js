// Signed in with SomaJewel: your stats, settings and readings are saved on
// the server and follow you to any device. Signed out: they stay in this
// browser, as before.
//
// The first time you sign in, what this browser has is saved (so your stats
// carry over). After that the server's copy wins: anything played while
// signed out stays in that browser only. The game in progress is never synced.
import * as hub from '../../../assets/games/hub.js';
import * as game from './game.js';

const API = new URL('../api.php', import.meta.url).href;
let session = { logged_in: false };
let timer = null;

const snapshot = () => ({ stats: game.stats, settings: game.settings, readings: game.loadReadings() });

async function api(method, body) {
  const res = await fetch(API, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(session.nonce ? { 'X-USP-Nonce': session.nonce } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

/** Saves to the server a moment after the last change. */
function schedule() {
  if (!session.logged_in) return;
  clearTimeout(timer);
  timer = setTimeout(() => { api('POST', { data: snapshot() }).catch(() => { /* next change retries */ }); }, 1500);
}

/** Signs in (if you are) and brings the server's copy in. Never waits more than a few seconds. */
export async function start() {
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 4000));
  const work = (async () => {
    session = await hub.start({ source: 'tarot-spider' });
    if (!session.logged_in) return session;
    const { data } = await api('GET');
    if (!data) {
      await api('POST', { data: snapshot() }); // first sign-in: this browser's stats carry over
    } else {
      game.adoptSaved(data);
    }
    return session;
  })().catch(() => session);
  await Promise.race([work, timeout]);
  game.onSave(schedule);
  return session;
}

export function current() { return session; }
