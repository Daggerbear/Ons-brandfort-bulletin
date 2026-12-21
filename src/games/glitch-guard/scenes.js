// src/games/glitch-guard/scenes.js
import { makeBoot } from "./BootScene";
import { makeGuardTitle } from "./title";
import { makeMap } from "./MapScene";
import { makeWorkshop } from "./WorkshopScene";
import { makeBattle } from "./BattleScene";

// ctx: { lang, exit() }. The boot scene is first, it loads the art and opens the title.
export function makeScenes(Phaser, ctx) {
  return [makeBoot(Phaser, ctx), makeGuardTitle(Phaser, ctx), makeMap(Phaser, ctx), makeWorkshop(Phaser, ctx), makeBattle(Phaser, ctx)];
}
