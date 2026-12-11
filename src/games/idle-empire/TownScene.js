// src/games/idle-empire/TownScene.js
// The camp: a top-down base with nine buildings, survivors, raiders and supply drones.
import { BUILDINGS, RES_ICON, CUSTOM_SPRITES } from "./data";
import { fmt, derive, isAvailable, crewTotal } from "./engine";
import { STR } from "./strings";
import { PALETTES, drawBuilding, drawPad, drawFigure, drawRaider, drawDrone, tierOf } from "./art";
import { FONT } from "../core/ui";
import { burst, floatText, shake, haptic } from "../core/juice";

export const TOWN_W = 720;
export const TOWN_H = 680;
const W = TOWN_W;
const H = TOWN_H;

// where each building stands (x = centre, y = its feet). Same order as BUILDINGS.
const PLOTS = [
  { x: 360, y: 352 }, // HQ
  { x: 615, y: 352 }, // farm
  { x: 100, y: 352 }, // well
  { x: 590, y: 205 }, // mill
  { x: 615, y: 585 }, // scrapyard
  { x: 130, y: 205 }, // generator
  { x: 105, y: 585 }, // barracks
  { x: 265, y: 585 }, // lab
  { x: 455, y: 585 }, // tower
];
// roads the survivors walk along: [x1, y1, x2, y2]
const WALKS = [[100, 375, 620, 375], [130, 222, 590, 222], [100, 605, 630, 605], [360, 70, 360, 650]];
const LIFE = 14;
// how big each picture is drawn, and how big its tap area is
const SIZES = { hq: { w: 262, zw: 230, zh: 150 }, tower: { w: 190, zw: 120, zh: 150 }, def: { w: 172, zw: 150, zh: 115 } };
const SECTOR_TINT = [0xffffff, 0xd6dccd, 0xc9dcff, 0xffb9a0]; // gives your pictures a different mood in each sector
const GROW = [0.94, 1, 1.04, 1.08, 1.12]; // pictures swell a little as the building levels up

const lerp = (a, b, t) => a + (b - a) * t;

// opts: { store, sfx, lang }
export function makeTownScene(Phaser, opts) {
  const { store, sfx } = opts;
  const T = STR[opts.lang === "af" ? "af" : "en"];
  const L = opts.lang === "af" ? "af" : "en";
  const font = (size, color = "#ffffff") => ({ fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: "bold" });

  class TownScene extends Phaser.Scene {
    constructor() {
      super("town");
    }

    preload() {
      CUSTOM_SPRITES.forEach((k) => this.load.image(`cs_${k}`, `/games/idle-empire/${k}.png`));
    }

    create() {
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.sector = -1;
      this.pal = PALETTES[0];
      this.popT = BUILDINGS.map(() => 0);
      this.smokeT = 0;
      this.raidObjs = null;
      this.droneObj = null;

      this.bg = this.add.graphics().setDepth(0);

      // one drawing, one tap area and one name plate for each building
      this.plots = BUILDINGS.map((b, i) => {
        const p = PLOTS[i];
        const g = this.add.graphics({ x: p.x, y: p.y }).setDepth(10 + p.y / 100);
        const useImg = CUSTOM_SPRITES.includes(b.key) && this.textures.exists(`cs_${b.key}`);
        const sz = SIZES[b.key] || SIZES.def;
        let img = null;
        let base = 1;
        if (useImg) {
          img = this.add.image(p.x, p.y + 4, `cs_${b.key}`).setOrigin(0.5, 1).setDepth(10 + p.y / 100 + 0.01);
          base = sz.w / img.width;
          img.setScale(base);
        }
        const plate = this.add
          .text(p.x, p.y + 6, "", { ...font(17), backgroundColor: "#000000b3", padding: { x: 7, y: 3 } })
          .setOrigin(0.5, 0)
          .setDepth(40);
        const zone = this.add.zone(p.x, p.y - sz.zh / 2 - 8, sz.zw, sz.zh).setInteractive({ useHandCursor: true }).setDepth(45);
        zone.on("pointerdown", () => this.tapBuilding(i));
        return { g, img, plate, zone, sz, base, rest: base, sig: "" };
      });

      this.ring = this.add.graphics().setDepth(39);
      this.beam = this.add.graphics().setDepth(38);
      this.walkers = Array.from({ length: 10 }, (_, i) => {
        const g = this.add.graphics().setVisible(false);
        drawFigure(g, [0xe8c39e, 0xc99a73, 0xf0d2b0][i % 3], [0x4b5563, 0x7c2d12, 0x14532d, 0x1e3a8a][i % 4]);
        g.setScale(1.4);
        return { g, line: i % WALKS.length, phase: (i * 0.173) % 1, speed: 0.012 + (i % 4) * 0.004 };
      });

      this.storm = this.add.rectangle(W / 2, H / 2, W, H, 0xd9a441, 0).setDepth(60);
      this.dust = this.add.graphics().setDepth(61);
      this.charge = this.add.rectangle(W / 2, H / 2, W - 8, H - 8).setStrokeStyle(8, 0x22d3ee, 0).setDepth(62);
      this.banner = this.add.text(W / 2, 28, "", { ...font(24), align: "center", wordWrap: { width: 640 } }).setOrigin(0.5, 0).setDepth(70);
      this.banner.setStroke("#000000", 6);
      this.comboText = this.add.text(W - 14, 56, "", font(28, "#fde047")).setOrigin(1, 0).setDepth(70);
      this.hint = this.add.text(W / 2, 640, T.tapHint, font(32)).setOrigin(0.5).setDepth(70);
      this.hint.setStroke("#000000", 6);
      this.tweens.add({ targets: this.hint, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });

      this.input.on("pointerdown", (p, over) => {
        if (over && over.length) return;
        this.tapGround(p);
      });
    }

    // ---------- the ground, roads and fence for the current sector ----------
    drawWorld(k) {
      const g = this.bg;
      const p = PALETTES[k];
      g.clear();
      g.fillStyle(p.ground, 1);
      g.fillRect(0, 0, W, H);
      for (let n = 0; n < 70; n++) {
        g.fillStyle(p.ground2, 0.55);
        g.fillRect((n * 137) % (W - 40), (n * 251) % (H - 20), 24 + ((n * 13) % 44), 8 + ((n * 7) % 16));
      }
      if (k === 2) {
        for (let n = 0; n < 16; n++) {
          g.fillStyle(0xffffff, 0.55);
          g.fillEllipse(30 + ((n * 211) % 660), 60 + ((n * 97) % 580), 60 + ((n * 23) % 50), 18);
        }
      }
      if (k === 3) {
        g.lineStyle(4, p.glow, 0.45);
        for (let n = 0; n < 9; n++) {
          const x = 40 + ((n * 173) % 640);
          const y = 60 + ((n * 131) % 560);
          g.lineBetween(x, y, x + 34, y + 20);
          g.lineBetween(x + 34, y + 20, x + 20, y + 52);
        }
      }
      // roads
      const road = (x, y, w, h) => {
        g.fillStyle(p.road, 1);
        g.fillRect(x, y, w, h);
        g.fillStyle(p.dark, 0.25);
        g.fillRect(x, y, w, 3);
        g.fillRect(x, y + h - 3, w, 3);
      };
      road(340, 40, 40, 620);
      road(80, 208, 560, 26);
      road(60, 360, 600, 30);
      road(60, 590, 600, 30);
      // fence with two gates
      g.fillStyle(p.fence, 1);
      for (let x = 20; x <= 700; x += 22) {
        if (x > 322 && x < 398) continue;
        g.fillRect(x, 36, 6, 18);
        g.fillRect(x, 646, 6, 18);
      }
      for (let y = 36; y <= 660; y += 22) {
        g.fillRect(16, y, 6, 18);
        g.fillRect(698, y, 6, 18);
      }
      g.fillStyle(p.fence, 0.7);
      g.fillRect(20, 44, 302, 3);
      g.fillRect(398, 44, 302, 3);
      g.fillRect(20, 654, 302, 3);
      g.fillRect(398, 654, 302, 3);
      g.fillStyle(p.accent, 1);
      g.fillRect(322, 30, 8, 30);
      g.fillRect(390, 30, 8, 30);
      g.fillRect(322, 640, 8, 30);
      g.fillRect(390, 640, 8, 30);
      // scrap and barrels in the corners
      [[40, 640], [660, 640], [40, 70], [670, 70]].forEach(([x, y], n) => {
        g.fillStyle(p.wall2, 1);
        g.fillRect(x - 14, y - 8, 30, 12);
        g.fillStyle(p.roof, 1);
        g.fillRect(x - 4, y - 18, 14, 12);
        g.fillStyle(p.accent, 1);
        g.fillRect(x + 12 + n, y - 14, 8, 10);
      });
      this.pal = p;
    }

    setSector(k) {
      this.sector = k;
      this.drawWorld(k);
      this.plots.forEach((pl) => (pl.sig = ""));
    }

    // a little squash and stretch on a building
    // Always measured from the building's resting size (pl.rest), never from its current size.
    // Before, a quick second tap started from the already-stretched size and every tap added a little more, so a sprite could take over the screen.
    bump(pl, big = 1.1) {
      const o = pl.img || pl.g;
      const rest = pl.img ? pl.rest : 1;
      this.tweens.killTweensOf(o);
      o.setScale(rest);
      this.tweens.add({
        targets: o,
        scaleX: rest * (1 + (big - 1) / 2),
        scaleY: rest * big,
        duration: 110,
        yoyo: true,
        ease: "Back.easeOut",
        onComplete: () => o.setScale(rest),
      });
    }

    // ---------- touches ----------
    tapBuilding(i) {
      const s = store.s;
      const b = BUILDINGS[i];
      const pl = this.plots[i];
      store.select(i);
      sfx.pop(4);
      haptic(4);
      this.bump(pl, 1.08);
      if (b.res && s.sec[s.cur].lv[i] > 0) {
        const out = store.tap(b.res);
        if (out) {
          const p = PLOTS[i];
          floatText(this, p.x, p.y - 110, `+${fmt(out.amount, true)} ${RES_ICON[out.res]}`, "#fde68a", 28);
          burst(this, p.x, p.y - 60, this.pal.glow, 5);
        }
      }
    }

    tapGround(p) {
      const out = store.tap(null);
      if (!out) return;
      this.hint.setVisible(false);
      sfx.pop(Math.min(12, store.combo / 5));
      haptic(3);
      floatText(this, p.x, p.y - 20, `+${fmt(out.amount, true)} ${RES_ICON[out.res]}`, "#fde68a", 26 + Math.min(12, store.combo / 5));
      burst(this, p.x, p.y, this.pal.glow, 4);
    }

    tapRaider(j) {
      const o = this.raidObjs && this.raidObjs[j];
      if (!o) return;
      const out = store.raidHit(j);
      if (!out) return;
      o.hitUntil = this.time.now + 120;
      sfx.hit();
      haptic(10);
      burst(this, o.x, o.y - 30, 0xef4444, out.killed ? 12 : 4);
      floatText(this, o.x, o.y - 70, out.killed ? "💥" : "-1", "#fecaca", out.killed ? 40 : 28);
      if (out.won) {
        shake(this, 160, 0.006);
        sfx.win();
      }
    }

    tapDrone() {
      const res = store.droneTap();
      if (!res) return;
      const x = this.droneObj ? this.droneObj.x : W / 2;
      const y = this.droneObj ? this.droneObj.y : 120;
      burst(this, x, y, 0xfde047, 26);
      shake(this, 160, 0.008);
      sfx.win();
      haptic([20, 30, 20]);
      let msg = res.kind === "frenzy" ? T.frenzy : T.tapfx;
      if (res.kind === "lump") msg = T.drone.replace("{n}", fmt(Object.values(res.got).reduce((a, b) => a + b, 0)));
      floatText(this, W / 2, 180, msg, "#fde047", 30);
    }

    // ---------- things that come and go ----------
    syncRaid(s, time) {
      if (s.raid && !this.raidObjs) {
        this.raidObjs = s.raid.hp.map((_, j) => {
          const g = this.add.graphics().setDepth(48);
          g.setScale(1.7);
          const bar = this.add.graphics().setDepth(49);
          const zone = this.add.zone(0, 0, 90, 110).setInteractive({ useHandCursor: true }).setDepth(50);
          zone.on("pointerdown", () => this.tapRaider(j));
          const n = s.raid.hp.length;
          return { g, bar, zone, x: 360 + (j - (n - 1) / 2) * 78, y: 70, hitUntil: 0, wasAlive: true };
        });
        sfx.life();
        shake(this, 200, 0.006);
      }
      if (!s.raid && this.raidObjs) {
        this.raidObjs.forEach((o) => {
          o.g.destroy();
          o.bar.destroy();
          o.zone.destroy();
        });
        this.raidObjs = null;
        return;
      }
      if (s.raid && this.raidObjs) {
        const prog = 1 - s.raid.life / LIFE;
        this.raidObjs.forEach((o, j) => {
          const hp = s.raid.hp[j];
          const alive = hp > 0;
          o.g.setVisible(alive);
          o.bar.setVisible(alive);
          if (o.wasAlive !== alive) {
            o.wasAlive = alive;
            if (alive) o.zone.setInteractive({ useHandCursor: true });
            else o.zone.disableInteractive();
          }
          if (!alive) return;
          o.y = lerp(80, 300, prog) + Math.sin(time / 180 + j) * 4;
          const x = o.x + Math.sin(time / 260 + j * 2) * 8;
          drawRaider(o.g, time < o.hitUntil);
          o.g.setPosition(x, o.y);
          o.zone.setPosition(x, o.y - 30);
          o.bar.clear();
          o.bar.fillStyle(0x000000, 0.7);
          o.bar.fillRect(x - 24, o.y - 76, 48, 8);
          o.bar.fillStyle(0xef4444, 1);
          o.bar.fillRect(x - 23, o.y - 75, 46 * (hp / s.raid.max), 6);
        });
      }
    }

    syncDrone(s) {
      if (s.drone && !this.droneObj) {
        const g = this.add.graphics().setDepth(80);
        drawDrone(g, this.pal);
        g.setScale(2.2);
        g.setPosition(s.drone.x * W, 70 + s.drone.y * 300);
        const zone = this.add.zone(g.x, g.y, 120, 110).setInteractive({ useHandCursor: true }).setDepth(81);
        zone.on("pointerdown", () => this.tapDrone());
        this.tweens.add({ targets: [g, zone], y: g.y - 22, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.tweens.add({ targets: g, angle: 8, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.droneObj = { g, zone, x: g.x, y: g.y };
        sfx.power();
      } else if (!s.drone && this.droneObj) {
        this.tweens.killTweensOf([this.droneObj.g, this.droneObj.zone]);
        this.droneObj.g.destroy();
        this.droneObj.zone.destroy();
        this.droneObj = null;
      }
    }

    // ---------- every frame ----------
    update(time, delta) {
      const s = store.s;
      const dt = delta / 1000;
      const k = s.cur;
      if (this.sector !== k) this.setSector(k);
      const d = derive(s);
      const p = this.pal;

      // buildings: redraw only when something about them changed
      BUILDINGS.forEach((b, i) => {
        const pl = this.plots[i];
        const lv = s.sec[k].lv[i];
        const open = isAvailable(s, k, i);
        const sig = `${tierOf(lv)}|${lv}|${open}|${k}`;
        if (sig !== pl.sig) {
          const grew = pl.sig !== "" && pl.sig.split("|")[1] !== String(lv);
          pl.sig = sig;
          if (pl.img) {
            pl.g.clear();
            if (!open) drawPad(pl.g, p, true);
            else {
              pl.g.fillStyle(0x000000, 0.22);
              pl.g.fillEllipse(0, -6, pl.sz.w * 0.78, 30);
            }
            pl.img.setVisible(open).setAlpha(lv > 0 ? 1 : 0.4).setTint(SECTOR_TINT[k]);
            pl.rest = pl.base * GROW[tierOf(lv)];
            pl.img.setScale(pl.rest);
          } else if (!open) {
            pl.g.clear();
            drawPad(pl.g, p, true);
          } else {
            drawBuilding(pl.g, b.key, tierOf(lv), p);
          }
          pl.plate.setText(!open ? `🔒 ${T.needHq.replace("{n}", b.hq)}` : lv > 0 ? `${b.name[L]} · ${T.lvl} ${lv}` : `${T.build} ${b.name[L]}`);
          pl.plate.setAlpha(open ? 1 : 0.65);
          if (grew) {
            this.bump(pl, 1.14);
            burst(this, PLOTS[i].x, PLOTS[i].y - 50, p.glow, 8);
            sfx.pop(8);
          }
        }
        if (open && lv > 0 && b.res) {
          // little supplies pop out of buildings that are working
          this.popT[i] += dt;
          const every = Math.min(3, Math.max(0.6, 3 - Math.log10(d.per[k][i] + 1) * 0.4));
          if (this.popT[i] > every && s.fx.storm <= 0) {
            this.popT[i] = 0;
            const e = this.add.text(PLOTS[i].x + (Math.random() - 0.5) * 40, PLOTS[i].y - 90, RES_ICON[b.res], { fontSize: "24px" }).setOrigin(0.5).setDepth(55);
            this.tweens.add({ targets: e, y: e.y - 36, alpha: 0, duration: 1000, onComplete: () => e.destroy() });
          }
        }
      });

      // selection ring
      this.ring.clear();
      const sel = store.sel.i;
      if (sel != null) {
        const q = PLOTS[sel];
        this.ring.lineStyle(4, p.glow, 0.5 + 0.4 * Math.sin(time / 220));
        const z = this.plots[sel].sz;
        this.ring.strokeRoundedRect(q.x - z.zw / 2 - 5, q.y - z.zh - 14, z.zw + 10, z.zh + 22, 10);
      }

      // generator smoke and the tower's searchlight
      if (s.sec[k].lv[5] > 0) {
        this.smokeT += dt;
        if (this.smokeT > 0.55) {
          this.smokeT = 0;
          const c = this.add.circle(PLOTS[5].x - 40 + Math.random() * 30, PLOTS[5].y - (this.plots[5].img ? 118 : 74), 7, 0xd1d5db, 0.55).setDepth(56);
          this.tweens.add({ targets: c, y: c.y - 50, x: c.x + 12, scale: 2.2, alpha: 0, duration: 1600, onComplete: () => c.destroy() });
        }
      }
      this.beam.clear();
      if (s.sec[k].lv[8] > 0) {
        const a = -Math.PI / 2 + Math.sin(time / 900) * 1.0;
        const bx = PLOTS[8].x;
        const by = PLOTS[8].y - (this.plots[8].img ? 150 : 92);
        this.beam.fillStyle(0xfff3b0, 0.16);
        this.beam.fillTriangle(bx, by, bx + Math.cos(a - 0.14) * 280, by + Math.sin(a - 0.14) * 280, bx + Math.cos(a + 0.14) * 280, by + Math.sin(a + 0.14) * 280);
      }

      // survivors walking the roads
      const n = Math.min(10, 2 + crewTotal(s));
      this.walkers.forEach((w, j) => {
        w.g.setVisible(j < n);
        if (j >= n) return;
        w.phase = (w.phase + w.speed * dt) % 2;
        const t = w.phase < 1 ? w.phase : 2 - w.phase;
        const r = WALKS[w.line];
        const x = lerp(r[0], r[2], t);
        const y = lerp(r[1], r[3], t);
        w.g.setPosition(x, y + Math.sin(time / 120 + j) * 1.5);
        w.g.setDepth(10 + y / 100);
      });

      // events: sandstorm, charge, banners
      const storm = s.fx.storm > 0;
      this.storm.setAlpha(storm ? 0.3 : 0);
      this.dust.clear();
      if (storm) {
        this.dust.lineStyle(3, 0xf5deb3, 0.5);
        for (let n2 = 0; n2 < 22; n2++) {
          const x = ((n2 * 97 + time * 0.9) % (W + 120)) - 60;
          const y = (n2 * 61) % H;
          this.dust.lineBetween(x, y, x + 60, y + 14);
        }
      }
      this.charge.setStrokeStyle(8, 0x22d3ee, s.fx.charge > 0 ? 0.55 + 0.35 * Math.sin(time / 120) : 0);
      let banner = "";
      let color = "#fde047";
      if (s.raid) {
        banner = `⚔️ ${T.raid}`;
        color = "#fca5a5";
      } else if (storm) {
        banner = `🌪️ ${T.storm} (${Math.ceil(s.fx.storm)}s)`;
        color = "#fed7aa";
      } else if (s.fx.frenzy > 0) banner = `✨ ${T.frenzy} (${Math.ceil(s.fx.frenzy)}s)`;
      else if (s.fx.tapfx > 0) banner = `👆 ${T.tapfx} (${Math.ceil(s.fx.tapfx)}s)`;
      else if (s.fx.boom > 0) banner = `🛒 ${T.boom} (${Math.ceil(s.fx.boom)}s)`;
      else if (s.fx.charge > 0) {
        banner = `⚡ ${T.chargeOn} (${Math.ceil(s.fx.charge)}s)`;
        color = "#a5f3fc";
      }
      this.banner.setText(banner).setColor(color);
      this.comboText.setText(store.combo > 6 ? `🔥 x${(1 + Math.min(2, store.combo / 30)).toFixed(1)}` : "");
      if (s.taps > 0) this.hint.setVisible(false);

      this.syncRaid(s, time);
      this.syncDrone(s);
    }
  }

  return TownScene;
}
