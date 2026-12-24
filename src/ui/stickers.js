// Stickers on a player's cup (brought over from Liar's Dice): an emoji, a photo, or a sticker from the phone's own keyboard.
// Each one becomes a small picture with a white edge, kept on this device and never sent anywhere.
//
// A sticker is { src, x, y, size, turn }: src is a picture as a data: URL. x (-1 to 1) goes left to
// right across the front of the cup, y (0 to 1) goes top to bottom, size is how
// wide it is in cup units (the cup is 200 wide), and turn is in degrees.

import { SHAPE, CURVE, SHINE, radius, toDrawing, toCup } from './cupshape.js';

export const MAX_STICKERS = 5;
export const SIZE = { min: 34, max: 112, start: 78, step: 10 };
export const TURN = 15;
const EDGE = { x: 0.88, top: 0.24, bottom: 0.86 }; // keeps the middle of a sticker on the cup

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const number = (n, fallback) => (Number.isFinite(n) ? n : fallback);

// Tidy one sticker, so moving or resizing can't lose it off the cup. Null if it isn't a picture.
export function cleanSticker(s) {
  if (!s || typeof s.src !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s.src)) return null;
  return {
    src: s.src,
    x: clamp(number(s.x, 0), -EDGE.x, EDGE.x),
    y: clamp(number(s.y, 0.55), EDGE.top, EDGE.bottom),
    size: clamp(number(s.size, SIZE.start), SIZE.min, SIZE.max),
    turn: ((number(s.turn, 0) % 360) + 360) % 360,
  };
}

// Stickers from storage, checked so a damaged save can't break the cup.
export function cleanStickers(list) {
  return (Array.isArray(list) ? list : []).map(cleanSticker).filter(Boolean).slice(0, MAX_STICKERS);
}

// Where the middle of a sticker is on the cup: d and a (see cupshape.js).
export const placeSticker = (s) => ({ d: s.y, a: Math.asin(s.x) });

// The other way round, for dragging: a point on the drawing to a sticker's x and y.
export function stickerAt(px, py) {
  const { d, a } = toCup(px, py);
  return { x: clamp(Math.sin(a), -EDGE.x, EDGE.x), y: clamp(d, EDGE.top, EDGE.bottom) };
}

// A circle drawn around a sticker, wrapped around the cup like the sticker is.
export function stickerRing(s, r) {
  const p = placeSticker(s);
  const tall = SHAPE.y1 - SHAPE.y0;
  return Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * Math.PI * 2;
    const d = clamp(p.d + (r * Math.sin(t)) / tall, 0, 1);
    return toDrawing(d, clamp(p.a + (r * Math.cos(t)) / radius(d), -1.55, 1.55));
  });
}

// The first emoji in some text, whole (👨‍👩‍👧 and 🏳️‍🌈 are several characters), or null.
export function firstEmoji(text) {
  const parts = typeof Intl !== 'undefined' && Intl.Segmenter
    ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((p) => p.segment)
    : [text.trim()];
  return parts.find((p) => /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|^[0-9#*]\uFE0F?\u20E3$/u.test(p)) ?? null;
}

// ---------- wrapping them around the cup (browser only) ----------
const loaded = new Map(); // src to its pixels, or a promise of them

function pixels(src) {
  if (!loaded.has(src)) {
    const img = new Image();
    img.src = src;
    loaded.set(src, img.decode().then(() => {
      const [c, ctx] = canvas(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, 0, 0);
      loaded.set(src, ctx.getImageData(0, 0, c.width, c.height));
    }, () => loaded.set(src, null)));
  }
  return loaded.get(src);
}

// Paint every sticker onto a see-through canvas that sits over the cup. Straight away once the
// pictures have been read. wide: dots across; fewer is quicker, so dragging keeps up.
export function paintStickers(c, list, wide) {
  if (c.width !== wide || !c.stickers) { c.width = wide; c.height = Math.round((wide * SHAPE.height) / 200); }
  c.stickers = list;
  const waiting = list.map((s) => pixels(s.src)).filter((p) => p instanceof Promise);
  if (!waiting.length) { wrap(c, list); return; }
  Promise.all(waiting).then(() => { if (c.stickers === list) wrap(c, list); });
}

// For every dot of the drawing: which spot on the cup is it, and what part of the sticker is there?
function wrap(c, list) {
  const ctx = c.getContext('2d');
  const out = ctx.createImageData(c.width, c.height);
  const to = out.data; const k = c.width / 200;
  const { y0, y1, r0, r1 } = SHAPE; const tall = y1 - y0;
  for (const s of list) {
    const pic = loaded.get(s.src);
    if (!pic?.data) continue;
    const { data: from, width: pw, height: ph } = pic;
    const p = placeSticker(s);
    const edge = stickerRing(s, s.size * 0.72);
    const x0 = Math.max(0, Math.floor(Math.min(...edge.map((q) => q.x)) * k) - 1);
    const xEnd = Math.min(c.width, Math.ceil(Math.max(...edge.map((q) => q.x)) * k) + 1);
    const top = Math.max(0, Math.floor(Math.min(...edge.map((q) => q.y)) * k) - 1);
    const yEnd = Math.min(c.height, Math.ceil(Math.max(...edge.map((q) => q.y)) * k) + 1);
    const cos = Math.cos((s.turn * Math.PI) / 180); const sin = Math.sin((s.turn * Math.PI) / 180);
    const zoom = Math.max(pw, ph) / s.size;
    for (let py = top; py < yEnd; py++) {
      for (let px = x0; px < xEnd; px++) {
        const x = (px + 0.5) / k - 100; const y = (py + 0.5) / k - y0;
        let d = y / tall; let r = r0; let across = 0; let front = 1;
        for (let i = 0; i < 3; i++) {
          r = r0 + (r1 - r0) * d; across = x / r;
          front = Math.sqrt(Math.max(0, 1 - across * across));
          d = (y - CURVE * r * front) / tall;
        }
        if (d < 0.05 || d > 0.96 || across <= -1 || across >= 1) continue;
        const a = Math.asin(across);
        const sx = r * (a - p.a); const sy = (d - p.d) * tall;
        const u = (cos * sx + sin * sy) * zoom + pw / 2 - 0.5;
        const v = (cos * sy - sin * sx) * zoom + ph / 2 - 0.5;
        const u0 = Math.floor(u); const v0 = Math.floor(v);
        if (u0 < -1 || v0 < -1 || u0 >= pw || v0 >= ph) continue;
        // Blend the four nearest dots of the picture.
        let R = 0, G = 0, B = 0, A = 0;
        for (let j = 0; j < 4; j++) {
          const ix = u0 + (j & 1); const iy = v0 + (j >> 1);
          if (ix < 0 || iy < 0 || ix >= pw || iy >= ph) continue;
          const at = (iy * pw + ix) * 4;
          const w = (j & 1 ? u - u0 : 1 - u + u0) * (j >> 1 ? v - v0 : 1 - v + v0) * (from[at + 3] / 255);
          R += from[at] * w; G += from[at + 1] * w; B += from[at + 2] * w; A += w;
        }
        if (A < 0.004) continue;
        R /= A; G /= A; B /= A;
        A *= Math.min(1, (1 - Math.abs(across)) * r * k); // smooth where the cup ends
        // The same light as the cup: darker as it turns away, and towards the table.
        let shade = 0.5 + 0.5 * Math.cos((a + 0.45) * 0.86);
        shade = Math.min(1, shade * 1.03) * (1 - 0.2 * Math.max(0, d - 0.35));
        const gloss = SHINE.strength * Math.max(0, 1 - Math.abs(a - SHINE.a) / SHINE.wide) * 0.8;
        const lit = shade * (1 - gloss); const add = 255 * gloss;
        const o = (py * c.width + px) * 4;
        const under = (to[o + 3] / 255) * (1 - A); const all = A + under;
        to[o] = ((R * lit + add) * A + to[o] * under) / all;
        to[o + 1] = ((G * lit + add) * A + to[o + 1] * under) / all;
        to[o + 2] = ((B * lit + add) * A + to[o + 2] * under) / all;
        to[o + 3] = all * 255;
      }
    }
  }
  ctx.putImageData(out, 0, 0);
}

// ---------- making the picture (browser only) ----------
const PICTURE = 216; // sharp on the largest cup, small enough to save for a whole family
const RIM = 7; // the white edge

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

// The box around everything that isn't see-through, and whether there is anything see-through.
function inked(c, ctx) {
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, clear = 0;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3] < 16) { clear++; continue; }
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, cutout: clear > c.width * c.height * 0.02 };
}

function finish(source, w, h) {
  const box0 = Math.min(1, 512 / Math.max(w, h));
  const [a, actx] = canvas(w * box0, h * box0);
  actx.drawImage(source, 0, 0, a.width, a.height);
  const box = inked(a, actx);
  if (!box) return null; // nothing to see
  const k = (PICTURE - RIM * 2) / Math.max(box.w, box.h);
  const bw = box.w * k; const bh = box.h * k;
  // The picture alone, trimmed. Photos get rounded corners; cut-outs keep their shape.
  const [pic, p] = canvas(bw + RIM * 2, bh + RIM * 2);
  if (!box.cutout) { p.beginPath(); p.roundRect ? p.roundRect(RIM, RIM, bw, bh, 20) : p.rect(RIM, RIM, bw, bh); p.clip(); }
  p.drawImage(a, box.x, box.y, box.w, box.h, RIM, RIM, bw, bh);
  // Its shape in white, nudged all the way around, makes the edge.
  const [shape, s] = canvas(pic.width, pic.height);
  s.drawImage(pic, 0, 0);
  s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, shape.width, shape.height);
  const [out, o] = canvas(pic.width, pic.height);
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    o.drawImage(shape, Math.cos(t) * (RIM - 1), Math.sin(t) * (RIM - 1));
  }
  o.drawImage(pic, 0, 0);
  return out.toDataURL('image/png');
}

export function emojiPicture(emoji) {
  const [c, ctx] = canvas(420, 420);
  ctx.font = '256px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 210, 210);
  return finish(c, 420, 420);
}

// url: a blob: or data: picture already on this device. Resolves to null if it can't be read.
export async function picturePicture(url) {
  const img = new Image();
  img.src = url;
  try { await img.decode(); return finish(img, img.naturalWidth || PICTURE, img.naturalHeight || PICTURE); } catch { return null; }
}

export async function filePicture(file) {
  const url = URL.createObjectURL(file);
  try { return await picturePicture(url); } finally { URL.revokeObjectURL(url); }
}
