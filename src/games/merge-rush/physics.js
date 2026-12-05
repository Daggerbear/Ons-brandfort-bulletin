// src/games/merge-rush/physics.js
// A small circle physics world, written for this game so it is light and easy to test.
// No Phaser in here. Same-tier circles that touch are not pushed apart, they merge.
import { TIERS } from "./tiers";

export const GRAVITY = 1900;
const SUBSTEPS = 4;
const ITERATIONS = 3;
const E = 0.12; // bounciness
const FRICTION = 0.04;

let nextId = 1;
export function makeBall(tier, x, y, vx = 0, vy = 0) {
  const r = TIERS[tier - 1].r;
  return { id: nextId++, tier, r, m: r * r, x, y, vx, vy, age: 0, touch: false };
}

// world = { balls: [], box: { l, r, floor } }.  onMerge(a, b) returns the new ball (or null if both just vanish).
export function stepWorld(world, dt, onMerge) {
  const { balls, box } = world;
  const sdt = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    for (const b of balls) {
      b.vy += GRAVITY * sdt;
      b.x += b.vx * sdt;
      b.y += b.vy * sdt;
      b.touch = false;
    }
    const merges = [];
    for (let it = 0; it < ITERATIONS; it++) {
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i];
        for (let j = i + 1; j < balls.length; j++) {
          const b = balls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const min = a.r + b.r;
          if (dx * dx + dy * dy >= min * min) continue;
          if (a.tier === b.tier) {
            if (it === 0 && !a.merging && !b.merging) {
              a.merging = b.merging = true;
              merges.push([a, b]);
            }
            continue;
          }
          const d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
          const nx = dx / d;
          const ny = dy / d;
          const ia = 1 / a.m;
          const ib = 1 / b.m;
          const push = ((min - d) * 0.8) / (ia + ib);
          a.x -= nx * push * ia;
          a.y -= ny * push * ia;
          b.x += nx * push * ib;
          b.y += ny * push * ib;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const j2 = (-(1 + E) * vn) / (ia + ib);
            a.vx -= j2 * nx * ia;
            a.vy -= j2 * ny * ia;
            b.vx += j2 * nx * ib;
            b.vy += j2 * ny * ib;
            const tx = -ny;
            const ty = nx;
            const vt = rvx * tx + rvy * ty;
            const jt = (-vt * FRICTION) / (ia + ib);
            a.vx -= jt * tx * ia;
            a.vy -= jt * ty * ia;
            b.vx += jt * tx * ib;
            b.vy += jt * ty * ib;
          }
          a.touch = b.touch = true;
        }
      }
      for (const b of balls) {
        if (b.x < box.l + b.r) {
          b.x = box.l + b.r;
          if (b.vx < 0) b.vx *= -E;
          b.touch = true;
        } else if (b.x > box.r - b.r) {
          b.x = box.r - b.r;
          if (b.vx > 0) b.vx *= -E;
          b.touch = true;
        }
        if (b.y > box.floor - b.r) {
          b.y = box.floor - b.r;
          if (b.vy > 0) b.vy *= -E;
          b.vx *= 0.97;
          b.touch = true;
        }
      }
    }
    // balls that are resting on something stop completely, so piles do not jitter
    for (const b of balls) {
      if (b.touch && b.vx * b.vx + b.vy * b.vy < 144) b.vx = b.vy = 0;
    }
    for (const [a, b] of merges) {
      const nb = onMerge(a, b);
      world.balls = world.balls.filter((x) => x !== a && x !== b);
      if (nb) world.balls.push(nb);
    }
    if (merges.length) world.balls = world.balls.slice();
  }
  for (const b of world.balls) b.age += dt;
}
