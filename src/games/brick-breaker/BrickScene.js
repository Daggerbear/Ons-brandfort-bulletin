// src/games/brick-breaker/BrickScene.js
import { buildLevel } from "./levels";
import { UPGRADES, offerUpgrades } from "./upgrades";
import { circleRect, reflect, paddleBounce, clamp } from "./physics";
import { STR } from "./strings";
import { drawBackdrop } from "./backdrop";
import { saveBest } from "./progress";
import { makeButton, addSoundToggle, goTo, FONT } from "../core/ui";
import { makeSfx, readSoundPref } from "../core/sfx";
import { showLeaderboard } from "../core/Board";
import { burst, ring, floatText, shake, haptic } from "../core/juice";

const W = 720;
const H = 1280;
const PLAY_TOP = 150;
const BW = 72; // brick cell
const BH = 40;
const OY = 210; // top of the brick grid
const PAD_Y = 1120;
const PAD_H = 26;
const PAD_W = 160;
const R = 14; // ball radius
const BASE_SPEED = 640;
const COLORS = [0, 0x22d3ee, 0xa855f7, 0xec4899]; // by strength
const POWERS = ["wide", "wide", "wide", "multi", "multi", "slow", "slow", "fire"];

// opts: { lang, shareUrl, playerName(), saveScore(score) -> Promise<{error}>, topScores() -> Promise<[{name,score}]> }
export function makeBrickScene(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];
  const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
  const style = (size, color = "#ffffff", bold = false) => ({
    fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? "bold" : "normal",
  });

  class BrickScene extends Phaser.Scene {
    constructor() {
      super("play");
    }

    create() {
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.sfx = makeSfx(readSoundPref("bbSound"));
      drawBackdrop(this, false);
      this.level = 1;
      this.score = 0;
      this.lives = 3;
      this.have = {}; // upgrades taken
      this.combo = 0;
      this.eff = { wide: 0, slow: 0, fire: 0 }; // seconds left
      this.mode = "serve"; // serve, play, clear, pick, over
      this.paused = false;
      this.balls = [];
      this.caps = [];
      this.bricks = [];
      this.overlay = [];
      this.padX = W / 2;
      this.target = W / 2;
      this.dragged = 0;
      this.down = false;

      // playfield frame
      const frame = this.add.graphics().setDepth(2);
      frame.lineStyle(4, 0xec4899, 0.5);
      frame.strokeRect(2, PLAY_TOP, W - 4, H - PLAY_TOP - 2);

      this.gfx = this.add.graphics().setDepth(10);
      this.buildHud();
      this.hint = this.add.text(W / 2, 930, T.tapLaunch, style(38, "#a5f3fc", true)).setOrigin(0.5).setDepth(12);
      this.tweens.add({ targets: this.hint, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
      this.setupInput();
      this.startLevel();
      this.game.events.emit("scene-change", "play");
    }

    // ---------- HUD ----------
    buildHud() {
      makeButton(this, { x: 24, y: 24, w: 96, h: 80, label: "⏸", size: 38, color: 0x94a3b8, onClick: () => this.pause() });
      addSoundToggle(this, this.sfx, "bbSound", 664, 62);
      this.scoreText = this.add.text(140, 40, "0", style(46, "#ffffff", true)).setDepth(12);
      this.levelText = this.add.text(440, 48, "", style(30, "#fde047", true)).setDepth(12);
      this.livesText = this.add.text(140, 100, "", style(30, "#f87171")).setDepth(12);
      this.comboText = this.add.text(W / 2, 118, "", style(30, "#fde047", true)).setOrigin(0.5, 0).setDepth(12);
      this.effText = this.add.text(W - 30, 112, "", style(24, "#a5f3fc")).setOrigin(1, 0).setDepth(12);
      this.refreshHud();
    }

    refreshHud() {
      this.scoreText.setText(String(this.score));
      this.levelText.setText(`${T.level} ${this.level}`);
      this.livesText.setText("♥".repeat(Math.max(0, this.lives)));
      const m = this.mult();
      this.comboText.setText(m > 1 ? fill(T.combo, { n: m }) : "");
    }

    // ---------- numbers ----------
    mult() {
      return 1 + Math.min(4, Math.floor(this.combo / 4));
    }

    speed() {
      const lvl = Math.min(1.55, 1 + 0.04 * (this.level - 1));
      return BASE_SPEED * lvl * Math.pow(0.93, this.have.slow || 0) * (this.eff.slow > 0 ? 0.7 : 1);
    }

    padW() {
      return PAD_W * (1 + 0.12 * (this.have.wide || 0)) * (this.eff.wide > 0 ? 1.5 : 1);
    }

    // ---------- levels ----------
    startLevel() {
      this.bricks.forEach((b) => b.obj && b.obj.destroy());
      this.bricks = [];
      this.grid = {};
      buildLevel(this.level).forEach((b) => {
        b.x = b.c * BW + BW / 2;
        b.y = OY + b.r * BH + BH / 2;
        b.obj = this.add.rectangle(b.x, b.y, BW - 6, BH - 6, this.brickColor(b)).setStrokeStyle(2, 0xffffff, 0.3).setDepth(5);
        this.bricks.push(b);
        this.grid[`${b.c},${b.r}`] = b;
      });
      this.alive = this.bricks.length;
      this.caps.forEach((c) => c.destroyParts());
      this.caps = [];
      this.combo = 0;
      this.serve();
      floatText(this, W / 2, 800, fill(T.levelStart, { n: this.level }), "#fde047", 64);
      this.refreshHud();
    }

    brickColor(b) {
      return b.type === "X" ? 0xf97316 : COLORS[b.hp];
    }

    serve() {
      this.mode = "serve";
      this.hint.setVisible(true);
      this.balls = [{ x: this.padX, y: PAD_Y - PAD_H / 2 - R, vx: 0, vy: 0, trail: [] }];
    }

    launch() {
      if (this.mode !== "serve") return;
      this.mode = "play";
      this.hint.setVisible(false);
      const sp = this.speed();
      const a = (Math.random() - 0.5) * 0.5;
      const first = this.balls[0];
      first.vx = sp * Math.sin(a);
      first.vy = -sp * Math.cos(a);
      if (this.have.twin) {
        this.balls.push({ x: first.x, y: first.y, vx: -first.vx - 90, vy: first.vy, trail: [] });
      }
      this.sfx.tap();
    }

    levelClear() {
      this.mode = "clear";
      this.score += 100 * this.level + this.lives * 50;
      this.refreshHud();
      this.sfx.win();
      haptic([30, 40, 60]);
      floatText(this, W / 2, 640, fill(T.levelClear, { n: this.level }), "#4ade80", 62);
      burst(this, W / 2, 640, 0x4ade80, 24);
      this.time.delayedCall(1300, () => this.pickUpgrade());
    }

    pickUpgrade() {
      const ids = offerUpgrades(this.have);
      if (!ids.length) {
        this.level += 1;
        this.startLevel();
        return;
      }
      this.mode = "pick";
      const D = 100;
      const objs = [];
      objs.push(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.8).setDepth(D).setInteractive());
      objs.push(this.add.text(W / 2, 330, T.pick, style(48, "#fde047", true)).setOrigin(0.5).setDepth(D + 1));
      ids.forEach((id, i) => {
        objs.push(
          makeButton(this, {
            x: 60, y: 430 + i * 190, w: 600, h: 160, size: 34, color: 0xec4899, depth: D + 2,
            label: `${T.upg[id][0]}\n${T.upg[id][1]}`,
            onClick: () => {
              this.have[id] = (this.have[id] || 0) + 1;
              if (id === "life") this.lives += 1;
              objs.forEach((o) => o.destroy && o.destroy());
              this.sfx.power();
              this.level += 1;
              this.startLevel();
            },
          })
        );
      });
    }

    // ---------- input ----------
    setupInput() {
      this.input.on("pointerdown", (p, over) => {
        if (over && over.length) return;
        this.down = true;
        this.dragged = 0;
        this.lastX = p.x;
        this.target = p.x;
      });
      this.input.on("pointermove", (p) => {
        if (!this.down) return;
        this.dragged += Math.abs(p.x - this.lastX);
        this.lastX = p.x;
        this.target = p.x;
      });
      this.input.on("pointerup", () => {
        if (!this.down) return;
        this.down = false;
        if (this.mode === "serve" && !this.paused && this.dragged < 30) this.launch();
      });
    }

    // ---------- main loop ----------
    update(_, delta) {
      if (this.paused) return;
      const dt = Math.min(delta, 33) / 1000;
      const pw = this.padW();
      this.padX += (this.target - this.padX) * Math.min(1, dt * 20);
      this.padX = clamp(this.padX, pw / 2 + 4, W - pw / 2 - 4);

      if (this.mode === "serve") {
        const b = this.balls[0];
        if (b) {
          b.x = this.padX;
          b.y = PAD_Y - PAD_H / 2 - R;
        }
      } else if (this.mode === "play") {
        ["wide", "slow", "fire"].forEach((k) => (this.eff[k] = Math.max(0, this.eff[k] - dt)));
        this.moveBalls(dt);
        this.moveCaps(dt);
        const active = Object.entries(this.eff)
          .filter(([, v]) => v > 0)
          .map(([k, v]) => `${k.toUpperCase()} ${Math.ceil(v)}`);
        this.effText.setText(active.join("  "));
      }
      this.draw();
    }

    moveBalls(dt) {
      const sp = this.speed();
      for (const b of this.balls) {
        const cur = Math.hypot(b.vx, b.vy) || 1;
        b.vx *= sp / cur;
        b.vy *= sp / cur;
        const steps = Math.max(1, Math.ceil((sp * dt) / 10));
        const sdt = dt / steps;
        for (let i = 0; i < steps && !b.dead && this.mode === "play"; i++) {
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;
          this.collide(b);
        }
        b.trail.push([b.x, b.y]);
        if (b.trail.length > 9) b.trail.shift();
      }
      this.balls = this.balls.filter((b) => !b.dead);
      if (this.mode === "play" && !this.balls.length) this.loseLife();
    }

    collide(b) {
      if (b.x < R) {
        b.x = R;
        b.vx = Math.abs(b.vx);
        this.sfx.bounce();
      } else if (b.x > W - R) {
        b.x = W - R;
        b.vx = -Math.abs(b.vx);
        this.sfx.bounce();
      }
      if (b.y < PLAY_TOP + R) {
        b.y = PLAY_TOP + R;
        b.vy = Math.abs(b.vy);
        this.sfx.bounce();
      }
      if (b.y > H + 40) {
        b.dead = true;
        return;
      }

      // paddle
      const pw = this.padW();
      const top = PAD_Y - PAD_H / 2;
      if (b.vy > 0 && b.y + R >= top && b.y - R <= top + PAD_H && Math.abs(b.x - this.padX) <= pw / 2 + R * 0.6) {
        b.y = top - R;
        [b.vx, b.vy] = paddleBounce(this.speed(), (b.x - this.padX) / (pw / 2));
        this.combo = 0;
        this.refreshHud();
        this.sfx.bounce();
        haptic(4);
      }

      // bricks (only the few cells around the ball are checked)
      const c0 = Math.floor(b.x / BW);
      const r0 = Math.floor((b.y - OY) / BH);
      const fire = this.eff.fire > 0;
      for (let r = r0 - 1; r <= r0 + 1; r++) {
        for (let c = c0 - 1; c <= c0 + 1; c++) {
          const br = this.grid[`${c},${r}`];
          if (!br || br.dead) continue;
          const hit = circleRect(b.x, b.y, R, br.x - BW / 2, br.y - BH / 2, BW, BH);
          if (!hit) continue;
          if (fire) {
            this.damage(br, 99);
          } else {
            b.x += hit.nx * hit.depth;
            b.y += hit.ny * hit.depth;
            [b.vx, b.vy] = reflect(b.vx, b.vy, hit.nx, hit.ny);
            this.damage(br, 1);
            return; // one brick per step keeps bounces clean
          }
        }
      }
    }

    damage(br, dmg) {
      if (br.dead) return;
      br.hp -= dmg;
      this.combo += 1;
      const m = this.mult();
      if (br.hp > 0) {
        br.obj.setFillStyle(this.brickColor(br));
        this.sfx.pop(this.combo);
        this.addScore(2 * m);
        this.refreshHud();
        return;
      }
      br.dead = true;
      br.obj.destroy();
      delete this.grid[`${br.c},${br.r}`];
      this.alive -= 1;
      this.sfx.pop(this.combo);
      burst(this, br.x, br.y, this.brickColor({ ...br, hp: br.max }), 8);
      const pts = this.addScore(10 * br.max * m);
      floatText(this, br.x, br.y, `+${pts}`, "#fde68a", m > 1 ? 36 : 28);
      if (Math.random() < 0.12 + 0.08 * (this.have.luck || 0)) this.dropPower(br.x, br.y);
      if (br.type === "X") {
        ring(this, br.x, br.y, 0xf97316, 10, 140);
        shake(this, 140, 0.006);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nb = this.grid[`${br.c + dc},${br.r + dr}`];
            if (nb) this.damage(nb, 1);
          }
        }
      }
      this.refreshHud();
      if (this.alive <= 0 && this.mode === "play") this.levelClear();
    }

    addScore(n) {
      const pts = Math.round(n * Math.pow(1.25, this.have.score || 0));
      this.score += pts;
      this.scoreText.setText(String(this.score));
      return pts;
    }

    // ---------- power-ups ----------
    dropPower(x, y) {
      const type = POWERS[Math.floor(Math.random() * POWERS.length)];
      const col = { wide: 0x22d3ee, multi: 0xa855f7, slow: 0x4ade80, fire: 0xf97316 }[type];
      const circle = this.add.circle(x, y, 26, col, 0.9).setStrokeStyle(3, 0xffffff, 0.8).setDepth(9);
      const letter = this.add.text(x, y, { wide: "W", multi: "M", slow: "S", fire: "F" }[type], style(30, "#000000", true)).setOrigin(0.5).setDepth(9);
      this.caps.push({ type, x, y, circle, letter, destroyParts: () => { circle.destroy(); letter.destroy(); } });
    }

    moveCaps(dt) {
      const pw = this.padW();
      const top = PAD_Y - PAD_H / 2;
      for (const c of this.caps) {
        c.y += 260 * dt;
        c.circle.setPosition(c.x, c.y);
        c.letter.setPosition(c.x, c.y);
        if (c.y + 26 >= top && c.y - 26 <= top + PAD_H && Math.abs(c.x - this.padX) <= pw / 2 + 20) {
          this.applyPower(c.type);
          c.done = true;
        } else if (c.y > H + 40) c.done = true;
      }
      this.caps = this.caps.filter((c) => {
        if (c.done) c.destroyParts();
        return !c.done;
      });
    }

    applyPower(type) {
      this.sfx.power();
      haptic(12);
      floatText(this, this.padX, PAD_Y - 80, T.powers[type], "#a5f3fc", 40);
      if (type === "wide") this.eff.wide = 12;
      else if (type === "slow") this.eff.slow = 10;
      else if (type === "fire") this.eff.fire = 7;
      else if (type === "multi") {
        const extra = [];
        this.balls.slice(0, 3).forEach((b) => {
          if (this.balls.length + extra.length >= 6) return;
          const a = Math.atan2(b.vy, b.vx);
          [0.4, -0.4].forEach((d) => extra.push({ x: b.x, y: b.y, vx: Math.cos(a + d) * this.speed(), vy: Math.sin(a + d) * this.speed(), trail: [] }));
        });
        this.balls.push(...extra);
      }
    }

    // ---------- lives and the end ----------
    loseLife() {
      this.lives -= 1;
      this.combo = 0;
      this.sfx.life();
      haptic([60, 40, 60]);
      shake(this, 260, 0.012);
      this.refreshHud();
      if (this.lives <= 0) this.gameOver();
      else this.serve();
    }

    gameOver() {
      this.mode = "over";
      this.gfx.clear();
      const stats = saveBest(this.score, this.level);
      const D = 100;
      this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.82).setDepth(D).setInteractive();
      const title = this.add.text(W / 2, 250, T.over, style(86, "#f87171", true)).setOrigin(0.5).setDepth(D + 1);
      this.tweens.add({ targets: title, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.add.text(W / 2, 370, String(this.score), style(120, "#fde047", true)).setOrigin(0.5).setDepth(D + 1);
      this.add
        .text(W / 2, 470, stats.isNew && this.score > 0 ? T.newBest : `${T.best} ${stats.best}`, style(38, stats.isNew ? "#4ade80" : "#94a3b8", true))
        .setOrigin(0.5)
        .setDepth(D + 1);
      this.add.text(W / 2, 525, fill(T.reached, { n: this.level }), style(30, "#e0f2fe")).setOrigin(0.5).setDepth(D + 1);
      const status = this.add.text(W / 2, 585, "", style(26, "#94a3b8")).setOrigin(0.5).setDepth(D + 1);

      // save to the online leaderboard
      const name = opts.playerName();
      if (this.score <= 0) status.setText("");
      else if (!name) status.setText(T.signIn);
      else {
        Promise.resolve(opts.saveScore(this.score))
          .then((res) => status.setText(res && res.error ? T.saveFail : fill(T.savedAs, { name })))
          .catch(() => status.setText(T.saveFail));
      }

      const btn = (y, label, color, size, onClick, h = 100) =>
        makeButton(this, { x: 100, y, w: 520, h, label, size, color, depth: D + 2, onClick });
      btn(660, T.again, 0x4ade80, 38, () => this.scene.restart(), 110);
      btn(790, T.board, 0xfde047, 32, () =>
        showLeaderboard(this, {
          title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
          load: opts.topScores, you: name, accent: 0xec4899, hex: "#ec4899",
        })
      );
      btn(910, T.share, 0x22c55e, 30, () => {
        const msg = `${fill(T.shareText, { score: this.score, level: this.level })} ${opts.shareUrl}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
      });
      btn(1030, T.menu, 0x94a3b8, 32, () => goTo(this, "title"));
      this.sfx.lose();
    }

    // ---------- pause ----------
    pause() {
      if (this.paused || this.mode === "over") return;
      this.paused = true;
      const D = 140;
      const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.8).setDepth(D).setInteractive();
      const t = this.add.text(W / 2, 420, T.paused, style(70, "#ffffff", true)).setOrigin(0.5).setDepth(D + 1);
      const resume = makeButton(this, {
        x: 100, y: 560, w: 520, h: 110, label: T.resume, size: 40, color: 0x4ade80, depth: D + 2,
        onClick: () => {
          this.paused = false;
          this.overlay.forEach((o) => o.destroy && o.destroy());
          this.overlay = [];
        },
      });
      const quit = makeButton(this, { x: 100, y: 700, w: 520, h: 100, label: T.quit, size: 34, color: 0xf87171, depth: D + 2, onClick: () => goTo(this, "title") });
      this.overlay = [dim, t, resume, quit];
    }

    // ---------- drawing ----------
    draw() {
      const g = this.gfx;
      g.clear();
      const pw = this.padW();
      const fire = this.eff.fire > 0;
      // paddle
      g.fillStyle(0x22d3ee, 0.25);
      g.fillRoundedRect(this.padX - pw / 2 - 6, PAD_Y - PAD_H / 2 - 6, pw + 12, PAD_H + 12, 18);
      g.fillStyle(0x22d3ee, 1);
      g.fillRoundedRect(this.padX - pw / 2, PAD_Y - PAD_H / 2, pw, PAD_H, 13);
      // balls with a fading trail
      const col = fire ? 0xf97316 : 0xec4899;
      for (const b of this.balls) {
        b.trail.forEach(([tx, ty], i) => {
          g.fillStyle(col, (i / b.trail.length) * 0.35);
          g.fillCircle(tx, ty, R * (0.4 + (i / b.trail.length) * 0.5));
        });
        g.fillStyle(col, 0.25);
        g.fillCircle(b.x, b.y, R * 1.9);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(b.x, b.y, R);
        g.fillStyle(col, 0.9);
        g.fillCircle(b.x, b.y, R * 0.7);
      }
    }
  }

  return BrickScene;
}
