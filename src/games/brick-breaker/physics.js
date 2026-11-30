// src/games/brick-breaker/physics.js
// Small pure helpers for the ball: no Phaser in here, so they are easy to test.

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// circle (cx, cy, r) against a rectangle. Returns null or { nx, ny, depth } (the push-out direction and distance)
export function circleRect(cx, cy, r, rx, ry, rw, rh) {
  const px = clamp(cx, rx, rx + rw);
  const py = clamp(cy, ry, ry + rh);
  const dx = cx - px;
  const dy = cy - py;
  const d2 = dx * dx + dy * dy;
  if (d2 > r * r) return null;
  if (d2 === 0) {
    // centre is inside the rectangle: leave by the nearest side
    const left = cx - rx;
    const right = rx + rw - cx;
    const top = cy - ry;
    const bottom = ry + rh - cy;
    const m = Math.min(left, right, top, bottom);
    if (m === left) return { nx: -1, ny: 0, depth: r + left };
    if (m === right) return { nx: 1, ny: 0, depth: r + right };
    if (m === top) return { nx: 0, ny: -1, depth: r + top };
    return { nx: 0, ny: 1, depth: r + bottom };
  }
  const d = Math.sqrt(d2);
  return { nx: dx / d, ny: dy / d, depth: r - d };
}

// bounce a velocity off a surface with normal (nx, ny); does nothing if already moving away
export function reflect(vx, vy, nx, ny) {
  const dot = vx * nx + vy * ny;
  if (dot >= 0) return [vx, vy];
  return [vx - 2 * dot * nx, vy - 2 * dot * ny];
}

// where the ball hits the paddle decides the angle: rel is -1 (left edge) to 1 (right edge)
export function paddleBounce(speed, rel) {
  const a = clamp(rel, -1, 1) * (Math.PI / 3);
  return [speed * Math.sin(a), -speed * Math.cos(a)];
}
