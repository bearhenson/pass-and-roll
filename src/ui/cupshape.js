// The shape of the dice cup, shared by the drawing (cups.js) and its stickers (stickers.js), so
// both curve the same way. The cup is a slice of a cone, seen a little from above. Pure maths,
// brought over from Liar's Dice.
//
// A spot on its side is d (0 to 1, from the rim to the base) and a, the angle around the cup
// from the front, in radians (0 faces you, minus is left, a quarter turn is the edge).

// The drawing is 200 wide. r0 and r1 are how wide the cup is at the rim and at the base, from the middle out.
export const SHAPE = { y0: 26, y1: 222, r0: 92, r1: 62, height: 238 };
export const CURVE = 0.19; // how round the rings look: 0 would be straight on, 1 straight down

// The gold bands, as d: near the rim and near the base, so the middle is free for stickers.
export const BANDS = [0.16, 0.88];

// The glossy streak down the left, where the light hits.
export const SHINE = { a: -0.62, wide: 0.2, strength: 0.34 };

export const radius = (d) => SHAPE.r0 + (SHAPE.r1 - SHAPE.r0) * d;

// A spot on the cup to a point on the drawing.
export function toDrawing(d, a) {
  const r = radius(d);
  return { x: 100 + r * Math.sin(a), y: SHAPE.y0 + (SHAPE.y1 - SHAPE.y0) * d + CURVE * r * Math.cos(a) };
}

// And back. A point beside the cup gives the nearest edge.
export function toCup(x, y) {
  const { y0, y1 } = SHAPE;
  let d = (y - y0) / (y1 - y0); let a = 0;
  for (let i = 0; i < 8; i++) {
    const r = radius(Math.min(1, Math.max(0, d)));
    a = Math.asin(Math.min(1, Math.max(-1, (x - 100) / r)));
    d = (y - y0 - CURVE * r * Math.cos(a)) / (y1 - y0);
  }
  return { d, a };
}
