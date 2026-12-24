// Whose cup is whose. Pure: the app does the saving.
//
// Saved cups are { id: { color, list, name, used } }. A player points at one with `cup: id`; a player
// without one gets a plain cup in their seat's color. Once a game has been played with a cup it
// belongs to that name, so when Mom comes back next week she gets her own cup, whichever row
// she's typed into. A cup nobody has played with yet just stays with its row.

import { CUPS, SEAT_CUPS } from './cups.js';
import { cleanStickers } from './stickers.js';

export const ROOM = 2_000_000; // characters. Leaves space for the game and records: phones allow about 2.5 million
const NOTHING = [];

export const nameKey = (name) => String(name ?? '').trim().toLowerCase();
const realName = (name) => { const k = nameKey(name); return k && !/^player \d+$/.test(k) ? k : null; };

export function cleanCups(saved) {
  const out = {};
  for (const [id, c] of Object.entries(saved && typeof saved === 'object' ? saved : {})) {
    if (!c || !Object.hasOwn(CUPS, c.color)) continue;
    out[id] = { color: c.color, list: cleanStickers(c.list), name: typeof c.name === 'string' ? c.name : null, used: Number(c.used) || 0 };
  }
  return out;
}

// Give each player the cup saved under their name, and take away one that belongs to somebody else
// (the row was renamed). Returns new players.
export function settleCups(cups, players) {
  const kept = players.map((p) => {
    const c = cups[p.cup];
    return c && (!c.name || c.name === nameKey(p.name)) ? p.cup : null;
  }).map((id, i, all) => (all.indexOf(id) === i ? id : null)); // never two players on one cup
  return players.map((p, i) => {
    const key = realName(p.name);
    kept[i] ??= (key && Object.keys(cups).find((id) => cups[id].name === key && !kept.includes(id))) || null;
    return { ...p, cup: kept[i] };
  });
}

// A game is starting: these cups now belong to these names. An older cup under the same name goes.
export function nameCups(cups, players, now = 0) {
  const out = { ...cups };
  const mine = new Set(players.map((p) => p.cup));
  for (const p of players) {
    const key = realName(p.name);
    if (!key || !out[p.cup]) continue;
    for (const id of Object.keys(out)) if (out[id].name === key && !mine.has(id)) delete out[id];
    out[p.cup] = { ...out[p.cup], name: key, used: now };
  }
  return out;
}

// Forget cups nobody can get back to and, if they no longer fit, the ones unused for longest.
// Null if the cups in use don't fit by themselves.
export function trimCups(cups, inUse, room = ROOM) {
  const out = Object.fromEntries(Object.entries(cups).filter(([id, c]) => c.name || inUse.includes(id)));
  const spare = Object.keys(out).filter((id) => !inUse.includes(id)).sort((a, b) => out[a].used - out[b].used);
  while (JSON.stringify(out).length > room) {
    if (!spare.length) return null;
    delete out[spare.shift()];
  }
  return out;
}

// The cup to draw for each player. Plain cups take their seat's color, or the next one nobody
// has, so everyone's cup looks different. `color` on a player is one already settled on.
export function cupsFor(cups, players) {
  const colors = players.map((p) => cups[p.cup]?.color ?? p.color ?? null);
  players.forEach((_, i) => {
    colors[i] ??= [...SEAT_CUPS.slice(i), ...SEAT_CUPS.slice(0, i), 'blue', 'green', 'red'].find((c) => !colors.includes(c));
  });
  return players.map((p, i) => ({ color: colors[i], list: cups[p.cup]?.list ?? NOTHING }));
}
