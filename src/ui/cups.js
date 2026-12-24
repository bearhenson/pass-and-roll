// The dice cup, drawn as SVG so it stays crisp at any size and needs no image files. It's the
// leather cup with gold bands from the Rattle logo, in a color each player picks.
//
// A new color is just a new entry in CUPS. A player's cup is { color, list }: list is its stickers.

import { SHAPE, CURVE, BANDS, SHINE, radius, toDrawing } from './cupshape.js';
import { paintStickers } from './stickers.js';

// shade: left to right across the cup. lip: the rolled edge at the top. inside: the lining, top to bottom.
export const CUPS = {
  plum: { name: 'Plum', shade: ['#3f1636', '#8e3b70', '#b0558c', '#7d3161', '#3f1636'], lip: '#b0558c', inside: ['#12060f', '#3a1531'] },
  red: { name: 'Red', shade: ['#6d090e', '#c01b22', '#ea4147', '#c41c23', '#7a0b11'], lip: '#ee5a5f', inside: ['#1d0305', '#5c0d12'] },
  orange: { name: 'Orange', shade: ['#8a3a00', '#e2701c', '#ff9d52', '#e6741d', '#8f3d00'], lip: '#ffb479', inside: ['#260f00', '#743200'] },
  green: { name: 'Green', shade: ['#0a4a24', '#15864a', '#3bbd72', '#188c4d', '#0b5229'], lip: '#62d391', inside: ['#03170b', '#0c4022'] },
  teal: { name: 'Teal', shade: ['#06584f', '#0fa392', '#3fd9c6', '#11a896', '#076157'], lip: '#74ead9', inside: ['#021d1a', '#074b43'] },
  blue: { name: 'Blue', shade: ['#0b2a7a', '#1c4fd0', '#4a7cff', '#2257db', '#0e2f86'], lip: '#7fa3ff', inside: ['#040d28', '#10295f'] },
  purple: { name: 'Purple', shade: ['#38208f', '#6d4be0', '#9a80ff', '#7350e6', '#3d2399'], lip: '#b7a4ff', inside: ['#100830', '#2f1d74'] },
  pink: { name: 'Pink', shade: ['#8f1c4c', '#e5427f', '#ff82b1', '#e94784', '#981f52'], lip: '#ffa9ca', inside: ['#2a0715', '#741a40'] },
  black: { name: 'Black', shade: ['#0a0a0d', '#25252b', '#50505a', '#2a2a30', '#0c0c10'], lip: '#6b6b77', inside: ['#000000', '#1c1c21'] },
  white: { name: 'White', shade: ['#a39c8e', '#e6e0d3', '#ffffff', '#ece6da', '#aaa395'], lip: '#ffffff', inside: ['#4b443a', '#978e7e'] },
};
// The cup each seat starts with, matching the seat colors in styles.css (--seat-0 to --seat-3).
export const SEAT_CUPS = ['orange', 'purple', 'teal', 'pink'];

const GOLD = ['#8a5a14', '#d9a23a', '#ffe39a', '#e0aa40', '#94621a'];
let uid = 0;
const n1 = (n) => n.toFixed(1);

function gradient(id, shade) {
  const at = [0, 10, 28, 55, 100];
  return `<linearGradient id="${id}">${shade.map((c, i) => `<stop offset="${at[i]}%" stop-color="${c}"/>`).join('')}</linearGradient>`;
}

// A ring around the front of the cup at d.
function ring(d) {
  const r = radius(d); const { x, y } = toDrawing(d, -Math.PI / 2);
  return `M${n1(x)} ${n1(y)} A${n1(r)} ${n1(r * CURVE)} 0 0 0 ${n1(200 - x)} ${n1(y)}`;
}

// The glossy streak, built from a few see-through strips so its edges are soft.
function shine() {
  const strips = 6;
  return Array.from({ length: strips }, (_, i) => {
    const w = SHINE.wide * (1 - i / strips);
    const p = [[0.06, -w], [0.06, w], [0.97, w], [0.97, -w]].map(([d, a]) => toDrawing(d, SHINE.a + a));
    return `<path d="M${p.map((q) => `${n1(q.x)} ${n1(q.y)}`).join(' L')} Z" fill="#fff" opacity="${(SHINE.strength / strips).toFixed(3)}"/>`;
  }).join('');
}

export function cupSVG(color) {
  const c = CUPS[color] ?? CUPS.plum;
  const id = `cup${++uid}`;
  const { y0, r0, height } = SHAPE;
  const ry = r0 * CURVE;
  const side = `M${100 - r0} ${y0} L${ring(1).slice(1)} L${100 + r0} ${y0} Z`;
  const band = (d) => `
    <path d="${ring(d + 0.02)}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="13"/>
    <path d="${ring(d)}" fill="none" stroke="url(#${id}g)" stroke-width="12"/>
    <path d="${ring(d - 0.017)}" fill="none" stroke="#5a3200" stroke-opacity=".6" stroke-width="1.3" stroke-dasharray="5 4"/>
    <path d="${ring(d + 0.017)}" fill="none" stroke="#5a3200" stroke-opacity=".6" stroke-width="1.3" stroke-dasharray="5 4"/>`;
  return `<svg class="cup-svg" viewBox="0 0 200 ${height}" aria-hidden="true"><defs>
      ${gradient(`${id}b`, c.shade)}${gradient(`${id}g`, GOLD)}
      <linearGradient id="${id}v" x2="0" y2="1"><stop offset="35%" stop-opacity="0"/><stop offset="100%" stop-opacity=".32"/></linearGradient>
      <linearGradient id="${id}i" x2="0" y2="1"><stop offset="0%" stop-color="${c.inside[0]}"/><stop offset="100%" stop-color="${c.inside[1]}"/></linearGradient>
    </defs>
    <path d="${side}" fill="url(#${id}b)"/><path d="${side}" fill="url(#${id}v)"/>
    ${BANDS.map(band).join('')}${shine()}
    <path d="${ring(0.04)}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="7"/>
    <ellipse cx="100" cy="${y0}" rx="${r0}" ry="${n1(ry)}" fill="url(#${id}i)"/>
    <ellipse cx="100" cy="${y0}" rx="${r0}" ry="${n1(ry)}" fill="none" stroke="url(#${id}b)" stroke-width="8"/>
    <ellipse cx="100" cy="${y0 - 1.5}" rx="${r0}" ry="${n1(ry)}" fill="none" stroke="${c.lip}" stroke-width="2.4" opacity=".85"/>
  </svg>`;
}

// The cup with its stickers wrapped around it. wide: how many dots across the stickers are
// painted, so a small cup is quick to draw. Call paintCup once it's on the page.
export function cupHTML(cup, wide = 360) {
  return `<span class="cup-art">${cupSVG(cup.color)}${cup.list.length ? `<canvas class="cup-stickers" data-wide="${wide}"></canvas>` : ''}</span>`;
}
export function paintCup(root, list, wide) {
  for (const c of root.querySelectorAll('.cup-stickers')) paintStickers(c, list, wide ?? Number(c.dataset.wide));
}
