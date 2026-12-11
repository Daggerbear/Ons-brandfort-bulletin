// src/games/merge-rush/MergeScene.js
import { TIERS, TOP_TIER_BONUS } from "./tiers";
import { makeBall, stepWorld } from "./physics";
import { STR } from "./strings";
import { saveBest, readBest, readSave, writeSave, clearSave, setResume, takeResume } from "./progress";
import { makeButton, addSoundToggle, goTo, FONT } from "../core/ui";
import { makeSfx, readSoundPref } from "../core/sfx";
import { showLeaderboard } from "../core/Board";
import { showResults, showPause } from "../core/Results";
import { burst, ring, floatText, shake, haptic } from "../core/juice";

const W = 720;
const H = 1280;
const BOX = { l: 40, r: 680, floor: 1090 };
const DROP_Y = 200;
const DANGER_Y = 270;
const STRIP_Y = 1190;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// opts: { lang, shareUrl, playerName(), saveScore(score) -> Promise<{error}>, topScores() -> Promise<[{name,score}]> }
export function makeMergeScene(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];
  const L = opts.lang === "af" ? "af" : "en";
  const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
  const style = (size, color = "#ffffff", bold = false) => ({
    fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? "bold" : "normal",
  });
  const hex = (n) => `#${n.toString(16).padStart(6, "0")}`;

  class MergeScene extends Phaser.Scene {
    constructor() {
      super("play");
    }

    create() {
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.sfx = makeSfx(readSoundPref("mrSound"));
      this.score = 0;
      this.maxTier = 1;
      this.combo = 0;
      this.comboT = 0;
      this.cool = 0.3;
      this.dangerT = 0;
      this.mode = "play";
      this.paused = false;
      this.down = false;
      this.aimX = W / 2;
      this.world = { balls: [], box: BOX };

      this.buildBackdrop();
      this.buildHud();
      this.buildStrip();
      this.cur = this.rollTier();
      this.next = this.rollTier();
      this.guide = this.add.rectangle(W / 2, (DROP_Y + BOX.floor) / 2, 4, BOX.floor - DROP_Y, 0xffffff, 0.12).setDepth(3);
      this.refreshPreview();
      this.setupInput();
      this.setupAutoSave();

      // a saved game waiting? CONTINUE brings back the exact pile, NEW GAME starts over
      const save = readSave();
      const resume = takeResume();
      if (save && resume) this.restore(save);
      else if (save) this.askResume(save);
      this.game.events.emit("scene-change", "play");
    }

    // ---------- saving ----------
    saveNow(show) {
      if (this.mode !== "play" || (!this.score && !this.world.balls.length)) return;
      const r = (n) => Math.round(n * 10) / 10;
      writeSave({
        v: 1,
        t: Date.now(),
        score: this.score,
        maxTier: this.maxTier,
        cur: this.cur,
        next: this.next,
        balls: this.world.balls.map((b) => ({ tier: b.tier, x: r(b.x), y: r(b.y), vx: r(b.vx), vy: r(b.vy), age: Math.round(b.age * 100) / 100 })),
      });
      if (show) {
        floatText(this, W / 2, 420, T.saved, "#4ade80", 44);
        this.sfx.pop(2);
        haptic(8);
      }
    }

    // saves by itself every 2 seconds, when the tab is hidden and when you leave the game
    setupAutoSave() {
      this.saveT = 0;
      const hide = () => {
        if (document.visibilityState === "hidden") this.saveNow(false);
      };
      const leave = () => this.saveNow(false);
      let done = false;
      const cleanup = () => {
        if (done) return;
        done = true;
        this.saveNow(false);
        document.removeEventListener("visibilitychange", hide);
        window.removeEventListener("pagehide", leave);
      };
      document.addEventListener("visibilitychange", hide);
      window.addEventListener("pagehide", leave);
      this.events.once("shutdown", cleanup);
      this.events.once("destroy", cleanup);
    }

    restore(save) {
      this.score = save.score;
      this.scoreText.setText(String(this.score));
      this.maxTier = clamp(save.maxTier, 1, TIERS.length);
      TIERS.forEach((_, i) => this.paintStrip(i));
      this.glow.setFillStyle(TIERS[this.maxTier - 1].color, 0.2);
      this.cur = clamp(save.cur, 1, TIERS.length);
      this.next = clamp(save.next, 1, TIERS.length);
      this.refreshPreview();
      save.balls.forEach((b) => {
        const tier = clamp(Math.round(b.tier), 1, TIERS.length);
        const r = TIERS[tier - 1].r;
        const ball = makeBall(tier, clamp(b.x, BOX.l + r, BOX.r - r), Math.min(b.y, BOX.floor - r), b.vx, b.vy);
        ball.age = b.age;
        this.attachVisual(ball);
        this.world.balls.push(ball);
      });
      floatText(this, W / 2, 560, T.resumed, "#4ade80", 54);
    }

    // the question when you press PLAY and a saved game exists
    askResume(save) {
      this.mode = "ask";
      const top = TIERS[clamp(save.maxTier, 1, TIERS.length) - 1];
      this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.8).setDepth(60).setInteractive();
      this.add.text(W / 2, 400, T.askTitle, style(46, "#facc15", true)).setOrigin(0.5).setDepth(61);
      this.add.text(W / 2, 480, fill(T.askInfo, { score: save.score, name: `${top.e} ${top.name[L]}` }), style(34, "#ffffff", true)).setOrigin(0.5).setDepth(61);
      const btn = (y, label, color, fn) => {
        const g = this.add.graphics().setDepth(61);
        g.fillStyle(color, 1);
        g.fillRoundedRect(W / 2 - 220, y - 50, 440, 100, 24);
        this.add.text(W / 2, y, label, style(40, "#0b0713", true)).setOrigin(0.5).setDepth(62);
        this.add.zone(W / 2, y, 440, 100).setDepth(63).setInteractive({ useHandCursor: true }).on("pointerdown", fn);
      };
      btn(620, T.cont, 0x4ade80, () => {
        setResume(true);
        this.scene.restart();
      });
      btn(750, T.newGame, 0xfde047, () => {
        clearSave();
        this.scene.restart();
      });
      btn(880, T.menu, 0x94a3b8, () => goTo(this, "title"));
    }

    // ---------- look ----------
    buildBackdrop() {
      this.add.rectangle(W / 2, H / 2, W, H, 0x0b0713).setDepth(0);
      this.glow = this.add.circle(W / 2, 700, 560, TIERS[0].color, 0.18).setDepth(0);
      const g = this.add.graphics().setDepth(2);
      g.fillStyle(0x120a1f, 0.75);
      g.fillRoundedRect(BOX.l - 8, DROP_Y - 70, BOX.r - BOX.l + 16, BOX.floor - DROP_Y + 78, 24);
      g.lineStyle(5, 0xfacc15, 0.55);
      g.lineBetween(BOX.l, DROP_Y - 60, BOX.l, BOX.floor);
      g.lineBetween(BOX.l, BOX.floor, BOX.r, BOX.floor);
      g.lineBetween(BOX.r, BOX.floor, BOX.r, DROP_Y - 60);
      // dashed red danger line
      this.danger = this.add.graphics().setDepth(2);
      this.danger.lineStyle(4, 0xef4444, 1);
      for (let x = BOX.l; x < BOX.r; x += 36) this.danger.lineBetween(x, DANGER_Y, x + 18, DANGER_Y);
      this.danger.setAlpha(0.35);
    }

    buildHud() {
      makeButton(this, { x: 24, y: 24, w: 96, h: 80, label: "⏸", size: 38, color: 0x94a3b8, onClick: () => this.pause() });
      addSoundToggle(this, this.sfx, "mrSound", 664, 62);
      this.scoreText = this.add.text(140, 34, "0", style(50, "#ffffff", true)).setDepth(12);
      this.bestShown = readBest().best;
      this.bestText = this.add.text(140, 100, `${T.best} ${this.bestShown}`, style(26, "#94a3b8")).setDepth(12);
      makeButton(this, { x: 380, y: 24, w: 96, h: 80, label: "💾", size: 38, color: 0x22d3ee, onClick: () => this.saveNow(true) });
      this.add.text(540, 20, T.next, style(20, "#94a3b8", true)).setOrigin(0.5, 0).setDepth(12);
      this.comboText = this.add.text(W / 2, 150, "", style(34, "#fde047", true)).setOrigin(0.5).setDepth(12);
    }

    // the collection strip at the bottom: shows how far up the chain you have been
    buildStrip() {
      const bg = this.add.graphics().setDepth(2);
      bg.fillStyle(0x120a1f, 0.8);
      bg.fillRoundedRect(BOX.l - 8, STRIP_Y - 44, BOX.r - BOX.l + 16, 88, 20);
      this.strip = TIERS.map((t, i) => {
        const x = BOX.l + 36 + i * 62;
        const c = this.add.circle(x, STRIP_Y, 26, t.color, 0.9).setDepth(5);
        const e = this.add.text(x, STRIP_Y, t.e, { fontSize: "28px" }).setOrigin(0.5).setDepth(6);
        return { c, e };
      });
      this.strip.forEach((s, i) => this.paintStrip(i));
    }

    paintStrip(i) {
      const found = i < this.maxTier;
      this.strip[i].c.setAlpha(found ? 0.9 : 0.12);
      this.strip[i].e.setAlpha(found ? 1 : 0.2);
    }

    // ---------- items ----------
    rollTier() {
      const w = [40, 30, 20, 10];
      if (this.maxTier >= 7) w.push(6);
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < w.length; i++) {
        r -= w[i];
        if (r <= 0) return i + 1;
      }
      return 1;
    }

    attachVisual(ball, pop = false) {
      const t = TIERS[ball.tier - 1];
      const c = this.add.circle(ball.x, ball.y, t.r, t.color, 0.92).setStrokeStyle(4, 0xffffff, 0.45).setDepth(5);
      const e = this.add.text(ball.x, ball.y, t.e, { fontSize: `${Math.round(t.r * 1.15)}px` }).setOrigin(0.5).setDepth(6);
      ball.vis = { c, e };
      if (pop) {
        c.setScale(0.5);
        e.setScale(0.5);
        this.tweens.add({ targets: [c, e], scale: 1, duration: 260, ease: "Back.easeOut" });
      }
    }

    refreshPreview() {
      if (this.prev) this.prev.forEach((o) => o.destroy());
      if (this.nextObj) this.nextObj.forEach((o) => o.destroy());
      const t = TIERS[this.cur - 1];
      const pc = this.add.circle(this.aimX, DROP_Y, t.r, t.color, 0.85).setStrokeStyle(4, 0xffffff, 0.6).setDepth(7);
      const pe = this.add.text(this.aimX, DROP_Y, t.e, { fontSize: `${Math.round(t.r * 1.15)}px` }).setOrigin(0.5).setDepth(8);
      this.prev = [pc, pe];
      const n = TIERS[this.next - 1];
      const nr = Math.min(n.r, 34);
      const nc = this.add.circle(540, 80, nr, n.color, 0.85).setStrokeStyle(3, 0xffffff, 0.5).setDepth(12);
      const ne = this.add.text(540, 80, n.e, { fontSize: `${Math.round(nr * 1.15)}px` }).setOrigin(0.5).setDepth(13);
      this.nextObj = [nc, ne];
    }

    drop() {
      if (this.cool > 0 || this.mode !== "play" || this.paused) return;
      const t = TIERS[this.cur - 1];
      const ball = makeBall(this.cur, clamp(this.aimX, BOX.l + t.r + 2, BOX.r - t.r - 2), DROP_Y);
      ball.vy = 120;
      this.attachVisual(ball);
      this.world.balls.push(ball);
      this.cur = this.next;
      this.next = this.rollTier();
      this.cool = 0.5;
      this.refreshPreview();
      this.sfx.tap();
      haptic(5);
    }

    // called by the physics when two of the same item touch
    merge(a, b) {
      this.comboT > 0 ? (this.combo = Math.min(6, this.combo + 1)) : (this.combo = 1);
      this.comboT = 1.3;
      const mult = this.combo;
      const x = (a.x + b.x) / 2;
      const y = (a.y + b.y) / 2;
      [a, b].forEach((o) => o.vis && (o.vis.c.destroy(), o.vis.e.destroy()));

      if (a.tier >= TIERS.length) {
        const pts = TOP_TIER_BONUS * mult;
        this.score += pts;
        burst(this, x, y, 0xfde047, 30);
        ring(this, x, y, 0xfde047, 20, 260);
        floatText(this, x, y, `+${pts}`, "#fde047", 64);
        shake(this, 400, 0.02);
        this.sfx.win();
        haptic([30, 40, 30, 40, 90]);
        this.scoreText.setText(String(this.score));
        return null;
      }

      const nt = a.tier + 1;
      const tier = TIERS[nt - 1];
      const nb = makeBall(nt, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2 - 60);
      this.attachVisual(nb, true);
      const pts = tier.pts * mult;
      this.score += pts;
      this.scoreText.setText(String(this.score));
      burst(this, x, y, tier.color, 6 + nt);
      ring(this, x, y, tier.color, tier.r * 0.6, tier.r * 2.2);
      floatText(this, x, y - tier.r, `+${pts}`, "#fde68a", 26 + Math.min(nt, 8) * 2);
      this.sfx.pop(nt * 1.2);
      haptic(nt >= 6 ? [20, 30] : 6);
      if (nt >= 5) shake(this, 90 + nt * 14, 0.002 + nt * 0.0007);
      if (mult > 1) this.comboText.setText(fill(T.combo, { n: mult })).setAlpha(1);

      if (nt > this.maxTier) {
        this.maxTier = nt;
        this.paintStrip(nt - 1);
        this.glow.setFillStyle(tier.color, 0.2);
        floatText(this, W / 2, 560, fill(T.newFind, { name: tier.name[L] }), hex(tier.color), 54);
        ring(this, this.strip[nt - 1].c.x, STRIP_Y, tier.color, 10, 90);
        this.sfx.power();
        haptic([20, 30, 20]);
      }
      return nb;
    }

    // ---------- input ----------
    setupInput() {
      this.input.on("pointerdown", (p, over) => {
        if (over && over.length) return;
        this.down = true;
        this.aimX = p.x;
      });
      this.input.on("pointermove", (p) => {
        if (this.down) this.aimX = p.x;
      });
      this.input.on("pointerup", () => {
        if (!this.down) return;
        this.down = false;
        this.drop();
      });
    }

    // ---------- loop ----------
    update(time, delta) {
      if (this.paused || this.mode !== "play") return;
      const dt = Math.min(delta, 33) / 1000;
      this.cool = Math.max(0, this.cool - dt);
      this.comboT = Math.max(0, this.comboT - dt);
      if (this.comboT === 0 && this.combo) {
        this.combo = 0;
        this.comboText.setText("");
      }

      stepWorld(this.world, dt, (a, b) => this.merge(a, b));

      this.saveT += dt;
      if (this.saveT > 2) {
        this.saveT = 0;
        this.saveNow(false);
      }
      if (this.score > this.bestShown) {
        this.bestShown = this.score;
        this.bestText.setText(`${T.best} ${this.bestShown}`);
      }

      let risky = false;
      for (const b of this.world.balls) {
        if (b.vis) {
          b.vis.c.setPosition(b.x, b.y);
          b.vis.e.setPosition(b.x, b.y);
        }
        if (b.y - b.r < DANGER_Y && b.age > 1.0 && Math.hypot(b.vx, b.vy) < 80) risky = true;
      }
      this.dangerT = risky ? this.dangerT + dt : Math.max(0, this.dangerT - dt * 2);
      this.danger.setAlpha(this.dangerT > 0.1 ? 0.4 + 0.6 * Math.abs(Math.sin(time / 120)) : 0.35);
      if (this.dangerT > 2.2) {
        this.gameOver();
        return;
      }

      // the item you are about to drop follows your finger
      const r = TIERS[this.cur - 1].r;
      const ax = clamp(this.aimX, BOX.l + r + 2, BOX.r - r - 2);
      this.prev.forEach((o) => o.setPosition(ax, DROP_Y));
      this.prev[0].setAlpha(this.cool > 0 ? 0.3 : 0.85);
      this.prev[1].setAlpha(this.cool > 0 ? 0.3 : 1);
      this.guide.setPosition(ax, this.guide.y);
    }

    // ---------- pause and end ----------
    pause() {
      if (this.paused || this.mode === "over") return;
      this.paused = true;
      showPause(this, {
        title: T.paused, resume: T.resume, quit: T.quit,
        onResume: () => (this.paused = false),
        onQuit: () => {
          this.saveNow(false);
          goTo(this, "title");
        },
      });
    }

    gameOver() {
      this.mode = "over";
      clearSave();
      this.sfx.lose();
      haptic([60, 40, 60]);
      shake(this, 300, 0.015);
      const stats = saveBest(this.score, this.maxTier);
      const name = opts.playerName();
      const top = TIERS[this.maxTier - 1];
      let status = "";
      if (this.score > 0) {
        status = name
          ? Promise.resolve(opts.saveScore(this.score)).then((res) => (res && res.error ? T.saveFail : fill(T.savedAs, { name })))
          : T.signIn;
      }
      const msg = () => `${fill(T.shareText, { score: this.score, name: `${top.e} ${top.name[L]}` })} ${opts.shareUrl}`;
      showResults(this, {
        title: T.over,
        score: this.score,
        line1: stats.isNew && this.score > 0 ? T.newBest : `${T.best} ${stats.best}`,
        line1Color: stats.isNew ? "#4ade80" : "#94a3b8",
        line2: fill(T.biggest, { name: `${top.e} ${top.name[L]}` }),
        status,
        statusFail: T.saveFail,
        buttons: [
          { label: T.again, color: 0x4ade80, size: 38, onClick: () => this.scene.restart() },
          {
            label: T.board, color: 0xfde047, size: 32,
            onClick: () =>
              showLeaderboard(this, {
                title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
                load: opts.topScores, you: name, accent: 0xfacc15, hex: "#facc15",
              }),
          },
          { label: T.share, color: 0x22c55e, size: 30, onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(msg())}`, "_blank") },
          { label: T.menu, color: 0x94a3b8, size: 32, onClick: () => goTo(this, "title") },
        ],
      });
    }
  }

  return MergeScene;
}
