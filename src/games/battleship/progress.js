// src/games/battleship/progress.js
// Which enemy level you play against, and your stats. Kept on this phone for now.
import { LEVEL_COUNT } from "./engine";
import { recordResult } from "../core/stats";

const MODES = ["auto", "1", "2", "3", "4", "5"];

const get = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v == null ? d : v;
  } catch {
    return d;
  }
};
const put = (k, v) => {
  try {
    localStorage.setItem(k, String(v));
  } catch {}
};

export const getMode = () => (MODES.includes(get("bsMode", "auto")) ? get("bsMode", "auto") : "auto");
export const getAuto = () => Math.min(LEVEL_COUNT, Math.max(1, Number(get("bsAutoLevel", "1")) || 1));
export const effectiveLevel = () => (getMode() === "auto" ? getAuto() : Number(getMode()));

export function cycleMode() {
  const next = MODES[(MODES.indexOf(getMode()) + 1) % MODES.length];
  put("bsMode", next);
  return next;
}

// called when a match ends. In Auto mode every win makes the enemy tougher.
export function finishMatch(won, shots) {
  let leveledUp = false;
  if (won && getMode() === "auto" && getAuto() < LEVEL_COUNT) {
    put("bsAutoLevel", getAuto() + 1);
    leveledUp = true;
  }
  const stats = recordResult("battleship", { won, score: won ? shots : null });
  return { level: effectiveLevel(), leveledUp, stats };
}
