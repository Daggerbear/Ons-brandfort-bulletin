// src/games/whack-a-mole/moles.js
// Drawing the moles, the bomb, the power-ups and the hammer. All of it is drawn with shapes, no image files.
import { RISE_MS, HIT_MS, SINK_MS } from "./engine";

const PAL = {
  mole: { body: 0x8b5a2b, belly: 0xc9955c },
  helmet: { body: 0x8b5a2b, belly: 0xc9955c },
  fast: { body: 0x3b82f6, belly: 0xa5c8fb },
  golden: { body: 0xfacc15, belly: 0xfef08a },
  boss: { body: 0x6d28d9, belly: 0xc4b5fd },
};

// how far up a creature is, 0 = hidden in the hole, 1 = fully out
export function riseOf(h) {
  if (h.st === "rising") {
    const x = Math.min(1, h.t / RISE_MS);
    return 1 - (1 - x) * (1 - x);
  }
  if (h.st === "up") return 1;
  if (h.st === "hit") return h.t < 150 ? 1 : Math.max(0, 1 - (h.t - 150) / (HIT_MS - 150));
  return Math.max(0, 1 - h.t / SINK_MS); // sinking
}

const star = (g, x, y, r, color, alpha = 1) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.46 : r;
    pts.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr });
  }
  g.fillStyle(color, alpha);
  g.fillPoints(pts, true);
};

function drawBomb(g, cx, cy, s, h, now) {
  const urgent = h.st === "up" && h.up - h.t < 450;
  const jitter = urgent ? Math.sin(now / 25) * 2.5 : 0;
  const x = cx + jitter;
  g.fillStyle(0xef4444, urgent ? 0.18 + 0.12 * Math.sin(now / 60) : 0.08);
  g.fillCircle(x, cy, 58 * s);
  g.fillStyle(0x1f2937, 1);
  g.fillCircle(x, cy, 38 * s);
  g.fillStyle(0x374151, 1);
  g.fillCircle(x - 10 * s, cy - 10 * s, 14 * s);
  g.fillStyle(0xffffff, 0.35);
  g.fillCircle(x - 14 * s, cy - 14 * s, 6 * s);
  g.fillStyle(0x4b5563, 1);
  g.fillRect(x - 9 * s, cy - 48 * s, 18 * s, 14 * s);
  g.lineStyle(4, 0xd6b27a, 1);
  g.lineBetween(x, cy - 48 * s, x + 12 * s, cy - 62 * s);
  const flick = 0.6 + 0.4 * Math.sin(now / 55);
  g.fillStyle(0xfb923c, 1);
  g.fillCircle(x + 13 * s, cy - 64 * s, 7 * s * flick);
  g.fillStyle(0xfde047, 1);
  g.fillCircle(x + 13 * s, cy - 64 * s, 3.5 * s * flick);
  // a skull-ish warning face
  g.fillStyle(0xf87171, 0.95);
  g.fillCircle(x - 11 * s, cy + 4 * s, 5 * s);
  g.fillCircle(x + 11 * s, cy + 4 * s, 5 * s);
  g.fillRect(x - 10 * s, cy + 18 * s, 20 * s, 4 * s);
}

function drawItem(g, cx, cy, s, kind, now) {
  const bob = Math.sin(now / 160) * 3;
  const y = cy + bob;
  if (kind === "star") {
    g.fillStyle(0xfde047, 0.2);
    g.fillCircle(cx, y, 56 * s);
    star(g, cx, y, 40 * s, 0xfacc15);
    star(g, cx - 3, y - 3, 22 * s, 0xfef9c3, 0.9);
  } else if (kind === "clock") {
    g.fillStyle(0x22d3ee, 0.2);
    g.fillCircle(cx, y, 56 * s);
    g.fillStyle(0x0e7490, 1);
    g.fillCircle(cx, y, 36 * s);
    g.fillStyle(0xe0f2fe, 1);
    g.fillCircle(cx, y, 30 * s);
    g.lineStyle(5, 0x0e7490, 1);
    g.lineBetween(cx, y, cx, y - 20 * s);
    g.lineBetween(cx, y, cx + 14 * s, y + 6 * s);
  } else {
    g.fillStyle(0xfb923c, 0.2);
    g.fillCircle(cx, y, 56 * s);
    g.fillStyle(0xa16207, 1);
    g.fillRoundedRect(cx - 6 * s, y - 6 * s, 12 * s, 44 * s, 4);
    g.fillStyle(0x9ca3af, 1);
    g.fillRoundedRect(cx - 32 * s, y - 34 * s, 64 * s, 32 * s, 6);
    g.fillStyle(0xf9fafb, 0.7);
    g.fillRoundedRect(cx - 28 * s, y - 31 * s, 56 * s, 8 * s, 4);
  }
}

// one creature coming out of the hole whose line is at y = hy. h is the engine's hole entry.
export function drawCreature(g, cx, hy, h, now) {
  const r = riseOf(h);
  if (r <= 0.01) return;
  const boss = h.kind === "boss";
  const s = boss ? 1.4 : 1;
  const stunned = h.st === "hit";
  const squash = stunned && h.t < 150 ? 0.86 : 1;
  const headY = hy + 50 * s - r * 100 * s;

  if (h.kind === "bomb") return drawBomb(g, cx, headY + 10, s, h, now);
  if (h.kind === "star" || h.kind === "clock" || h.kind === "mega") return drawItem(g, cx, headY + 12, 1, h.kind, now);

  const pal = PAL[h.kind] || PAL.mole;
  const bw = 86 * s;
  if (h.kind === "golden") {
    g.fillStyle(0xfde047, 0.16);
    g.fillCircle(cx, headY, 78 * s);
    g.fillStyle(0xfde047, 0.22);
    g.fillCircle(cx, headY, 58 * s);
    const t = now / 260;
    [0, 1, 2].forEach((i) => star(g, cx + Math.cos(t + i * 2.1) * 62, headY + Math.sin(t * 1.3 + i * 2.1) * 40, 9, 0xfffbeb, 0.9));
  }
  if (h.kind === "fast") {
    g.lineStyle(4, 0xffffff, 0.5);
    [-18, 0, 18].forEach((o) => g.lineBetween(cx - 58, headY + o, cx - 82 - (o === 0 ? 8 : 0), headY + o));
  }
  // body, head and ears
  g.fillStyle(pal.body, 1);
  g.fillEllipse(cx, headY + 36 * s, bw, 104 * s * squash);
  g.fillCircle(cx, headY, 41 * s);
  g.fillCircle(cx - 32 * s, headY - 30 * s, 12 * s);
  g.fillCircle(cx + 32 * s, headY - 30 * s, 12 * s);
  g.fillStyle(0xf9a8d4, 0.8);
  g.fillCircle(cx - 32 * s, headY - 30 * s, 6 * s);
  g.fillCircle(cx + 32 * s, headY - 30 * s, 6 * s);
  g.fillStyle(pal.belly, 1);
  g.fillEllipse(cx, headY + 46 * s, 50 * s, 44 * s);
  g.fillEllipse(cx, headY + 12 * s, 52 * s, 34 * s);

  // face
  if (stunned) {
    g.lineStyle(4, 0x1f2937, 1);
    [-15, 15].forEach((o) => {
      const ex = cx + o * s;
      const ey = headY - 8 * s;
      g.lineBetween(ex - 6, ey - 6, ex + 6, ey + 6);
      g.lineBetween(ex - 6, ey + 6, ex + 6, ey - 6);
    });
    for (let i = 0; i < 3; i++) {
      const a = now / 140 + i * 2.1;
      star(g, cx + Math.cos(a) * 36 * s, headY - 52 * s + Math.sin(a) * 9, 8, 0xfde047);
    }
  } else {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx - 15 * s, headY - 8 * s, 9.5 * s);
    g.fillCircle(cx + 15 * s, headY - 8 * s, 9.5 * s);
    g.fillStyle(0x111827, 1);
    g.fillCircle(cx - 14 * s, headY - 7 * s, 4.8 * s);
    g.fillCircle(cx + 16 * s, headY - 7 * s, 4.8 * s);
    if (boss) {
      g.lineStyle(5, 0x111827, 1);
      g.lineBetween(cx - 26 * s, headY - 26 * s, cx - 6 * s, headY - 18 * s);
      g.lineBetween(cx + 26 * s, headY - 26 * s, cx + 6 * s, headY - 18 * s);
    }
  }
  g.fillStyle(0xf472b6, 1);
  g.fillCircle(cx, headY + 12 * s, 8 * s);
  g.fillStyle(0xffffff, 0.6);
  g.fillCircle(cx - 2 * s, headY + 10 * s, 2.6 * s);
  g.fillStyle(0xffffff, 1);
  g.fillRect(cx - 7 * s, headY + 20 * s, 6 * s, 10 * s);
  g.fillRect(cx + 1 * s, headY + 20 * s, 6 * s, 10 * s);
  g.fillStyle(0xf9a8d4, 0.5);
  g.fillCircle(cx - 28 * s, headY + 8 * s, 6 * s);
  g.fillCircle(cx + 28 * s, headY + 8 * s, 6 * s);

  // extras
  if (h.kind === "helmet") {
    g.fillStyle(h.hp > 1 ? 0x9ca3af : 0x6b7280, 1);
    const dome = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI + (i * Math.PI) / 12;
      dome.push({ x: cx + Math.cos(a) * 46, y: headY - 10 + Math.sin(a) * 40 });
    }
    g.fillPoints(dome, true);
    g.fillStyle(0xe5e7eb, 0.7);
    g.fillRoundedRect(cx - 28, headY - 40, 30, 7, 3);
    g.fillStyle(0x4b5563, 1);
    g.fillRect(cx - 50, headY - 12, 100, 6);
    if (h.hp <= 1) {
      g.lineStyle(3, 0x1f2937, 1);
      g.lineBetween(cx + 4, headY - 48, cx - 4, headY - 36);
      g.lineBetween(cx - 4, headY - 36, cx + 8, headY - 24);
    }
  }
  if (h.kind === "fast") {
    g.fillStyle(0xef4444, 1);
    g.fillRect(cx - 42, headY - 26, 84, 9);
    g.fillTriangle(cx + 42, headY - 26, cx + 62, headY - 18, cx + 42, headY - 13);
  }
  if (boss) {
    g.fillStyle(0xfacc15, 1);
    const cy2 = headY - 44 * s;
    g.fillPoints(
      [
        { x: cx - 30 * s, y: cy2 + 14 * s }, { x: cx - 30 * s, y: cy2 - 14 * s }, { x: cx - 15 * s, y: cy2 }, { x: cx, y: cy2 - 20 * s },
        { x: cx + 15 * s, y: cy2 }, { x: cx + 30 * s, y: cy2 - 14 * s }, { x: cx + 30 * s, y: cy2 + 14 * s },
      ],
      true
    );
    g.fillStyle(0xef4444, 1);
    g.fillCircle(cx, cy2 + 2, 4 * s);
  }
  if (h.flash > 0) {
    g.fillStyle(0xffffff, 0.55 * (h.flash / 160));
    g.fillCircle(cx, headY, 46 * s);
  }
}

// a hammer swing at (x, y)
export function swingHammer(scene, x, y, big) {
  const g = scene.add.graphics().setDepth(12);
  const k = big ? 1.5 : 1;
  g.fillStyle(0x92400e, 1);
  g.fillRoundedRect(-8 * k, -30 * k, 16 * k, 128 * k, 6);
  g.fillStyle(0xb45309, 1);
  g.fillRoundedRect(-3 * k, -26 * k, 5 * k, 118 * k, 3);
  g.fillStyle(big ? 0xfb923c : 0x9ca3af, 1);
  g.fillRoundedRect(-42 * k, -78 * k, 84 * k, 52 * k, 10);
  g.fillStyle(0xffffff, 0.45);
  g.fillRoundedRect(-36 * k, -73 * k, 72 * k, 12 * k, 6);
  g.fillStyle(0x000000, 0.2);
  g.fillRoundedRect(-36 * k, -40 * k, 72 * k, 10 * k, 5);
  g.setPosition(x, y + 92 * k);
  g.setAngle(-62);
  scene.tweens.add({
    targets: g, angle: 14, duration: 90, ease: "Quad.easeIn",
    onComplete: () => scene.tweens.add({ targets: g, alpha: 0, duration: 170, onComplete: () => g.destroy() }),
  });
}
