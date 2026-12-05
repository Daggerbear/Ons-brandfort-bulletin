// src/games/core/Results.js
// The game-over screen and the pause menu, shared by the score games.
import { makeButton, FONT } from "./ui";

const W = 720;
const H = 1280;
const text = (size, color, bold = false) => ({
  fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? "bold" : "normal",
});

// c = { title, titleColor, score, line1, line1Color, line2, status (string or promise of a string),
//       statusFail, buttons: [{ label, color, size, onClick }] }
export function showResults(scene, c) {
  const D = 100;
  scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.82).setDepth(D).setInteractive();
  const title = scene.add.text(W / 2, 250, c.title, text(86, c.titleColor || "#f87171", true)).setOrigin(0.5).setDepth(D + 1);
  scene.tweens.add({ targets: title, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  scene.add.text(W / 2, 370, String(c.score), text(120, "#fde047", true)).setOrigin(0.5).setDepth(D + 1);
  scene.add.text(W / 2, 470, c.line1 || "", text(38, c.line1Color || "#94a3b8", true)).setOrigin(0.5).setDepth(D + 1);
  scene.add.text(W / 2, 525, c.line2 || "", text(30, "#e0f2fe")).setOrigin(0.5).setDepth(D + 1);
  const status = scene.add.text(W / 2, 585, "", text(26, "#94a3b8")).setOrigin(0.5).setDepth(D + 1);
  if (c.status && c.status.then) {
    c.status.then((t) => status.setText(t)).catch(() => status.setText(c.statusFail || ""));
  } else status.setText(c.status || "");

  let y = 660;
  c.buttons.forEach((b, i) => {
    const h = i === 0 ? 110 : 100;
    makeButton(scene, { x: 100, y, w: 520, h, label: b.label, size: b.size || 34, color: b.color, depth: D + 2, onClick: b.onClick });
    y += h + 20;
  });
}

// o = { title, resume, quit, onQuit }; returns { close() }. onResume is called when the player resumes.
export function showPause(scene, o) {
  const D = 140;
  const objs = [];
  objs.push(scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.8).setDepth(D).setInteractive());
  objs.push(scene.add.text(W / 2, 420, o.title, text(70, "#ffffff", true)).setOrigin(0.5).setDepth(D + 1));
  const close = () => objs.forEach((x) => x.destroy && x.destroy());
  objs.push(makeButton(scene, { x: 100, y: 560, w: 520, h: 110, label: o.resume, size: 40, color: 0x4ade80, depth: D + 2, onClick: () => { close(); o.onResume(); } }));
  objs.push(makeButton(scene, { x: 100, y: 700, w: 520, h: 100, label: o.quit, size: 34, color: 0xf87171, depth: D + 2, onClick: o.onQuit }));
  return { close };
}
