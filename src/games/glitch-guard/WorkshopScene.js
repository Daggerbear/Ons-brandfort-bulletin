// src/games/glitch-guard/WorkshopScene.js
// Permanent upgrades bought with Cores. Two pages of five.
import { WORKSHOP, WS_COST, WS_MAX } from "./data";
import { load, write } from "./save";
import { makeSfx, readSoundPref } from "../core/sfx";
import { tr } from "./strings";
import { addSoundToggle, backdrop, button, goTo, label, panel, title } from "./ui";

const W = 720;
const PER_PAGE = 5;

export function makeWorkshop(Phaser, ctx) {
  return class WorkshopScene extends Phaser.Scene {
    constructor() {
      super("workshop");
    }

    create() {
      this.cameras.main.fadeIn(250, 0, 0, 0);
      backdrop(this);
      this.sv = load();
      this.lang = ctx.lang;
      this.page = 0;
      this.sfx = makeSfx(readSoundPref("ggSound"));
      button(this, 72, 64, 96, 80, "←", () => goTo(this, "title"), { size: 40, color: 0x94a3b8 });
      addSoundToggle(this, this.sfx, "ggSound", 664, 62);
      title(this, W / 2, 62, tr(this.lang, "workshop"));
      this.coreText = label(this, W / 2, 130, "", 34, "#facc15");
      label(this, W / 2, 176, tr(this.lang, "wsHelp"), 22, "#94a3b8");
      this.body = [];
      this.rows = [];
      this.prev = button(this, 150, 1222, 190, 80, "◀", () => this.go(-1), { size: 34, color: 0x94a3b8 });
      this.next = button(this, W - 150, 1222, 190, 80, "▶", () => this.go(1), { size: 34, color: 0x94a3b8 });
      this.pageTxt = label(this, W / 2, 1222, "", 28, "#cbd5e1");
      this.render();
    }

    go(d) {
      const pages = Math.ceil(WORKSHOP.length / PER_PAGE);
      this.page = Math.max(0, Math.min(pages - 1, this.page + d));
      this.render();
    }

    render() {
      this.body.forEach((o) => o.destroy());
      this.body = [];
      this.rows = [];
      const pages = Math.ceil(WORKSHOP.length / PER_PAGE);
      this.pageTxt.setText(tr(this.lang, "page") + " " + (this.page + 1) + "/" + pages);
      this.prev.setEnabled(this.page > 0);
      this.next.setEnabled(this.page < pages - 1);
      WORKSHOP.slice(this.page * PER_PAGE, this.page * PER_PAGE + PER_PAGE).forEach((id, i) => this.rows.push(this.row(id, 300 + i * 176)));
      this.refresh();
    }

    row(id, y) {
      const lang = this.lang;
      this.body.push(panel(this, W / 2, y, 660, 154, 0xfacc15, { alpha: 1 }));
      this.body.push(label(this, 52, y - 44, tr(lang, id), 30, "#ffffff", { ox: 0 }));
      this.body.push(label(this, 52, y - 6, tr(lang, id + "D"), 20, "#94a3b8", { ox: 0, wrap: 390 }));
      const pips = label(this, 52, y + 44, "", 28, "#facc15", { ox: 0 });
      const btn = button(this, W - 150, y, 220, 96, "", () => this.buy(id), { color: 0xfacc15, size: 28 });
      this.body.push(pips, btn);
      return { id, pips, btn };
    }

    refresh() {
      const lang = this.lang;
      this.coreText.setText("◆ " + this.sv.cores + " " + tr(lang, "cores"));
      for (const r of this.rows) {
        const lv = this.sv.ws[r.id] || 0;
        r.pips.setText("■".repeat(lv) + "□".repeat(WS_MAX - lv));
        if (lv >= WS_MAX) {
          r.btn.setText(tr(lang, "max"));
          r.btn.setEnabled(false);
        } else {
          const c = WS_COST[lv];
          r.btn.setText(tr(lang, "buy") + " ◆" + c);
          r.btn.setEnabled(this.sv.cores >= c);
        }
      }
    }

    buy(id) {
      const lv = this.sv.ws[id] || 0;
      if (lv >= WS_MAX || this.sv.cores < WS_COST[lv]) return;
      this.sv.cores -= WS_COST[lv];
      this.sv.ws[id] = lv + 1;
      write(this.sv);
      this.sfx.power();
      this.refresh();
    }
  };
}
