// src/games/brick-breaker/backdrop.js
// Brick Breaker's look: dark neon grid. On the title screen, soft bricks drift down behind the menu.

export function drawBackdrop(scene, drifting = false) {
  const W = scene.scale.width;
  const H = scene.scale.height;
  scene.add.rectangle(W / 2, H / 2, W, H, 0x050810).setDepth(0);
  scene.add.circle(W / 2, 640, 520, 0x3b0a5c, 0.2).setDepth(0);
  const g = scene.add.graphics().setDepth(0);
  g.lineStyle(1.5, 0x22d3ee, 0.07);
  for (let x = 0; x <= W; x += 72) g.lineBetween(x, 0, x, H);
  for (let y = 0; y <= H; y += 72) g.lineBetween(0, y, W, y);

  if (!drifting) return;
  const colors = [0x22d3ee, 0xa855f7, 0xec4899, 0x22c55e, 0xf97316];
  for (let i = 0; i < 14; i++) {
    const r = scene.add
      .rectangle(40 + ((i * 97) % 640), -60, 66, 34, colors[i % 5], 0.22)
      .setStrokeStyle(2, colors[i % 5], 0.45)
      .setDepth(1);
    scene.tweens.add({
      targets: r,
      y: H + 60,
      angle: i % 2 ? 40 : -40,
      duration: 9000 + (i % 5) * 1500,
      delay: i * 650,
      repeat: -1,
    });
  }
}
