// src/games/battleship/ocean.js
// Battleship's look: night ocean, drifting ships and the radar used on the title screen.

const HULL = [[0, 0.14], [0.78, 0], [1, 0.5], [0.78, 1], [0, 0.86]];

export function drawOcean(scene) {
  const W = scene.scale.width;
  const H = scene.scale.height;
  scene.add.rectangle(W / 2, H / 2, W, H, 0x04111f).setDepth(0);
  scene.add.circle(W / 2, 520, 540, 0x0a4a7a, 0.18).setDepth(0);
  // gentle waves: drawn once, then slid sideways with tweens (cheap on phones)
  for (let i = 0; i < 7; i++) {
    const g = scene.add.graphics().setDepth(0);
    g.lineStyle(2, 0x38bdf8, 0.1 + (i % 3) * 0.03);
    const y0 = 60 + i * 190;
    const amp = 10 + (i % 3) * 5;
    g.beginPath();
    for (let x = -60; x <= W + 60; x += 18) {
      const y = y0 + Math.sin(x / 45 + i) * amp;
      if (x === -60) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();
    scene.tweens.add({
      targets: g,
      x: i % 2 ? 36 : -36,
      duration: 4200 + i * 450,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }
}

// rings, crosshair, a rotating sweep and little blips that fade away
export function drawRadar(scene, cx, cy, r) {
  const rings = scene.add.graphics().setDepth(1).setPosition(cx, cy);
  rings.lineStyle(2, 0x22d3ee, 0.22);
  [r / 3, (2 * r) / 3, r].forEach((rr) => rings.strokeCircle(0, 0, rr));
  rings.lineBetween(-r, 0, r, 0);
  rings.lineBetween(0, -r, 0, r);

  const sweep = scene.add.graphics().setDepth(1).setPosition(cx, cy);
  for (let i = 0; i < 16; i++) {
    const a = -i * 0.05;
    sweep.lineStyle(3, 0x4ade80, Math.max(0.04, 0.5 - i * 0.03));
    sweep.lineBetween(0, 0, Math.cos(a) * r, Math.sin(a) * r);
  }
  scene.tweens.add({ targets: sweep, rotation: Math.PI * 2, duration: 4200, repeat: -1, ease: "Linear" });

  scene.time.addEvent({
    delay: 900,
    loop: true,
    callback: () => {
      const a = Math.random() * Math.PI * 2;
      const d = (0.25 + Math.random() * 0.7) * r;
      const dot = scene.add.circle(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 7, 0x4ade80, 0.9).setDepth(2);
      scene.tweens.add({ targets: dot, alpha: 0, scale: 2, duration: 1800, onComplete: () => dot.destroy() });
    },
  });
}

// dark ship silhouettes sailing slowly across the screen
export function drawDrifters(scene) {
  const W = scene.scale.width;
  const specs = [
    { y: 120, len: 300, wid: 64, dir: 1, ms: 42000, delay: 0 },
    { y: 1150, len: 220, wid: 52, dir: -1, ms: 36000, delay: 3000 },
    { y: 1060, len: 160, wid: 42, dir: 1, ms: 30000, delay: 9000 },
  ];
  specs.forEach((s) => {
    const g = scene.add.graphics().setDepth(1).setPosition(s.dir > 0 ? -s.len : W + s.len, s.y);
    g.beginPath();
    HULL.forEach(([u, v], i) => {
      const x = (s.dir > 0 ? u : 1 - u) * s.len - s.len / 2;
      const y = (v - 0.5) * s.wid;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    });
    g.closePath();
    g.fillStyle(0x0b2a40, 0.9);
    g.fillPath();
    g.lineStyle(2, 0x22d3ee, 0.35);
    g.strokePath();
    scene.tweens.add({
      targets: g,
      x: s.dir > 0 ? W + s.len : -s.len,
      duration: s.ms,
      delay: s.delay,
      repeat: -1,
      ease: "Linear",
    });
  });
}
