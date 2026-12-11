// src/games/grid/title.js
// Brandfort Grid's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { loadState } from "./engine";
import { STR } from "./strings";
import { drawTownHall, drawArcade, drawHouse, drawTree, drawLamp } from "./art";

// opts: { lang, onBack(), onPlay() }
export function makeGridTitle(Phaser, opts) {
  const L = opts.lang === "af" ? "af" : "en";
  const T = STR[L];
  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "gridSound",
    brand: T.brand,
    name: "BRANDFORT GRID",
    nameSize: 62,
    tagline: T.tagline,
    accent: 0x22d3ee,
    accentHex: "#22d3ee",
    drawBackdrop: (scene) => {
      const W = scene.scale.width;
      const H = scene.scale.height;
      const bands = [0x0b0614, 0x120a2e, 0x1d0f4a, 0x3a1363, 0x6b1b7a, 0xb4286e];
      bands.forEach((c, i) => scene.add.rectangle(W / 2, (H * 0.75 * (i + 0.5)) / bands.length, W, (H * 0.75) / bands.length + 2, c).setDepth(0));
      for (let i = 0; i < 46; i++) {
        const st = scene.add.circle((i * 211) % W, (i * 97) % 640, 1.5 + (i % 3), 0xffffff, 0.8).setDepth(0);
        scene.tweens.add({ targets: st, alpha: 0.1, duration: 1100 + (i % 7) * 300, yoyo: true, repeat: -1, delay: i * 40 });
      }
      const moon = scene.add.circle(W - 150, 560, 54, 0xfef9c3, 0.95).setDepth(0);
      scene.add.circle(W - 130, 548, 46, 0x120a2e, 0.9).setDepth(0);
      scene.tweens.add({ targets: moon, scale: 1.05, duration: 2600, yoyo: true, repeat: -1 });
      // glowing ground with lines running to the horizon
      const g = scene.add.graphics().setDepth(1);
      g.fillStyle(0x0b1230, 1);
      g.fillRect(0, H - 430, W, 430);
      g.lineStyle(2, 0x22d3ee, 0.5);
      for (let i = -8; i <= 8; i++) g.lineBetween(W / 2 + i * 26, H - 430, W / 2 + i * 120, H);
      for (let k = 0; k < 8; k++) g.lineBetween(0, H - 430 + k * k * 7 + 8, W, H - 430 + k * k * 7 + 8);
      // the town
      const put = (draw, x, y, sc) => {
        const o = scene.add.graphics({ x, y }).setDepth(2);
        draw(o);
        o.setScale(sc);
        scene.tweens.add({ targets: o, y: y - 4, duration: 1600 + x, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      };
      put(drawTownHall, W / 2, H - 250, 2.2);
      put(drawArcade, 150, H - 190, 1.6);
      put(drawHouse, W - 140, H - 190, 1.6);
      put((o) => drawTree(o, 1), 60, H - 140, 1.8);
      put(drawLamp, W / 2 - 220, H - 130, 2);
      put(drawLamp, W / 2 + 220, H - 130, 2);
      for (let i = 0; i < 14; i++) {
        const f = scene.add.circle(80 + ((i * 163) % (W - 160)), H - 520 + ((i * 71) % 380), 3, 0xbef264, 0.8).setDepth(3);
        scene.tweens.add({ targets: f, x: f.x + 40, y: f.y - 30, alpha: 0.1, duration: 1800 + i * 130, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      }
    },
    buttons: [
      { label: () => (loadState().planted > 0 ? T.cont : T.play), color: 0x4ade80, size: 46, onClick: () => opts.onPlay() },
      { label: T.howTo, color: 0xa855f7, size: 34, onClick: (s) => s.showHowTo() },
    ],
    lines: () => {
      const s = loadState();
      return s.planted > 0 ? [`🌱 ${s.harvested} · 🪙 ${s.coins}`] : [];
    },
    howTo: { title: T.howToTitle, steps: T.howToSteps, close: T.close },
    onBack: opts.onBack,
  });
}
