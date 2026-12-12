// Dice physics for the roll animation. Pure math: no DOM, so it can be tested in Node.
//
// The engine decides what the dice show; this file only works out a believable path for
// them to get there. It throws the dice across a tray, lets them bounce off the walls,
// the floor and each other, and tumbles them as they roll. Over the course of the throw it
// quietly steers each die's spin so that it comes to rest with the rolled number on top.
//
// Coordinates: x to the right, y towards the player (down the screen), z up off the table.

// ---------- quaternions [w, x, y, z] ----------
export const qMul = (a, b) => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
export const qConj = (q) => [q[0], -q[1], -q[2], -q[3]];
export const qNorm = (q) => { const n = Math.hypot(...q) || 1; return q.map((v) => v / n); };
export const qAxis = (ax, ay, az, angle) => {
  const n = Math.hypot(ax, ay, az);
  if (!n || !angle) return [1, 0, 0, 0];
  const s = Math.sin(angle / 2) / n;
  return [Math.cos(angle / 2), ax * s, ay * s, az * s];
};
export const Q_IDENTITY = [1, 0, 0, 0];

export function qSlerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  let bb = b;
  if (d < 0) { d = -d; bb = b.map((v) => -v); }
  if (d > 0.9995) return qNorm(a.map((v, i) => v + (bb[i] - v) * t));
  const th = Math.acos(d);
  const s = Math.sin(th);
  const wa = Math.sin((1 - t) * th) / s;
  const wb = Math.sin(t * th) / s;
  return a.map((v, i) => v * wa + bb[i] * wb);
}

// Rotation matrix as rows.
export function qMatrix([w, x, y, z]) {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
}

export function qRotate(q, v) {
  const m = qMatrix(q);
  return m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
}

// ---------- the die's faces ----------
// Opposite faces add up to 7. FACE_ROT[v] turns the "up" face (0,0,1) to face v's direction.
const H = Math.PI / 2;
export const FACE_ROT = {
  1: Q_IDENTITY,
  6: qAxis(0, 1, 0, Math.PI),
  2: qAxis(0, 1, 0, H),
  5: qAxis(0, 1, 0, -H),
  3: qAxis(1, 0, 0, -H),
  4: qAxis(1, 0, 0, H),
};
export const FACE_NORMAL = Object.fromEntries(
  Object.entries(FACE_ROT).map(([v, q]) => [v, qRotate(q, [0, 0, 1])]),
);

// The orientation that shows `value` on top, turned by `yaw` radians on the table.
export function restingOrientation(value, yaw = 0) {
  return qMul(qAxis(0, 0, 1, yaw), qConj(FACE_ROT[value]));
}

// Which face is on top for an orientation (used by tests).
export function topFace(q) {
  let best = 1; let bestZ = -2;
  for (const v of [1, 2, 3, 4, 5, 6]) {
    const z = qRotate(q, FACE_NORMAL[v])[2];
    if (z > bestZ) { bestZ = z; best = v; }
  }
  return best;
}

const smooth = (t) => t * t * (3 - 2 * t);

/**
 * Work out a throw.
 * dice: [{ value, from: { x, y, q } }] for the dice being thrown (held dice are not included).
 * tray: { width, height, inset } of the area they can roll in. size: the die's edge length.
 * power: how hard to throw (1 is a normal throw; a fast flick is up to about 1.45).
 * Returns { frames, hits, duration }: frames[f][i] = { x, y, z, q } at 60 frames a second,
 * and hits = [{ t, strength }] for clack sounds.
 */
export function simulateThrow({ dice, tray, size, power = 1, rng = Math.random }) {
  const dt = 1 / 240;
  const fps = 60;
  const stepsPerFrame = 4;
  const r = size * 0.62; // collision radius: between the cube's half-width and half-diagonal
  const pad = tray.inset ?? 0; // e.g. the tray's wooden rim
  const minX = pad + r; const maxX = tray.width - pad - r;
  // The far wall needs extra room: seen at an angle, a die's sides stick up above it.
  const minY = pad + r + size * 0.35; const maxY = tray.height - pad - r;
  const g = 5200;
  const n = dice.length;
  const scale = Math.max(0.7, Math.min(1.4, tray.height / 260));

  // Launch from the player's side of the tray, fanned out.
  const bodies = dice.map((d, i) => {
    const lane = (i + 0.5) / n;
    const x = tray.width * (0.2 + 0.6 * lane) + (rng() - 0.5) * size * 0.6;
    const y = maxY - rng() * size * 0.4;
    // Every die gets its own throw: speed, height, spin axis and spin rate all differ,
    // so they tumble at independent rates and show their sides on the way.
    const speed = (600 + rng() * 550) * scale * power;
    const angle = -Math.PI / 2 + (rng() - 0.5) * 0.9 + (lane - 0.5) * 0.5;
    const spinRate = 14 + rng() * 22; // radians a second
    const axis = qRotate(qAxis(rng() - 0.5, rng() - 0.5, rng() - 0.5, rng() * 6.28), [1, 0.4, 0.2]);
    const n0 = Math.hypot(...axis);
    return {
      x, y, z: size * (0.8 + rng() * 1.0),
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, vz: 650 + rng() * 650,
      q: d.from?.q ?? Q_IDENTITY,
      spin: axis.map((a) => (a / n0) * spinRate),
      grip: 0.75 + rng() * 0.5, // how quickly the table slows this die
      settled: -1,
    };
  });

  const frames = [];
  const hits = [];
  const record = () => frames.push(bodies.map((b) => ({ x: b.x, y: b.y, z: b.z, q: b.q })));
  const hit = (t, s) => { if (s > 60) hits.push({ t, strength: Math.min(1, s / 900) }); };

  record();
  const maxSteps = Math.round(2.2 / dt);
  let restFor = 0;
  for (let step = 1; step <= maxSteps; step++) {
    const t = step * dt;
    for (const b of bodies) {
      // Height: gravity and bouncing on the table.
      b.vz -= g * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        if (b.vz < -90) { hit(t, -b.vz * 0.7); b.vz = -b.vz * 0.38; } else b.vz = 0;
        // The table grabs the die: it slows and swaps spin for rolling.
        b.vx *= 0.9; b.vy *= 0.9;
        b.spin = b.spin.map((w) => w * 0.62);
      }
      const onTable = b.z === 0 && b.vz === 0;
      const friction = onTable ? 4.2 * b.grip : 0.15;
      const k = Math.max(0, 1 - friction * dt);
      b.vx *= k; b.vy *= k;
      const sp = Math.hypot(b.vx, b.vy);
      if (onTable && sp < 140) { const f = Math.max(0, 1 - 9 * dt); b.vx *= f; b.vy *= f; }
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Walls.
      if (b.x < minX) { b.x = minX; if (b.vx < 0) { hit(t, -b.vx); b.vx = -b.vx * 0.5; } }
      if (b.x > maxX) { b.x = maxX; if (b.vx > 0) { hit(t, b.vx); b.vx = -b.vx * 0.5; } }
      if (b.y < minY) { b.y = minY; if (b.vy < 0) { hit(t, -b.vy); b.vy = -b.vy * 0.4; } }
      if (b.y > maxY) { b.y = maxY; if (b.vy > 0) { hit(t, b.vy); b.vy = -b.vy * 0.4; } }

      // Tumbling: spin in the air, roll along the table.
      if (b.z > 0) {
        const w = Math.hypot(...b.spin);
        b.q = qNorm(qMul(qAxis(...b.spin, w * dt), b.q));
        b.spin = b.spin.map((v) => v * (1 - 0.4 * dt));
      }
      if (sp > 1) {
        const roll = (sp * dt) / (size * 0.5) * 0.85;
        b.q = qNorm(qMul(qAxis(-b.vy, b.vx, 0, roll), b.q));
      }
    }

    // Dice bumping into each other.
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = bodies[i]; const c = bodies[j];
        const dx = c.x - a.x; const dy = c.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const min = r * 2;
        if (dist >= min || Math.abs(a.z - c.z) > size) continue;
        const nx = dx / dist; const ny = dy / dist;
        const push = (min - dist) / 2;
        a.x -= nx * push; a.y -= ny * push;
        c.x += nx * push; c.y += ny * push;
        const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        if (rel < 0) {
          const imp = -(1 + 0.55) * rel / 2;
          a.vx -= imp * nx; a.vy -= imp * ny;
          c.vx += imp * nx; c.vy += imp * ny;
          hit(t, -rel);
        }
      }
    }

    if (step % stepsPerFrame === 0) {
      record();
      // Note when each die comes to rest: each one finishes in its own time.
      bodies.forEach((b) => {
        const moving = b.z > 0 || b.vz !== 0 || Math.hypot(b.vx, b.vy) > 12;
        if (moving) b.settled = -1; else if (b.settled < 0) b.settled = frames.length - 1;
      });
    }
    const still = bodies.every((b) => b.z === 0 && b.vz === 0 && Math.hypot(b.vx, b.vy) < 6);
    restFor = still ? restFor + dt : 0;
    if (t > 0.6 && restFor > 0.05) break;
  }
  if (frames.length * stepsPerFrame * dt < 0.3) record();

  // The dice that came to rest last get the dramatic reveal (see revealSpin): the last
  // two when three or more were thrown, otherwise the last one.
  const last = frames.length - 1;
  const settle = bodies.map((b) => (b.settled < 0 ? last : Math.max(4, b.settled)));
  const order = dice.map((_, i) => i).sort((a, b) => settle[b] - settle[a]);
  const late = order.slice(0, n >= 3 ? 2 : 1);

  // Steer each of the other dice so it lands on its rolled value by the time it stops,
  // blending the correction in over its own flight so it hides inside the tumbling.
  dice.forEach((d, i) => {
    if (late.includes(i)) return;
    const end = settle[i];
    const free = frames[end][i].q;
    const yaw = (rng() - 0.5) * 0.7;
    const target = restingOrientation(d.value, yaw);
    const corr = qMul(target, qConj(free));
    for (let f = 0; f <= last; f++) {
      const s = smooth(Math.min(1, f / end));
      frames[f][i] = { ...frames[f][i], q: f >= end ? target : qNorm(qMul(qSlerp(Q_IDENTITY, corr, s), frames[f][i].q)) };
    }
  });

  return { frames, hits, duration: last / fps, late };
}

/**
 * The reveal for a late die: it hops up spinning like a top, tilted so its sides flash
 * past, slows down, wobbles, and drops onto its number. Returns { q, z } for t from 0 to 1;
 * at t = 1 it shows `value` exactly.
 */
export function revealSpin(from, value, t, { yaw = 0, turns = 3, size = 50 } = {}) {
  const target = restingOrientation(value, yaw);
  const e = 1 - (1 - t) ** 3; // fast start, slow finish
  const spin = qAxis(0, 0, 1, turns * Math.PI * 2 * (1 - e)); // unwinds to 0 at the end
  // Tilt onto an edge while spinning, easing flat at the end with a last little wobble.
  const tilt = 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + (t > 0.85 ? Math.sin((t - 0.85) * 40) * 0.08 * (1 - t) * 6 : 0);
  const lean = qAxis(1, 0.3, 0, tilt);
  const q = t >= 1 ? target : qNorm(qMul(spin, qMul(lean, qSlerp(from, target, smooth(Math.min(1, t * 1.25))))));
  const z = t >= 1 ? 0 : size * 0.9 * Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 0.7;
  return { q, z };
}
