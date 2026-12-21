// src/games/glitch-guard/overlays.js
// Pause box (shared look) and the victory / defeat screen (the shared showResults).
import { TOWER_ORDER, TOWERS, posOf } from "./data";
import { showResults } from "../core/Results";
import { tr } from "./strings";
import { button, label, panel, stars } from "./ui";

const W = 720;

export function showPause(scene, lang, handlers) {
  const D = 140;
  const objs = [];
  objs.push(scene.add.rectangle(W / 2, 640, W, 1280, 0x000000, 0.8).setDepth(D).setInteractive());
  objs.push(label(scene, W / 2, 400, tr(lang, "paused"), 70, "#ffffff", { depth: D + 1 }));
  const close = () => objs.forEach((o) => o.destroy());
  objs.push(button(scene, W / 2, 610, 520, 110, tr(lang, "resume"), () => { close(); handlers.resume(); }, { color: 0x4ade80, size: 40, depth: D + 2 }));
  objs.push(button(scene, W / 2, 750, 520, 100, tr(lang, "saveQuit"), handlers.saveQuit, { size: 34, depth: D + 2 }));
  objs.push(button(scene, W / 2, 880, 520, 100, tr(lang, "restart"), handlers.restart, { color: 0xf87171, size: 34, depth: D + 2 }));
  return close;
}

// info: { win, stars, wave, total, cores, kills, unlockedTower }
export function showResult(scene, lang, info, handlers) {
  const buttons = [];
  if (info.win && handlers.next) buttons.push({ label: tr(lang, "nextStage"), color: 0x4ade80, size: 40, onClick: handlers.next });
  if (!info.win) buttons.push({ label: tr(lang, "retry"), color: 0xfacc15, size: 40, onClick: handlers.retry });
  buttons.push({ label: tr(lang, "menu"), color: 0x94a3b8, size: 34, onClick: handlers.menu });
  const extra = info.unlockedTower ? "🔓 " + tr(lang, "unlocked") + ": " + tr(lang, info.unlockedTower) : info.kills + " " + tr(lang, "kills");
  showResults(scene, {
    title: tr(lang, info.win ? "victory" : "defeat"),
    titleColor: info.win ? "#4ade80" : "#f87171",
    score: info.win ? stars(info.stars) : info.wave + "/" + info.total,
    line1: "+" + info.cores + " ◆ " + tr(lang, "coresEarned"),
    line1Color: "#facc15",
    line2: extra,
    status: info.unlockedTower ? info.kills + " " + tr(lang, "kills") : "",
    buttons,
  });
}

export function unlockFor(si) {
  return TOWER_ORDER.find((t) => TOWERS[t].unlockAfter === posOf(si) + 1) || null;
}

// "Leave the game?" box, so a stray tap on the back arrow does not throw the player out
export function showLeave(scene, lang, onLeave) {
  const D = 150;
  const objs = [];
  objs.push(scene.add.rectangle(W / 2, 640, W, 1280, 0x000000, 0.8).setDepth(D).setInteractive());
  objs.push(panel(scene, W / 2, 640, 600, 400, 0x22d3ee, { depth: D + 1 }));
  objs.push(label(scene, W / 2, 540, tr(lang, "leaveTitle"), 38, "#ffffff", { wrap: 520, depth: D + 2 }));
  objs.push(label(scene, W / 2, 610, tr(lang, "leaveSub"), 24, "#94a3b8", { wrap: 520, depth: D + 2 }));
  const close = () => objs.forEach((x) => x.destroy());
  objs.push(button(scene, W / 2 - 130, 730, 230, 100, tr(lang, "stay"), close, { color: 0x4ade80, size: 32, depth: D + 2 }));
  objs.push(button(scene, W / 2 + 130, 730, 230, 100, tr(lang, "leave"), onLeave, { color: 0xf87171, size: 32, depth: D + 2 }));
  return close;
}
