// src/games/block-rush/title.js
// Block Rush's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { showLeaderboard } from "../core/Board";
import { STR } from "./strings";
import { readBest, readSave, getControl, cycleControl } from "./progress";
import { COLORS } from "./view";

// opts: { lang, onBack(), topScores() -> Promise<[{name, score}]>, playerName() }
export function makeBlockTitle(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];
  const ctrlLabel = () => (getControl() === "gesture" ? T.ctrlGesture : T.ctrlPad);

  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "brSound",
    brand: T.brand,
    name: "BLOCK RUSH",
    nameSize: 84,
    tagline: T.tagline,
    accent: 0xa855f7,
    accentHex: "#a855f7",
    drawBackdrop: (scene) => {
      const W = scene.scale.width;
      const H = scene.scale.height;
      scene.add.rectangle(W / 2, H / 2, W, H, 0x08060f).setDepth(0);
      scene.add.circle(W / 2, 700, 520, 0x6d28d9, 0.16).setDepth(0);
      scene.add.circle(620, 1150, 340, 0xdb2777, 0.12).setDepth(0);
      // soft blocks drift down the screen
      const cols = Object.values(COLORS);
      for (let i = 0; i < 14; i++) {
        const size = 36 + (i % 3) * 14;
        const x = 30 + ((i * 97) % 660);
        const b = scene.add.rectangle(x, -80, size, size, cols[i % cols.length], 0.22).setDepth(1);
        b.setAngle((i * 23) % 60);
        scene.tweens.add({
          targets: b, y: H + 80, angle: b.angle + 90,
          duration: 7000 + (i % 5) * 1500, delay: i * 520, repeat: -1, ease: "Linear",
        });
      }
    },
    buttons: [
      { label: T.play, color: 0x4ade80, size: 46, onClick: (s) => s.go("play") },
      {
        label: T.board, color: 0xfde047, size: 34,
        onClick: (s) =>
          showLeaderboard(s, {
            title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
            load: opts.topScores, you: opts.playerName(), accent: 0xa855f7, hex: "#a855f7",
          }),
      },
      { label: T.howTo, color: 0xa78bfa, size: 34, onClick: (s) => s.showHowTo() },
      { label: ctrlLabel, color: 0xa855f7, size: 28, h: 84, onClick: (s) => { cycleControl(); s.relabel(); } },
    ],
    lines: () => {
      const b = readBest();
      const save = readSave();
      const out = b.best ? [`${T.best} ${b.best}`] : [];
      if (save) out.push(T.savedLine.replace("{score}", save.score));
      return out;
    },
    howTo: { title: T.howToTitle, steps: T.howToSteps, close: T.close },
    onBack: opts.onBack,
  });
}
