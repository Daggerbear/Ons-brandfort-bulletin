// src/games/merge-rush/title.js
// Merge Rush's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { showLeaderboard } from "../core/Board";
import { STR } from "./strings";
import { TIERS } from "./tiers";
import { readBest, readSave } from "./progress";

// opts: { lang, onBack(), topScores() -> Promise<[{name, score}]>, playerName() }
export function makeMergeTitle(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];
  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "mrSound",
    brand: T.brand,
    name: "MERGE RUSH",
    nameSize: 88,
    tagline: T.tagline,
    accent: 0xfacc15,
    accentHex: "#facc15",
    drawBackdrop: (scene) => {
      const W = scene.scale.width;
      const H = scene.scale.height;
      scene.add.rectangle(W / 2, H / 2, W, H, 0x0b0713).setDepth(0);
      scene.add.circle(W / 2, 700, 560, 0x4c1d95, 0.22).setDepth(0);
      // the merge chain floats up behind the menu
      TIERS.forEach((t, i) => {
        const x = 70 + ((i * 131) % 580);
        const r = 26 + i * 4;
        const orb = scene.add.circle(x, H + 100, r, t.color, 0.25).setStrokeStyle(3, t.color, 0.6).setDepth(1);
        const em = scene.add.text(x, H + 100, t.e, { fontSize: `${r * 1.1}px` }).setOrigin(0.5).setDepth(1).setAlpha(0.7);
        scene.tweens.add({ targets: [orb, em], y: -120, duration: 14000 + i * 700, delay: i * 1100, repeat: -1 });
      });
    },
    buttons: [
      { label: T.play, color: 0x4ade80, size: 46, onClick: (s) => s.go("play") },
      {
        label: T.board, color: 0xfde047, size: 34,
        onClick: (s) =>
          showLeaderboard(s, {
            title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
            load: opts.topScores, you: opts.playerName(), accent: 0xfacc15, hex: "#facc15",
          }),
      },
      { label: T.howTo, color: 0x22d3ee, size: 34, onClick: (s) => s.showHowTo() },
    ],
    lines: () => {
      const b = readBest();
      const save = readSave();
      const out = b.best ? [`${T.best} ${b.best} · ${TIERS[b.bestTier - 1].e}`] : [];
      if (save) out.push(T.savedLine.replace("{score}", save.score));
      return out;
    },
    howTo: { title: T.howToTitle, steps: T.howToSteps, close: T.close },
    onBack: opts.onBack,
  });
}
