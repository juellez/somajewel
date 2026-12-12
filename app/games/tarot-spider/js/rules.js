// Pure Spider rules. No DOM here, so it can be tested in Node.

// Cards from index i to the end of a column can move together if they are
// all face up, one suit, and count down by one.
export function isRun(col, i) {
  if (i < 0 || i >= col.length || !col[i].up) return false;
  for (let k = i; k < col.length - 1; k++) {
    const a = col[k], b = col[k + 1];
    if (!b.up || a.s !== b.s || a.r !== b.r + 1) return false;
  }
  return true;
}

export function canDrop(cols, lead, to) {
  const col = cols[to];
  if (col.length === 0) return true;
  const top = col[col.length - 1];
  return top.up && top.r === lead.r + 1;
}

// Where a run could go, best first: same-suit join, then any rank match, then the first empty column.
export function destinations(cols, from, i) {
  if (!isRun(cols[from], i)) return [];
  const lead = cols[from][i];
  const same = [], other = [];
  let empty = -1;
  cols.forEach((col, to) => {
    if (to === from) return;
    if (col.length === 0) { if (empty < 0 && i > 0) empty = to; return; }
    if (canDrop(cols, lead, to)) (col[col.length - 1].s === lead.s ? same : other).push(to);
  });
  return empty >= 0 ? [...same, ...other, empty] : [...same, ...other];
}

// A move that actually changes something worth doing (used for hints and "no moves left").
export function usefulMoves(cols) {
  const out = [];
  cols.forEach((col, from) => {
    for (let i = 0; i < col.length; i++) {
      if (!isRun(col, i)) continue;
      const lead = col[i];
      const parent = i > 0 ? col[i - 1] : null;
      for (const to of destinations(cols, from, i)) {
        const dest = cols[to];
        const destTop = dest[dest.length - 1];
        const sameSuitDest = destTop && destTop.s === lead.s;
        const parentLinked = parent && parent.up && parent.r === lead.r + 1;
        let score = 0;
        if (parent && !parent.up) score = 3;               // reveals a hidden card
        else if (!parent && dest.length) score = 2;         // empties a column
        else if (sameSuitDest && !(parentLinked && parent.s === lead.s)) score = 2; // builds a suit run
        else if (!parentLinked && dest.length) score = 1;   // frees a card
        if (score > 0) out.push({ from, i, to, score });
      }
    }
  });
  return out.sort((a, b) => b.score - a.score);
}

// A complete Elder-to-Ace run of one suit at the bottom of a column.
export function completedRunAt(col) {
  if (col.length < 14) return false;
  const start = col.length - 14;
  if (col[start].r !== 14) return false;
  return isRun(col, start);
}
