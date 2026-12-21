// src/games/glitch-guard/BattleScene.js
import { W, TILE, MAP_Y, PANEL_Y, ROWS, STAGES, TOWERS, TOWER_ORDER, CAMPAIGN, posOf, wsMods } from "./data";
import { newRun, step, build, upgrade, upgradeCost, canBranch, nextStat, sell, sellValue, sendWave, previewNext, towerAt, towerStat, spotXY, drain, starsFor, snapshot } from "./engine";
import { drawMap, drawTower, drawEnemy, drawFx, drawRange, drawShadow, drawEnemyBars } from "./draw";
import { buildMapArt, walkFrame, ENEMY_ART, TOWER_ICON } from "./art";
import { load, write, clearedCount } from "./save";
import { tr } from "./strings";
import { makeSfx, readSoundPref } from "../core/sfx";
import { addSoundToggle, button, goTo, label, buzz, launch, panel } from "./ui";
import { skinOn } from "../core/uiSkin";
import { showPause, showResult, unlockFor } from "./overlays";

const STEP = 1 / 30;
const fmt = (n) => String(Math.round(n * 10) / 10);

export function makeBattle(Phaser, ctx) {
  return class BattleScene extends Phaser.Scene {
    constructor() {
      super("battle");
    }

    init(data) {
      // the shared goTo cannot carry data, so launch() leaves it in ctx
      const d = data && data.si != null ? data : ctx.launch || { si: 0, resume: false };
      ctx.launch = null;
      this.si = d.si || 0;
      this.resume = !!d.resume;
    }

    create() {
      const sv = load();
      this.lang = ctx.lang;
      this.cameras.main.fadeIn(250, 0, 0, 0);
      this.sfx = makeSfx(readSoundPref("ggSound"));
      this.sinceSave = 0;
      this.lastPop = 0;
      this.cleared = clearedCount(sv);
      const si = this.si;
      if (this.resume && sv.run && sv.run.si === si) this.s = sv.run.s;
      else {
        this.s = newRun(si, wsMods(sv.ws));
        sv.run = null;
        write(sv);
      }
      this.s.ev = [];
      this.sel = null;
      this.speed = 1;
      this.acc = 0;
      this.paused = false;
      this.ended = false;
      this.fx = [];
      this.ang = {};
      this.floats = 0;
      this.panel = [];
      this.cards = [];
      this.last = {};

      this.add.rectangle(W / 2, 640, W, 1280, 0x050d1c).setDepth(-5);
      this.art = !!(ctx.art && ctx.art.ok);
      if (this.art) buildMapArt(this, si);
      else {
        this.mapG = this.add.graphics().setPosition(0, MAP_Y).setDepth(0);
        drawMap(this.mapG, si);
      }
      this.dynG = this.add.graphics().setPosition(0, MAP_Y).setDepth(5);
      this.fxG = this.add.graphics().setPosition(0, MAP_Y).setDepth(9);
      this.eImgs = new Map();
      this.tImgs = new Map();

      // tap targets: empty map = deselect, each spot = select
      const bgz = this.add.rectangle(W / 2, MAP_Y + (ROWS * TILE) / 2, W, ROWS * TILE, 0x000000, 0.001).setDepth(1).setInteractive();
      bgz.on("pointerup", () => this.select(null));
      STAGES[si].spots.forEach((_, i) => {
        const p = spotXY(this.s, i);
        const z = this.add.rectangle(p.x, p.y + MAP_Y, TILE, TILE, 0x000000, 0.001).setDepth(2).setInteractive();
        z.on("pointerup", () => this.select(this.sel === i ? null : i));
      });

      this.buildHud();
      this.buildIdle();
      this.buildPanel();

      this.registry.set("saveNow", () => this.saveRun());
      this.events.once("shutdown", () => this.registry.set("saveNow", null));
    }

    // ---------- HUD ----------
    buildHud() {
      this.skin = skinOn(this);
      this.add.rectangle(W / 2, MAP_Y / 2, W, MAP_Y, 0x050d1c).setDepth(20);
      this.add.rectangle(W / 2, PANEL_Y + 100, W, 200, 0x050d1c).setDepth(20);
      if (this.skin) {
        // stone frames over the top bar and the bottom panel
        panel(this, W / 2, MAP_Y / 2 - 8, W + 20, MAP_Y + 16, 0x475569, { depth: 20.5 });
        panel(this, W / 2, PANEL_Y + 108, W + 20, 224, 0x475569, { depth: 20.5 });
      } else {
        this.add.rectangle(W / 2, PANEL_Y, W, 3, 0x22d3ee, 0.6).setDepth(21);
        this.add.rectangle(W / 2, MAP_Y, W, 3, 0x22d3ee, 0.6).setDepth(21);
      }
      button(this, 62, 60, 88, 80, "II", () => this.pause(), { size: 32, color: 0x94a3b8, depth: 30 });
      this.waveTxt = label(this, 232, 38, "", 28, "#ffffff", { depth: 30 });
      if (this.skin) {
        // real icons instead of emoji: red cross = lives, gold gem = coins
        this.add.image(206, 86, "pa", "cross_red").setScale(3).setDepth(31);
        this.add.image(352, 60, "pa", "gem_gold").setScale(3).setDepth(31);
        this.livesTxt = label(this, 232, 86, "", 32, "#ffffff", { ox: 0, depth: 30 });
        this.coinsTxt = label(this, 380, 60, "", 34, "#facc15", { ox: 0, depth: 30 });
      } else {
        this.livesTxt = label(this, 232, 86, "", 30, "#f87171", { depth: 30 });
        this.coinsTxt = label(this, 400, 60, "", 34, "#facc15", { depth: 30 });
      }
      addSoundToggle(this, this.sfx, "ggSound", 540, 60);
      this.speedBtn = button(this, 632, 60, 150, 80, "▶ 1x", () => {
        this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
        this.speedBtn.setText("▶ " + this.speed + "x");
      }, { size: 30, color: 0xfacc15, depth: 30 });
    }

    refreshHud() {
      const s = this.s, L = this.last;
      const total = STAGES[this.si].waves;
      const w = tr(this.lang, "wave") + " " + Math.max(1, s.wave + 1) + "/" + total;
      if (L.w !== w) { L.w = w; this.waveTxt.setText(w); }
      const lv = (this.skin ? "" : "❤ ") + s.lives;
      if (L.l !== lv) { L.l = lv; this.livesTxt.setText(lv); }
      const c = (this.skin ? "" : "🪙 ") + Math.floor(s.coins);
      if (L.c !== c) { L.c = c; this.coinsTxt.setText(c); }
    }

    // ---------- idle panel (nothing selected) ----------
    buildIdle() {
      this.idle = [];
      this.idleA = label(this, 30, 1118, "", 26, "#ffffff", { ox: 0, depth: 30 });
      this.idleB = label(this, 30, 1180, "", 22, "#94a3b8", { ox: 0, wrap: 360, depth: 30 });
      this.sendBtn = button(this, W - 190, 1180, 330, 120, "", () => {
        const b = sendWave(this.s);
        this.sfx.tap();
        buzz(15);
        if (b > 0) this.toast("+" + b + " 🪙");
      }, { color: 0x4ade80, size: 28, depth: 30 });
      this.idle = [this.idleA, this.idleB, this.sendBtn];
    }

    refreshIdle() {
      if (this.sel != null) return;
      const s = this.s, lang = this.lang, total = STAGES[this.si].waves;
      const p = previewNext(s);
      const head = p ? tr(lang, "next") + ": " + tr(lang, "wave") + " " + p.n + "/" + total : tr(lang, "wave") + " " + total + "/" + total;
      const list = p ? p.list.map((x) => x.count + "× " + tr(lang, x.type)).join("  ·  ") : "";
      if (this.last.ia !== head) { this.last.ia = head; this.idleA.setText(head); }
      if (this.last.ib !== list) { this.last.ib = list; this.idleB.setText(list); }
      const prep = s.phase === "prep";
      const txt = prep ? tr(lang, "sendWave") + "  +" + Math.max(0, Math.floor(s.prepT)) : tr(lang, "fighting");
      if (this.last.sb !== txt) { this.last.sb = txt; this.sendBtn.setText(txt); }
      this.sendBtn.setEnabled(prep && !s.over);
    }

    idleShow(on) {
      this.idleA.setVisible(on);
      this.idleB.setVisible(on);
      this.sendBtn.setVisible(on);
    }

    // ---------- build / tower panel ----------
    select(i) {
      if (this.paused || this.ended) return;
      this.sel = i;
      buzz(8);
      this.buildPanel();
    }

    buildPanel() {
      this.panel.forEach((o) => o.destroy());
      this.panel = [];
      this.cards = [];
      this.tw = null;
      const s = this.s, lang = this.lang;
      if (this.sel == null) {
        this.idleShow(true);
        return;
      }
      this.idleShow(false);
      const t = towerAt(s, this.sel);
      if (!t) {
        this.panel.push(label(this, 30, 1100, tr(lang, "build"), 22, "#94a3b8", { ox: 0, depth: 30 }));
        const types = TOWER_ORDER.filter((x) => TOWERS[x].unlockAfter <= this.cleared);
        const n = types.length, gap = 6;
        const cw = Math.min(128, Math.floor((690 - (n - 1) * gap) / n));
        const x0 = (W - (n * cw + (n - 1) * gap)) / 2 + cw / 2;
        types.forEach((type, k) => {
          const x = x0 + k * (cw + gap);
          const col = TOWERS[type].color;
          const sk = this.skin;
          const card = button(this, x, 1190, cw, 140, "", () => this.doBuild(type), { color: col, depth: 30, variant: "cream" });
          const ink = sk ? "#4a2e12" : "#ffffff";
          const stroke = (tx) => (sk ? tx : tx.setStroke("#0b1020", 4));
          const icon = this.art
            ? this.add.image(x, 1146, "tt", TOWER_ICON[type]).setScale(3.2).setDepth(33)
            : this.add.circle(x, 1144, 15, col, 1).setDepth(33);
          const nm = stroke(label(this, x, 1190, tr(lang, type + "S"), 15, ink, { depth: 33 }));
          const gem = sk ? this.add.image(x - 22, 1224, "pa", "gem_gold").setScale(2).setDepth(33) : null;
          const ct = stroke(label(this, sk ? x + 10 : x, 1224, (sk ? "" : "🪙") + TOWERS[type].cost, 20, ink, { depth: 33 }));
          if (gem) this.panel.push(gem);
          this.panel.push(card, icon, nm, ct);
          this.cards.push({ type, b: card, parts: gem ? [icon, nm, ct, gem] : [icon, nm, ct] });
        });
      } else {
        const L = towerStat(s, t);
        const N = nextStat(s, t);
        const branching = canBranch(t);
        const brName = t.br ? " · " + tr(lang, t.type + "_" + t.br) : "";
        this.panel.push(label(this, 30, 1112, tr(lang, t.type) + brName + "  " + tr(lang, "level") + t.lv, 26, "#ffffff", { ox: 0, wrap: 350, depth: 30 }));
        const pct = (v) => "+" + Math.round(v * 100) + "%";
        const uc = upgradeCost(t);
        if (branching) {
          // level 3 is a choice: show what each path does
          this.panel.push(label(this, 30, 1156, tr(lang, "pickPath"), 20, "#facc15", { ox: 0, depth: 30 }));
          this.panel.push(label(this, 30, 1190, "A · " + tr(lang, t.type + "_aD"), 19, "#94a3b8", { ox: 0, wrap: 350, depth: 30 }));
          this.panel.push(label(this, 30, 1228, "B · " + tr(lang, t.type + "_bD"), 19, "#94a3b8", { ox: 0, wrap: 350, depth: 30 }));
        } else {
          const line1 = t.type === "amp"
            ? tr(lang, "boost") + " " + pct(L.boost) + (N ? " → " + pct(N.boost) : "")
            : tr(lang, "dmg") + " " + fmt(L.dmg) + (N ? " → " + fmt(N.dmg) : "") + (t.type === "venom" ? "/s" : "");
          this.panel.push(label(this, 30, 1158, line1, 24, "#facc15", { ox: 0, depth: 30 }));
          let extra = (L.rate ? tr(lang, "rate") + " " + fmt(L.rate) + "  " : "") + tr(lang, "range") + " " + fmt(L.range);
          if (t.type === "venom") extra += "  ☠" + fmt(L.dur) + "s";
          if (L.slow) extra += "  ❄" + Math.round(L.slow * 100) + "%";
          if (L.chain) extra += "  ⚡" + L.chain;
          if (L.splash) extra += "  💥" + fmt(L.splash);
          if (L.multi) extra += "  ×" + L.multi;
          if (L.exec) extra += "  ⚔<" + Math.round(L.exec * 100) + "%";
          if (L.spread) extra += "  ☣";
          if (L.pslow) extra += "  ❄" + Math.round(L.pslow * 100) + "%";
          if (L.rateBoost) extra += "  ⏩" + pct(L.rateBoost);
          this.panel.push(label(this, 30, 1198, extra, 20, "#94a3b8", { ox: 0, wrap: 340, depth: 30 }));
          this.panel.push(label(this, 30, 1250, t.kills + " " + tr(lang, "kills"), 18, "#64748b", { ox: 0, depth: 30 }));
        }
        let up = null, ua = null, ub = null;
        const go = (br) => {
          if (upgrade(this.s, t.id, br)) {
            this.sfx.power();
            buzz(15);
            this.buildPanel();
          }
        };
        if (branching) {
          ua = button(this, 463, 1138, 156, 92, tr(lang, t.type + "_a") + "\n🪙" + uc, () => go("a"), { color: 0x38bdf8, size: 19, depth: 30, variant: "blue" });
          ub = button(this, 627, 1138, 156, 92, tr(lang, t.type + "_b") + "\n🪙" + uc, () => go("b"), { color: 0xfb923c, size: 19, depth: 30, variant: "cream" });
          this.panel.push(ua, ub);
        } else {
          up = button(this, 545, 1138, 320, 88, uc == null ? tr(lang, "max") : tr(lang, "upgrade") + "  🪙" + uc, () => go(), { color: 0x4ade80, size: 26, depth: 30 });
          this.panel.push(up);
        }
        const sl = button(this, 545, 1232, 320, 76, tr(lang, "sell") + "  +🪙" + sellValue(s, t), () => {
          sell(this.s, t.id);
          this.sfx.tap();
          buzz(15);
          this.buildPanel();
        }, { color: 0xf87171, size: 24, depth: 30 });
        this.panel.push(sl);
        this.tw = { t, up, ua, ub, uc };
      }
    }

    refreshPanel() {
      const coins = this.s.coins;
      for (const c of this.cards) {
        const ok = coins >= TOWERS[c.type].cost;
        c.b.setEnabled(ok);
        for (const p of c.parts) p.setAlpha(ok ? 1 : 0.45);
      }
      if (this.tw) {
        const can = this.tw.uc != null && coins >= this.tw.uc;
        if (this.tw.up) this.tw.up.setEnabled(can);
        if (this.tw.ua) this.tw.ua.setEnabled(can);
        if (this.tw.ub) this.tw.ub.setEnabled(can);
      }
    }

    doBuild(type) {
      if (this.sel == null) return;
      const t = build(this.s, this.sel, type);
      if (t) {
        this.sfx.power();
        buzz(15);
        this.ang[t.id] = -Math.PI / 2;
        this.buildPanel();
      }
    }

    // ---------- loop ----------
    update(_, dtMs) {
      const s = this.s;
      if (!this.paused && !this.ended && !s.over) {
        this.acc += (Math.min(dtMs, 100) / 1000) * this.speed;
        let n = 0;
        while (this.acc >= STEP && n < 12 && !s.over) {
          step(s, STEP);
          this.acc -= STEP;
          n++;
        }
        if (n >= 12) this.acc = 0;
        this.handleEvents(drain(s));
        if (s.over) this.finish();
      }
      const dt = dtMs / 1000;
      if (!this.paused && !this.ended && !s.over) {
        this.sinceSave += dt;
        if (this.sinceSave > 8) {
          this.sinceSave = 0;
          this.saveRun();
        }
      }
      this.fx.forEach((f) => (f.life -= dt));
      this.fx = this.fx.filter((f) => f.life > 0);
      this.redraw();
      this.refreshHud();
      this.refreshIdle();
      this.refreshPanel();
    }

    handleEvents(evs) {
      for (const e of evs) {
        if (e.k === "shot") {
          this.ang[e.id] = Math.atan2(e.y2 - e.y1, e.x2 - e.x1);
          this.fx.push({ ...e, col: TOWERS[e.tp].color, life: 0.1, max: 0.1 });
        } else if (e.k === "boom") {
          this.ang[e.id] = Math.atan2(e.y2 - e.y1, e.x2 - e.x1);
          this.sfx.fire();
          this.fx.push({ ...e, life: 0.3, max: 0.3 });
        } else if (e.k === "arc") {
          if (e.pts[1]) this.ang[e.id] = Math.atan2(e.pts[1].y - e.pts[0].y, e.pts[1].x - e.pts[0].x);
          this.fx.push({ ...e, life: 0.18, max: 0.18 });
        } else if (e.k === "frost") {
          this.fx.push({ ...e, life: 0.15, max: 0.15 });
        } else if (e.k === "kill") {
          this.floatText(e.x, e.y, "+" + e.gain);
          if (this.time.now - this.lastPop > 90) {
            this.lastPop = this.time.now;
            this.sfx.pop(2);
          }
        } else if (e.k === "leak") {
          this.cameras.main.shake(120, 0.004);
          this.sfx.life();
          buzz(30);
        } else if (e.k === "wave") {
          this.saveRun();
        } else if (e.k === "clear") {
          this.sfx.pop(8);
          this.toast(tr(this.lang, "wave") + " " + (e.n + 1) + " ✓");
        }
      }
    }

    floatText(x, y, str) {
      if (this.floats > 24) return;
      this.floats++;
      const tx = this.add.text(x, y + MAP_Y, str, { fontFamily: "Arial", fontSize: "22px", color: "#facc15" }).setOrigin(0.5).setDepth(8);
      this.tweens.add({ targets: tx, y: tx.y - 40, alpha: 0, duration: 700, onComplete: () => { tx.destroy(); this.floats--; } });
    }

    toast(str) {
      const tx = label(this, W / 2, MAP_Y + 60, str, 40, "#ffffff", { depth: 9 });
      this.tweens.add({ targets: tx, y: tx.y - 30, alpha: 0, duration: 1100, onComplete: () => tx.destroy() });
    }

    redraw() {
      const g = this.dynG, f = this.fxG, s = this.s;
      g.clear();
      f.clear();
      if (this.sel != null) {
        const p = spotXY(s, this.sel);
        const t = towerAt(s, this.sel);
        if (t) drawRange(g, t.x, t.y, towerStat(s, t).range * TILE, TOWERS[t.type].color);
        g.lineStyle(3, 0xffffff, 0.9);
        g.strokeRoundedRect(p.x - 35, p.y - 35, 70, 70, 12);
      }
      for (const t of s.towers) drawTower(g, t, this.ang[t.id], this.art, this.skin);
      if (this.art) {
        for (const e of s.enemies) drawShadow(g, e);
        for (const e of s.enemies) drawEnemyBars(f, e);
        this.syncSprites();
      } else {
        for (const e of s.enemies) drawEnemy(f, e);
      }
      for (const fx of this.fx) drawFx(f, fx);
    }

    // pixel-art mode: one sprite per walker and per tower, created and removed as they come and go
    syncSprites() {
      const s = this.s;
      const live = new Set();
      for (const e of s.enemies) {
        live.add(e.id);
        const A = ENEMY_ART[e.type];
        let im = this.eImgs.get(e.id);
        if (!im) {
          im = this.add.image(e.x, e.y + MAP_Y, "c" + A.v + "D", 0).setOrigin(0.5, 0.62).setScale(A.scale);
          im._px = e.x;
          im._py = e.y;
          this.eImgs.set(e.id, im);
        }
        walkFrame(im, e.type, e.x - im._px, e.y - im._py, s.t, e.id);
        im._px = e.x;
        im._py = e.y;
        const jit = Math.sin(s.t * 17 + e.id * 3) > 0.985 ? 4 : 0; // little glitch twitch
        im.setPosition(e.x + jit, e.y + MAP_Y);
        im.setDepth(6 + e.y / 2000);
        im.setTint(e.slow > 0 ? 0x9ec5ff : A.tint);
      }
      for (const [id, im] of this.eImgs) {
        if (!live.has(id)) {
          im.destroy();
          this.eImgs.delete(id);
        }
      }
      const tl = new Set();
      for (const t of s.towers) {
        tl.add(t.id);
        let im = this.tImgs.get(t.id);
        if (!im) {
          im = this.add.image(t.x, t.y + MAP_Y - 4, "tt", TOWER_ICON[t.type]);
          if (this.skin) im._base = this.add.image(t.x, t.y + MAP_Y, "pa", "slot_steel").setScale(2.2);
          this.tImgs.set(t.id, im);
        }
        im.setScale(3.1 + 0.22 * (t.lv - 1));
        im.setDepth(6 + t.y / 2000 + 0.0005);
        if (im._base) im._base.setDepth(6 + t.y / 2000);
      }
      for (const [id, im] of this.tImgs) {
        if (!tl.has(id)) {
          if (im._base) im._base.destroy();
          im.destroy();
          this.tImgs.delete(id);
        }
      }
    }

    // ---------- pause / save / finish ----------
    pause() {
      if (this.paused || this.ended) return;
      this.paused = true;
      this.saveRun();
      this.closePause = showPause(this, this.lang, {
        resume: () => { this.paused = false; },
        saveQuit: () => { this.saveRun(); goTo(this, "map"); },
        restart: () => {
          this.ended = true; // stops autosave while we leave
          const sv = load();
          sv.run = null;
          write(sv);
          launch(this, ctx, this.si, false);
        },
      });
    }

    saveRun() {
      if (this.ended || !this.s || this.s.over) return;
      const sv = load();
      sv.run = { si: this.si, s: snapshot(this.s) };
      write(sv);
    }

    finish() {
      this.ended = true;
      this.sel = null;
      const s = this.s, sv = load();
      sv.run = null;
      let cores = 0, st = 0, unlocked = null;
      const win = s.over === "win";
      const p = posOf(this.si);
      if (win) {
        st = starsFor(s);
        const prev = sv.stars[this.si] || 0;
        cores = st > prev ? (st - prev) * (6 + Math.floor(p / 4)) : Math.max(2, Math.round(p / 4));
        if (prev === 0) unlocked = unlockFor(this.si);
        sv.stars[this.si] = Math.max(prev, st);
        sv.cores += cores;
      }
      write(sv);
      if (win) this.sfx.win();
      else this.sfx.lose();
      const nextSi = CAMPAIGN[posOf(this.si) + 1];
      const next = win && nextSi != null ? () => launch(this, ctx, nextSi, false) : null;
      this.time.delayedCall(600, () => {
        showResult(this, this.lang, { win, stars: st, wave: s.wave + 1, total: STAGES[this.si].waves, cores, kills: s.kills, unlockedTower: unlocked }, {
          next,
          retry: () => launch(this, ctx, this.si, false),
          menu: () => goTo(this, "map"),
        });
      });
    }
  };
}
