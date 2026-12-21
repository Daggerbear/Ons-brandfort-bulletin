// src/games/glitch-guard/MapScene.js
// Stage select: pick a world (tabs), then one half of it (1-6 or 7-12).
import { STAGES, TOWER_ORDER, TOWERS, WORLDS, WORLD_SLOTS, CAMPAIGN, posOf } from "./data";
import { load, clearedCount } from "./save";
import { makeSfx, readSoundPref } from "../core/sfx";
import { tr } from "./strings";
import { addSoundToggle, backdrop, button, goTo, label, launch, panel, stars, title } from "./ui";

const W = 720;

export function makeMap(Phaser, ctx) {
  return class MapScene extends Phaser.Scene {
    constructor() {
      super("map");
    }

    create() {
      this.cameras.main.fadeIn(250, 0, 0, 0);
      backdrop(this);
      const sv = load();
      this.sv = sv;
      this.open = clearedCount(sv);
      this.sfx = makeSfx(readSoundPref("ggSound"));
      // first visit: jump to the half of the world that holds the next stage to play
      if (ctx.world == null) {
        const next = Math.min(this.open, CAMPAIGN.length - 1);
        ctx.world = Math.floor(next / 12);
        ctx.page = Math.floor((next % 12) / 6);
      }
      this.body = [];
      button(this, 72, 64, 96, 80, "←", () => goTo(this, "title"), { size: 40, color: 0x94a3b8 });
      addSoundToggle(this, this.sfx, "ggSound", 664, 62);
      title(this, W / 2, 62, tr(ctx.lang, "stages"));
      label(this, W / 2, 112, "◆ " + sv.cores + " " + tr(ctx.lang, "cores"), 26, "#facc15");
      this.tabs();
      this.show();
    }

    tabs() {
      this.tabBtns = [];
      for (let i = 0; i < WORLD_SLOTS; i++) {
        const b = button(this, 92 + i * 134, 188, 124, 68, "W" + (i + 1), () => {
          ctx.world = i;
          ctx.page = 0;
          this.show();
        }, { size: 30, color: 0x22d3ee });
        this.tabBtns.push(b);
      }
      this.worldName = label(this, W / 2, 248, "", 28, "#22d3ee");
      this.pageBtns = [0, 1].map((k) =>
        button(this, W / 2 - 90 + k * 180, 305, 164, 56, k * 6 + 1 + " – " + (k * 6 + 6), () => {
          ctx.page = k;
          this.show();
        }, { size: 26, color: 0xfacc15 })
      );
    }

    show() {
      const lang = ctx.lang, sv = this.sv, open = this.open;
      const wi = ctx.world, pg = ctx.page;
      this.body.forEach((o) => o.destroy());
      this.body = [];
      this.tabBtns.forEach((b, i) => b.setEnabled(i !== wi));
      this.pageBtns.forEach((b, k) => b.setEnabled(k !== pg));
      const world = WORLDS[wi];
      this.worldName.setText(tr(lang, "world") + " " + (wi + 1) + " · " + tr(lang, world.id));
      world.stages.slice(pg * 6, pg * 6 + 6).forEach((i, k) => {
        const st = STAGES[i], p = posOf(i);
        const y = 400 + k * 142;
        const locked = p > open;
        const col = locked ? 0x475569 : st.boss ? 0xf472b6 : 0x22d3ee;
        this.body.push(panel(this, W / 2, y, 660, 124, col, { alpha: locked ? 0.5 : 1 }));
        this.body.push(label(this, 62, y - 30, tr(lang, "stage") + " " + (p + 1) + " · " + tr(lang, st.id), 30, locked ? "#64748b" : "#ffffff", { ox: 0 }));
        const next = TOWER_ORDER.find((t) => TOWERS[t].unlockAfter === p + 1);
        const sub = locked
          ? "🔒 " + tr(lang, "locked")
          : (st.boss ? "👑 " : "") + st.waves + " " + tr(lang, "waves") + (next ? " · " + tr(lang, "clearToUnlock") + ": " + tr(lang, next) : "");
        this.body.push(label(this, 62, y + 10, sub, 21, "#94a3b8", { ox: 0, wrap: 440 }));
        if (sv.run && sv.run.si === i) this.body.push(label(this, 62, y + 38, "💾 " + tr(lang, "saved"), 20, "#4ade80", { ox: 0 }));
        this.body.push(label(this, W - 62, y, stars(sv.stars[i] || 0), 40, "#facc15", { ox: 1 }));
        if (!locked) {
          const z = this.add.zone(W / 2, y, 660, 124).setInteractive({ useHandCursor: true }).setDepth(3);
          z.on("pointerup", () => {
            this.sfx.tap();
            this.pick(i);
          });
          this.body.push(z);
        }
      });
    }

    pick(i) {
      const run = this.sv.run;
      if (run) return this.ask(i, run.si === i);
      launch(this, ctx, i, false);
    }

    // small confirm box when a saved battle exists
    ask(i, same) {
      const lang = ctx.lang;
      const D = 100;
      const objs = [];
      objs.push(this.add.rectangle(W / 2, 640, W, 1280, 0x000000, 0.8).setDepth(D).setInteractive());
      objs.push(panel(this, W / 2, 640, 600, 430, 0x22d3ee, { depth: D + 1 }));
      objs.push(label(this, W / 2, 520, "💾 " + tr(lang, "saved"), 38, "#4ade80", { depth: D + 2 }));
      if (same) {
        objs.push(button(this, W / 2, 630, 480, 96, tr(lang, "cont"), () => launch(this, ctx, i, true), { color: 0x4ade80, depth: D + 2, size: 34 }));
        objs.push(button(this, W / 2, 745, 480, 96, tr(lang, "newBattle"), () => launch(this, ctx, i, false), { depth: D + 2, size: 34 }));
      } else {
        objs.push(label(this, W / 2, 610, tr(lang, "erase"), 26, "#cbd5e1", { wrap: 500, depth: D + 2 }));
        objs.push(button(this, W / 2 - 130, 745, 230, 96, tr(lang, "start"), () => launch(this, ctx, i, false), { depth: D + 2, size: 28 }));
        objs.push(button(this, W / 2 + 130, 745, 230, 96, tr(lang, "cancel"), () => objs.forEach((o) => o.destroy()), { depth: D + 2, size: 26, color: 0x94a3b8 }));
      }
    }
  };
}
