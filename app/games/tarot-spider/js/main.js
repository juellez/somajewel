// Wires everything together.
import * as game from './game.js';
import * as ui from './ui.js';
import * as screens from './screens.js';
import { installBacks } from './art.js';
import * as sync from './sync.js';

const $ = (id) => document.getElementById(id);

// Content files carry the same build tag as this script, so phones don't keep old copies.
const BUILD = new URL(import.meta.url).searchParams.get('v') || '';
async function loadJSON(path, fallback) {
  try { const r = await fetch(BUILD ? `${path}?v=${BUILD}` : path); if (!r.ok) throw new Error(r.status); return await r.json(); }
  catch { return fallback; }
}

function fmt(ms) {
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function updateMeta() {
  const G = game.G;
  $('m-time').textContent = fmt(G ? G.elapsed : 0);
  const n = G ? G.moves : 0;
  $('m-moves').textContent = `${n} move${n === 1 ? '' : 's'}`;
}

async function boot() {
  await sync.start(); // signed in with SomaJewel? then your saved stats and settings come along
  const appName = sync.current().app_name;
  if (appName) { const h = $('btn-home'); h.setAttribute('aria-label', appName); h.title = appName; }
  document.body.dataset.theme = game.settings.theme;
  installBacks();
  const [majors, mantras, tasks, positions, corr, themes] = await Promise.all([
    loadJSON('content/majors.json', []),
    loadJSON('content/mantras.json', []),
    loadJSON('content/tasks.json', []),
    loadJSON('content/positions.json', {}),
    loadJSON('content/correspondences.json', null),
    loadJSON('content/themes.json', null)
  ]);
  screens.setContent({ majors, mantras, tasks, positions, corr, themes });
  ui.init(majors, { openAltar: screens.openAltar, toast: screens.toast, callIt: () => { game.endGame(); screens.openReading('lost'); } });

  game.onChange((evt) => {
    ui.render();
    updateMeta();
    if (evt.type === 'deal-row' && evt.arrived.length) {
      game.G.altarNew = true;
      ui.render();
      const m = majors[evt.arrived[evt.arrived.length - 1]];
      screens.toast(`${m ? m.numeral + ' ' + m.name : 'A major'} arrived`, 'Open', screens.openAltar);
    }
    if (evt.type === 'won') screens.openReading('won', 1100); // kept at once, shown after the last cards settle
  });

  $('btn-menu').onclick = screens.openMenu;
  $('btn-undo').onclick = () => game.undo();
  $('btn-hint').onclick = ui.showHint;

  // play timer + gentle check-in
  let sessionMs = 0;
  setInterval(() => {
    if (document.hidden || !game.G || game.G.status !== 'play') return;
    if (!$('shuffle').hidden || !$('interlude').hidden || !$('reading').hidden || !$('readings').hidden) return; // the clock waits while you look at readings
    game.tick(1000);
    sessionMs += 1000;
    updateMeta();
    const every = game.settings.checkin * 60000;
    if (every && sessionMs % every === 0) screens.checkIn(Math.round(sessionMs / 60000));
  }, 1000);

  // An unfinished reading comes first: the game ended, but you hadn't saved it or let it go.
  if (screens.resumePendingReading()) { /* its Continue leads on to the interlude and a new deal */ }
  else if (game.resume()) { ui.render(); updateMeta(); }
  else screens.openShuffle();
}

boot();
