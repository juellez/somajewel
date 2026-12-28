// Run from the repo root: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyze, chanceRange, countedCards, MIN_READINGS } from '../../app/games/tarot-spider/js/analyzer.js';

const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const corr = json('../../app/games/tarot-spider/content/correspondences.json');
const themes = json('../../app/games/tarot-spider/content/themes.json');
const { readings } = json('./fixtures/readings-28.json');

const pick = (list, key) => list.find((x) => x.key === key);

test('chance range: one card in 84 draws is 1–6', () => {
  assert.deepEqual(chanceRange(84, 1 / 22), [1, 6]);
  assert.deepEqual(chanceRange(84, 4 / 22), [11, 20]);
  assert.deepEqual(chanceRange(84, 8 / 22), [25, 36]);
  assert.deepEqual(chanceRange(0, 0.5), [0, 0]);
});

test('chance range holds for many readings (no underflow)', () => {
  const [lo, hi] = chanceRange(30000, 1 / 22);
  assert.ok(lo > 1200 && hi < 1550 && lo < hi, `${lo}–${hi}`);
});

test('28 real readings: totals', () => {
  const a = analyze(readings, corr);
  assert.equal(a.readings, 28);
  assert.equal(a.cards, 84);
  assert.equal(a.enough, true);
});

test('28 real readings: cards outside chance range', () => {
  const a = analyze(readings, corr);
  assert.deepEqual(a.outside.map((x) => [x.key, x.count, x.lo, x.hi, x.state]), [
    ['M8', 10, 1, 6, 'above'], // Strength
    ['M0', 8, 1, 6, 'above'],  // The Fool
  ]);
  assert.equal(pick(a.majors, 'M2').count, 1); // High Priestess: low, but inside 1–6
  assert.equal(pick(a.majors, 'M2').state, 'within');
});

test('28 real readings: elements', () => {
  const a = analyze(readings, corr);
  const got = Object.fromEntries(a.elements.map((e) => [e.key, [e.count, e.lo, e.hi, e.state]]));
  assert.deepEqual(got, {
    fire: [23, 11, 20, 'above'],
    air: [17, 11, 20, 'within'],
    earth: [11, 8, 16, 'within'],
    water: [9, 11, 20, 'below'],
  });
});

test('28 real readings: planets', () => {
  const a = analyze(readings, corr);
  const got = Object.fromEntries(a.planets.map((p) => [p.key, p.count]));
  assert.deepEqual(got, { sun: 3, moon: 1, mercury: 4, venus: 4, mars: 5, jupiter: 2, saturn: 5 });
  a.planets.forEach((p) => { assert.deepEqual([p.lo, p.hi, p.state], [1, 6, 'within'], p.key); });
});

test('28 real readings: sefirot', () => {
  const a = analyze(readings, corr);
  const got = Object.fromEntries(a.sefirot.map((s) => [s.key, [s.count, s.lo, s.hi, s.state]]));
  assert.deepEqual(got, {
    1: [13, 8, 16, 'within'], 2: [22, 11, 20, 'above'], 3: [12, 11, 20, 'within'],
    4: [21, 11, 20, 'above'], 5: [17, 11, 20, 'within'], 6: [19, 25, 36, 'below'],
    7: [17, 14, 24, 'within'], 8: [17, 14, 24, 'within'], 9: [16, 11, 20, 'within'],
    10: [14, 8, 16, 'within'],
  });
});

test('28 real readings: often together', () => {
  const a = analyze(readings, corr);
  assert.deepEqual(a.pairs.slice(0, 3), [
    { cards: ['M0', 'M8'], count: 3 },  // Fool + Strength
    { cards: ['M16', 'M8'], count: 3 }, // Tower + Strength
    { cards: ['M4', 'M8'], count: 3 },  // Emperor + Strength
  ]);
});

test('face-down cards do not count; peeked cards do; old readings stored plain numbers', () => {
  assert.equal(countedCards({ cards: [{ n: 1, state: 'revealed' }, { n: 2, state: 'peeked' }, { n: 3, state: 'hidden' }] }).length, 2);
  assert.deepEqual(countedCards({ cards: [5, 6, 7] }).map((c) => c.n), [5, 6, 7]);
});

test(`themes appear after ${MIN_READINGS} readings`, () => {
  assert.equal(analyze(readings.slice(0, MIN_READINGS - 1), corr).enough, false);
  assert.equal(analyze(readings.slice(0, MIN_READINGS), corr).enough, true);
});

test('period: readings before "since" are left out', () => {
  const a = analyze(readings, corr, { since: '2026-01-08T00:00:00Z' });
  assert.equal(a.readings, 14);
  assert.equal(a.cards, 42);
});

test('court cards (later): element by suit, one sefira by rank', () => {
  const r = { at: '2026-02-01T00:00:00Z', pool: 38, cards: [{ suit: 'C', rank: 13, state: 'revealed' }, { n: 8, state: 'revealed' }, { suit: 'W', rank: 14, state: 'revealed' }] };
  const a = analyze([r], corr, { min: 1 });
  assert.equal(pick(a.elements, 'water').count, 1); // Guardian of Cups
  assert.equal(pick(a.elements, 'fire').count, 2);  // Strength (Leo) + Elder of Wands
  assert.equal(pick(a.sefirot, 3).count, 1);        // Guardian → Binah
  assert.equal(pick(a.sefirot, 2).count, 1);        // Elder → Chokmah
});

test('themes copy covers every element, planet and sefira', () => {
  corr.elements.forEach((e) => ['synopsis', 'high', 'low'].forEach((f) => assert.ok(themes.elements[e][f], `${e}.${f}`)));
  corr.planets.forEach((p) => ['synopsis', 'high', 'low', 'glyph'].forEach((f) => assert.ok(themes.planets[p][f], `${p}.${f}`)));
  corr.sefirot.forEach((s) => ['gloss', 'synopsis', 'high', 'low'].forEach((f) => assert.ok(themes.sefirot[s.n][f], `${s.n}.${f}`)));
});

test('correspondences: 22 majors, each path touches two sefirot; Tiphareth has eight paths', () => {
  assert.equal(corr.majors.length, 22);
  corr.majors.forEach((m) => assert.equal(m.between.length, 2));
  assert.equal(corr.majors.filter((m) => m.between.includes(6)).length, 8);
});

test('28 real readings: where cards land (0–3 is chance for one card in one spot)', () => {
  const a = analyze(readings, corr);
  const places = (k) => pick(a.majors, k).places.map((p) => [p.count, p.lo, p.hi, p.state, p.share]);
  assert.deepEqual(places('M8'), [[4, 0, 3, 'above', 40], [1, 0, 3, 'within', 10], [5, 0, 3, 'above', 50]]); // Strength
  assert.deepEqual(places('M0').map((p) => p[3]), ['within', 'within', 'above']); // The Fool: leads
  assert.equal(pick(a.majors, 'M0').places[2].share, 63);
  assert.deepEqual(places('M20')[1], [4, 0, 3, 'above', 67]); // Judgement: unfolding
});

test('28 real readings: by position', () => {
  const a = analyze(readings, corr);
  assert.deepEqual(a.byPosition[2].cards.map((c) => c.total), [8, 10]); // the Fool 8, Strength 10
  assert.deepEqual(a.byPosition.map((p) => p.cards.map((c) => [c.key, c.count, c.share])), [
    [['M8', 4, 40]],                 // present: Strength
    [['M20', 4, 67]],                // unfolding: Judgement
    [['M0', 5, 63], ['M8', 5, 50]],  // leads: the Fool, Strength
  ]);
});

test('a high share alone does not light a spot', () => {
  const a = analyze(readings, corr);
  const hp = pick(a.majors, 'M2').places.find((p) => p.count === 1); // The High Priestess: seen once
  assert.equal(hp.share, 100);
  assert.equal(hp.state, 'within');
});

test('face-down cards keep their position but do not count there', () => {
  const r = [{ at: '2026-03-01T00:00:00Z', cards: [{ n: 1, state: 'revealed' }, { n: 2, state: 'hidden' }, { n: 3, state: 'peeked' }] }];
  const a = analyze(r, corr, { min: 1 });
  assert.equal(pick(a.majors, 'M3').places[2].count, 1);
  assert.equal(pick(a.majors, 'M2').count, 0);
});
