// src/games/core/juice.js
// Small effects every game can use so hits and wins feel good.
// Only core Phaser features are used (shapes, text, tweens, camera) so they work on any version.

export function haptic(pattern = 12) {
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(pattern);
  } catch {}
}

// A burst of little dots flying outwards
export function burst(scene, x, y, color = 0x22d3ee, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 60 + Math.random() * 110;
    const dot = scene.add.circle(x, y, 4 + Math.random() * 6, color).setDepth(50);
    scene.tweens.add({
      targets: dot,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist,
      alpha: 0,
      scale: 0.2,
      duration: 420 + Math.random() * 300,
      ease: "Cubic.easeOut",
      onComplete: () => dot.destroy(),
    });
  }
}

// A ring that spreads out and fades, good for sonar pings and shockwaves
export function ring(scene, x, y, color = 0x22d3ee, from = 10, to = 140) {
  const c = scene.add.circle(x, y, from, color, 0).setStrokeStyle(5, color, 1).setDepth(40);
  scene.tweens.add({
    targets: c,
    scale: to / from,
    alpha: 0,
    duration: 650,
    ease: "Cubic.easeOut",
    onComplete: () => c.destroy(),
  });
}

// Text that floats up and fades, e.g. "+10" or "SUNK!"
export function floatText(scene, x, y, text, color = "#fde68a", size = 44) {
  const t = scene.add
    .text(x, y, text, {
      fontFamily: "system-ui, Arial, sans-serif",
      fontSize: `${size}px`,
      fontStyle: "bold",
      color,
      stroke: "#000000",
      strokeThickness: 6,
    })
    .setOrigin(0.5)
    .setDepth(60);
  scene.tweens.add({
    targets: t,
    y: y - 90,
    alpha: 0,
    duration: 900,
    ease: "Cubic.easeOut",
    onComplete: () => t.destroy(),
  });
}

export function shake(scene, duration = 180, intensity = 0.01) {
  scene.cameras.main.shake(duration, intensity);
}
