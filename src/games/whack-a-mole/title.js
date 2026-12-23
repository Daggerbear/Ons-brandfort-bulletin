// src/games/whack-a-mole/title.js
// Whack-a-Mole's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { showLeaderboard } from "../core/Board";
import { STR } from "./strings";
import { readBest, readSave } from "./progress";

// opts: { lang, onBack(), topScores() -> Promise<[{name, score}]>, playerName() }
export function makeMoleTitle(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];

  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "wmSound",
    brand: T.brand,
    name: "WHACK-A-MOLE",
    nameSize: 70,
    tagline: T.tagline,
    accent: 0x4ade80,
    accentHex: "#4ade80",
    drawBackdrop: (scene) => {
      const W = scene.scale.width;
      const H = scene.scale.height;
      scene.add.rectangle(W / 2, H / 2, W, H, 0x0a1020).setDepth(0);
      scene.add.circle(W / 2, 760, 520, 0x14532d, 0.22).setDepth(0);
      scene.add.circle(620, 1180, 320, 0x6d28d9, 0.14).setDepth(0);
      // five little moles peek out of the ground along the bottom
      [90, 235, 360, 485, 630].forEach((x, i) => {
        const y = 1150 + (i % 2) * 40;
        const head = scene.add.circle(x, y, 38, 0x8b5a2b, 1).setDepth(1);
        const eyeL = scene.add.circle(x - 14, y - 6, 8, 0xffffff, 1).setDepth(1);
        const eyeR = scene.add.circle(x + 14, y - 6, 8, 0xffffff, 1).setDepth(1);
        const pupL = scene.add.circle(x - 13, y - 5, 4, 0x111827, 1).setDepth(1);
        const pupR = scene.add.circle(x + 15, y - 5, 4, 0x111827, 1).setDepth(1);
        const nose = scene.add.circle(x, y + 10, 7, 0xf472b6, 1).setDepth(1);
        const parts = [head, eyeL, eyeR, pupL, pupR, nose];
        const base = parts.map((p) => p.y);
        scene.tweens.addCounter({
          from: 0, to: 1, duration: 900 + i * 170, yoyo: true, repeat: -1, delay: i * 420, hold: 500, ease: "Sine.easeInOut",
          onUpdate: (tw) => parts.forEach((p, k) => (p.y = base[k] + (1 - tw.getValue()) * 90)),
        });
        scene.add.ellipse(x, y + 52, 130, 40, 0x2b1a10, 1).setDepth(2);
        scene.add.rectangle(x, y + 90, 130, 80, 0x2b1a10, 1).setDepth(2);
      });
    },
    buttons: [
      { label: T.play, color: 0x4ade80, size: 46, onClick: (s) => s.go("play") },
      {
        label: T.board, color: 0xfde047, size: 34,
        onClick: (s) =>
          showLeaderboard(s, {
            title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
            load: opts.topScores, you: opts.playerName(), accent: 0x4ade80, hex: "#4ade80",
          }),
      },
      { label: T.howTo, color: 0xa78bfa, size: 34, onClick: (s) => s.showHowTo() },
    ],
    lines: () => {
      const b = readBest();
      const save = readSave();
      const out = b.best ? [`${T.best} ${b.best} · ${T.bestWave.replace("{wave}", b.bestWave)}`] : [];
      if (save) out.push(T.savedLine.replace("{wave}", save.wave));
      return out;
    },
    howTo: { title: T.howToTitle, steps: T.howToSteps, close: T.close },
    onBack: opts.onBack,
  });
}
