// src/games/sudoku/title.js
// Sudoku's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { STR } from "./strings";
import { readStats, readSave, getDiff, cycleDiff, fmtTime } from "./progress";

// opts: { lang, onBack() }
export function makeSudokuTitle(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];
  const diffLabel = () => `${T.diff}: ${T[getDiff()]}`;

  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "suSound",
    brand: T.brand,
    name: "SUDOKU",
    nameSize: 108,
    tagline: T.tagline,
    accent: 0xa855f7,
    accentHex: "#a855f7",
    drawBackdrop: (scene) => {
      const W = scene.scale.width;
      const H = scene.scale.height;
      scene.add.rectangle(W / 2, H / 2, W, H, 0x070914).setDepth(0);
      scene.add.circle(W / 2, 760, 520, 0x6d28d9, 0.16).setDepth(0);
      scene.add.circle(110, 1190, 330, 0x0e7490, 0.14).setDepth(0);
      // faint numbers drift upwards
      const cols = [0x22d3ee, 0xa855f7, 0xec4899, 0x4ade80];
      for (let i = 0; i < 22; i++) {
        const n = scene.add
          .text(30 + ((i * 137) % 660), H + 60, String(1 + (i % 9)), {
            fontFamily: "Arial", fontSize: `${40 + (i % 4) * 16}px`, fontStyle: "bold", color: "#" + cols[i % 4].toString(16).padStart(6, "0"),
          })
          .setAlpha(0.13)
          .setDepth(1);
        scene.tweens.add({ targets: n, y: -80, angle: (i % 2 ? 1 : -1) * 25, duration: 9000 + (i % 6) * 1400, delay: i * 450, repeat: -1 });
      }
    },
    buttons: [
      { label: T.play, color: 0x4ade80, size: 46, onClick: (s) => s.go("play") },
      { label: diffLabel, color: 0xa855f7, size: 34, onClick: (s) => { cycleDiff(); s.relabel(); } },
      { label: T.howTo, color: 0xa78bfa, size: 34, onClick: (s) => s.showHowTo() },
    ],
    lines: () => {
      const best = readStats().best[getDiff()];
      const out = best ? [`${T.bestTime} (${T[getDiff()]}): ${fmtTime(best)}`] : [];
      const save = readSave();
      if (save) out.push(T.savedLine.replace("{diff}", T[save.diff] || "").replace("{time}", fmtTime(save.seconds || 0)));
      return out;
    },
    howTo: { title: T.howToTitle, steps: T.howToSteps, close: T.close },
    onBack: opts.onBack,
  });
}
