// src/games/snake/title.js
// Snake's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { showLeaderboard } from "../core/Board";
import { STR } from "./strings";
import { readBest, readSave, getControl, cycleControl } from "./progress";

// opts: { lang, onBack(), topScores() -> Promise<[{name, score}]>, playerName() }
export function makeSnakeTitle(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];
  const ctrlLabel = () => (getControl() === "swipe" ? T.ctrlSwipe : T.ctrlPad);

  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "snSound",
    brand: T.brand,
    name: "SNAKE",
    nameSize: 104,
    tagline: T.tagline,
    accent: 0x22d3ee,
    accentHex: "#22d3ee",
    drawBackdrop: (scene) => {
      const W = scene.scale.width;
      const H = scene.scale.height;
      scene.add.rectangle(W / 2, H / 2, W, H, 0x060912).setDepth(0);
      scene.add.circle(W / 2, 760, 520, 0x0e7490, 0.16).setDepth(0);
      scene.add.circle(120, 1180, 360, 0x6d28d9, 0.14).setDepth(0);
      // a glowing snake slithers across the background
      const N = 26;
      const dots = [];
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(
          new Phaser.Display.Color(34, 211, 238),
          new Phaser.Display.Color(168, 85, 247),
          100,
          Math.round(t * 100)
        );
        const col = Phaser.Display.Color.GetColor(c.r, c.g, c.b);
        dots.push(scene.add.circle(0, 0, 22 - t * 12, col, 0.5 - t * 0.25).setDepth(1));
      }
      scene.tweens.addCounter({
        from: 0,
        to: Math.PI * 2,
        duration: 9000,
        loop: -1,
        onUpdate: (tw) => {
          const a = tw.getValue();
          dots.forEach((d, i) => {
            const u = a - i * 0.16;
            d.x = W / 2 + Math.cos(u) * 330;
            d.y = 1010 + Math.sin(u * 2) * 120 + Math.sin(u) * 60;
          });
        },
      });
    },
    buttons: [
      { label: T.play, color: 0x4ade80, size: 46, onClick: (s) => s.go("play") },
      {
        label: T.board, color: 0xfde047, size: 34,
        onClick: (s) =>
          showLeaderboard(s, {
            title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
            load: opts.topScores, you: opts.playerName(), accent: 0x22d3ee, hex: "#22d3ee",
          }),
      },
      { label: T.howTo, color: 0xa78bfa, size: 34, onClick: (s) => s.showHowTo() },
      { label: ctrlLabel, color: 0x22d3ee, size: 28, h: 84, onClick: (s) => { cycleControl(); s.relabel(); } },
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
