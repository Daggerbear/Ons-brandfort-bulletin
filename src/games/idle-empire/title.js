// src/games/idle-empire/title.js
// Idle Empire's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { RANKS, rankOf } from "./data";
import { loadState } from "./engine";
import { STR } from "./strings";
import { PALETTES, drawBuilding } from "./art";

// opts: { lang, onBack(), onPlay() }
export function makeIdleTitle(Phaser, opts) {
  const L = opts.lang === "af" ? "af" : "en";
  const T = STR[L];
  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "ieSound",
    brand: T.brand,
    name: "IDLE EMPIRE",
    nameSize: 88,
    tagline: T.tagline,
    accent: 0xf97316,
    accentHex: "#f97316",
    drawBackdrop: (scene) => {
      const W = scene.scale.width;
      const H = scene.scale.height;
      const p = PALETTES[0];
      // a dusty sunset over the Ashlands
      const bands = [0x1a0f0a, 0x2e1710, 0x4a2414, 0x7a3a1c, 0xb45a24, 0xe08a3a];
      bands.forEach((c, i) => scene.add.rectangle(W / 2, (H * 0.8 * (i + 0.5)) / bands.length, W, (H * 0.8) / bands.length + 2, c).setDepth(0));
      const sun = scene.add.circle(W / 2, 880, 150, 0xfde68a, 0.85).setDepth(0);
      scene.tweens.add({ targets: sun, scale: 1.06, duration: 2600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      for (let i = 0; i < 40; i++) {
        const st = scene.add.circle((i * 211) % W, (i * 97) % 520, 1.5 + (i % 3), 0xffffff, 0.7).setDepth(0);
        scene.tweens.add({ targets: st, alpha: 0.1, duration: 1200 + (i % 7) * 300, yoyo: true, repeat: -1, delay: i * 40 });
      }
      // dunes and the camp along the bottom
      const dunes = scene.add.graphics().setDepth(1);
      dunes.fillStyle(0x3a2216, 1);
      dunes.beginPath();
      dunes.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) dunes.lineTo(x, H - 250 - Math.sin(x / 90) * 28 - Math.sin(x / 37) * 8);
      dunes.lineTo(W, H);
      dunes.closePath();
      dunes.fillPath();
      ["gen", "mill", "hq", "tower", "farm"].forEach((key, i) => {
        const g = scene.add.graphics({ x: 80 + i * 140, y: H - 90 - (i % 2) * 34 }).setDepth(2);
        drawBuilding(g, key, i === 2 ? 4 : 2, p);
        g.setScale(i === 2 ? 1.25 : 0.95).setAlpha(0.95);
        scene.tweens.add({ targets: g, y: g.y - 5, duration: 1500 + i * 180, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      });
      // a drone drifting across
      const drone = scene.add.text(-80, 600, "🛸", { fontSize: "60px" }).setOrigin(0.5).setDepth(2);
      scene.tweens.add({ targets: drone, x: W + 80, y: 520, duration: 9000, repeat: -1, repeatDelay: 3000 });
    },
    buttons: [
      { label: () => (loadState().totalEarned > 0 ? T.cont : T.play), color: 0x4ade80, size: 46, onClick: () => opts.onPlay() },
      { label: T.howTo, color: 0xf97316, size: 34, onClick: (s) => s.showHowTo() },
    ],
    lines: () => {
      const s = loadState();
      if (s.totalEarned <= 0) return [];
      return [`${RANKS[rankOf(s.totalEarned)].name[L]}${s.stars ? ` · 💎 ${s.stars}` : ""}`];
    },
    howTo: { title: T.howToTitle, steps: T.howToSteps, close: T.close },
    onBack: opts.onBack,
  });
}
