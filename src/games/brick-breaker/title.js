// src/games/brick-breaker/title.js
// Brick Breaker's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { showLeaderboard } from "../core/Board";
import { STR } from "./strings";
import { drawBackdrop } from "./backdrop";
import { readBest } from "./progress";

// opts: { lang, onBack(), topScores() -> Promise<[{name, score}]>, playerName() }
export function makeBrickTitle(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];
  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "bbSound",
    brand: T.brand,
    name: "BRICK BREAKER",
    nameSize: 74,
    tagline: T.tagline,
    accent: 0xec4899,
    accentHex: "#ec4899",
    drawBackdrop: (scene) => drawBackdrop(scene, true),
    buttons: [
      { label: T.play, color: 0x4ade80, size: 46, onClick: (s) => s.go("play") },
      {
        label: T.board, color: 0xfde047, size: 34,
        onClick: (s) =>
          showLeaderboard(s, {
            title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
            load: opts.topScores, you: opts.playerName(), accent: 0xec4899, hex: "#ec4899",
          }),
      },
      { label: T.howTo, color: 0x22d3ee, size: 34, onClick: (s) => s.showHowTo() },
    ],
    lines: () => {
      const b = readBest();
      return b.best ? [`${T.best} ${b.best} · ${T.level} ${b.bestLevel}`] : [];
    },
    howTo: { title: T.howToTitle, steps: T.howToSteps, close: T.close },
    onBack: opts.onBack,
  });
}
