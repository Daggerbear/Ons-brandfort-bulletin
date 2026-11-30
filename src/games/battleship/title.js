// src/games/battleship/title.js
// Battleship's main menu, built from the shared TitleScene.
import { makeTitleScene } from "../core/TitleScene";
import { readStats } from "../core/stats";
import { STR } from "./strings";
import { drawOcean, drawRadar, drawDrifters } from "./ocean";
import { getMode, getAuto, cycleMode } from "./progress";

export function makeBattleshipTitle(Phaser, { lang, onBack, onOnline }) {
  const T = STR[lang === "af" ? "af" : "en"];

  const levelLabel = () =>
    getMode() === "auto"
      ? `${T.enemy}: ${T.auto} · ${T.levels[getAuto() - 1]}`
      : `${T.enemy}: ${T.levels[Number(getMode()) - 1]}`;

  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "bsSound",
    brand: T.brand,
    name: "BATTLESHIP",
    tagline: T.tagline,
    accent: 0x22d3ee,
    accentHex: "#22d3ee",
    drawBackdrop: (scene) => {
      drawOcean(scene);
      drawRadar(scene, 360, 640, 330);
      drawDrifters(scene);
    },
    buttons: [
      { label: T.play, color: 0x4ade80, size: 46, onClick: (s) => s.go("battleship") },
      { label: T.online, color: 0x22d3ee, onClick: () => onOnline() },
      { label: T.howTo, color: 0xfde047, size: 34, onClick: (s) => s.showHowTo() },
      { label: levelLabel, color: 0xa78bfa, size: 28, h: 84, onClick: (s) => { cycleMode(); s.relabel(); } },
    ],
    lines: () => {
      const st = readStats("battleship");
      if (!st.played) return [];
      return [`${T.wins} ${st.wins}/${st.played} · ${T.streak} ${st.streak} · ${T.best} ${st.best ?? "–"}`];
    },
    howTo: { title: T.howToTitle, steps: T.howToSteps, close: T.close },
    onBack,
  });
}
