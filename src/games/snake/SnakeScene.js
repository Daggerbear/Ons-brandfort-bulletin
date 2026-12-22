// src/games/snake/SnakeScene.js
// The Snake game: smooth neon snake, swipe-anywhere (or button) controls, combos, golden apples,
// pause, auto-save and the score screen.
import { COLS, ROWS, DIRS, BONUS_LIFE, COMBO_WINDOW, newState, queueDir, step, tickMs, level, fromPositions, freeCell } from "./engine";
import { STR } from "./strings";
import { saveBest, readBest, readSave, writeSave, clearSave, setResume, takeResume, getControl } from "./progress";
import { makeButton, addSoundToggle, goTo, FONT } from "../core/ui";
import { makeSfx, readSoundPref } from "../core/sfx";
import { burst, ring, floatText, shake, haptic } from "../core/juice";
import { showResults, showPause } from "../core/Results";
import { showLeaderboard } from "../core/Board";
import { W, H, BX, BY, BW, px, py, HEAD, buildBoard, buildPad, drawFrame } from "./view";

const KEYS = { ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
const inGrid = (b) => b && Number.isInteger(b.x) && Number.isInteger(b.y) && b.x >= 0 && b.x < COLS && b.y >= 0 && b.y < ROWS && Number.isFinite(b.ttl);

// opts: { lang, shareUrl, playerName(), saveScore(score) -> Promise<{error}>, topScores() -> Promise<[{name,score}]> }
export function makeSnakeScene(Phaser, opts) {
  const L = opts.lang === "af" ? "af" : "en";
  const T = STR[L];
  const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
  const style = (size, color = "#ffffff", bold = false) => ({
    fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? "bold" : "normal",
  });

  class SnakeScene extends Phaser.Scene {
    constructor() {
      super("play");
    }

    create() {
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.sfx = makeSfx(readSoundPref("snSound"));
      this.control = getControl();
      this.st = newState();
      this.from = this.st.snake.slice();
      this.acc = 0;
      this.frac = 1;
      this.mode = "count"; // count, play, dying, over, ask
      this.paused = false;
      this.anchor = null;

      buildBoard(this);
      this.buildHud();
      if (this.control === "pad") buildPad(this);
      else {
        this.hint = this.add.text(W / 2, 1010, T.swipeHint, style(28, "#64748b", true)).setOrigin(0.5).setDepth(5);
        this.tweens.add({ targets: this.hint, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
      }
      this.gfx = this.add.graphics().setDepth(4);
      this.setupInput();
      this.setupAutoSave();
      this.updateHud();

      // a saved game waiting? CONTINUE brings it back, NEW GAME starts over
      const save = readSave();
      const resume = takeResume();
      if (save && resume) {
        this.restore(save);
        this.startCount();
      } else if (save) {
        this.askResume(save);
      } else {
        this.startCount();
      }
      this.game.events.emit("scene-change", "play");
    }

    // ---------- look ----------
    buildHud() {
      this.scoreText = this.add.text(W / 2, 74, "0", { ...style(76, "#ffffff", true), stroke: "#0e7490", strokeThickness: 8 }).setOrigin(0.5).setDepth(6);
      this.lvlText = this.add.text(W / 2, 140, "", style(26, "#94a3b8", true)).setOrigin(0.5).setDepth(6);
      this.bestText = this.add.text(BX, BY + BW + 30, `${T.best} ${readBest().best}`, style(28, "#64748b", true)).setDepth(6);
      this.comboText = this.add.text(BX + BW, BY + BW + 30, "", style(30, "#fde047", true)).setOrigin(1, 0).setDepth(6);
      this.cnt = this.add.text(W / 2, BY + BW / 2, "", { ...style(150, "#ffffff", true), stroke: "#0e7490", strokeThickness: 12 }).setOrigin(0.5).setDepth(20).setAlpha(0);
      addSoundToggle(this, this.sfx, "snSound", 664, 62);
      makeButton(this, { x: 24, y: 24, w: 96, h: 80, label: "⏸", size: 38, color: 0x94a3b8, onClick: () => this.pause() });
    }

    updateHud() {
      const st = this.st;
      this.scoreText.setText(String(st.score));
      this.lvlText.setText(`${T.lvl} ${level(st) + 1} · 🐍 ${st.snake.length}`);
      const on = st.combo >= 1 && st.since <= COMBO_WINDOW;
      this.comboText.setText(on ? fill(T.combo, { n: st.combo + 1 }) : "");
    }

    // ---------- drawing the moving picture, every frame ----------
    update(_, delta) {
      if (this.mode === "play" && !this.paused) {
        this.acc += Math.min(delta, 100);
        let ms = tickMs(this.st);
        while (this.acc >= ms && this.mode === "play") {
          this.acc -= ms;
          this.advance();
          ms = tickMs(this.st);
        }
        if (this.mode === "play") this.frac = this.acc / ms;
      }
      drawFrame(this);
    }

    // ---------- one step of the game ----------
    advance() {
      const r = step(this.st);
      if (r.dead) {
        this.die();
        return;
      }
      this.from = fromPositions(this.st.snake, r.old);
      const head = this.st.snake[0];
      const x = px(head);
      const y = py(head);
      if (this.hint && this.st.steps > 6) {
        this.hint.destroy();
        this.hint = null;
      }
      if (r.ate === "food") {
        const lv = level(this.st);
        burst(this, x, y, 0xfb3b5f, 14);
        floatText(this, x, y - 20, `+${r.gained}`, this.st.combo >= 1 ? "#fde047" : "#fda4af", 44);
        this.sfx.pop(this.st.combo * 2);
        haptic(8);
        if (this.st.eaten % 5 === 0) {
          ring(this, x, y, HEAD, 20, 200);
          floatText(this, W / 2, 330, `${T.lvl} ${lv + 1}`, "#22d3ee", 64);
          this.sfx.power();
        }
        if (this.st.bonus && this.st.bonus.ttl === BONUS_LIFE) this.sfx.power();
      } else if (r.ate === "bonus") {
        burst(this, x, y, 0xfde047, 22);
        ring(this, x, y, 0xfde047, 20, 220);
        floatText(this, x, y - 30, `${T.bonus} +50`, "#fde047", 46);
        this.sfx.win();
        haptic([12, 30, 12]);
      }
      this.updateHud();
    }

    die() {
      this.mode = "dying";
      clearSave();
      this.sfx.lose();
      haptic([60, 40, 60]);
      shake(this, 320, 0.016);
      const h = this.st.snake[0];
      burst(this, px(h), py(h), 0xf87171, 20);
      this.time.delayedCall(750, () => this.gameOver());
    }

    // ---------- controls ----------
    turn(d) {
      if (this.mode !== "play" || this.paused) return;
      if (queueDir(this.st, d) && this.hint) this.hint.setAlpha(0.15);
    }

    setupInput() {
      this.input.on("pointerdown", (p, over) => {
        if (over && over.length) return;
        this.anchor = { x: p.x, y: p.y };
      });
      // a turn happens the moment your finger has moved far enough, not when you lift it,
      // and the finger can keep going: up, then left, then down in one swipe
      this.input.on("pointermove", (p) => {
        if (!this.anchor || this.control !== "swipe") return;
        const dx = p.x - this.anchor.x;
        const dy = p.y - this.anchor.y;
        if (Math.hypot(dx, dy) < 26) return;
        this.turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : dy > 0 ? DIRS.down : DIRS.up);
        this.anchor = { x: p.x, y: p.y };
      });
      this.input.on("pointerup", () => (this.anchor = null));

      const onKey = (e) => {
        if (KEYS[e.key]) {
          this.turn(DIRS[KEYS[e.key]]);
          e.preventDefault();
        } else if (e.key === " " || e.key === "p" || e.key === "Escape") this.pause();
      };
      window.addEventListener("keydown", onKey);
      this.events.once("shutdown", () => window.removeEventListener("keydown", onKey));
      this.events.once("destroy", () => window.removeEventListener("keydown", onKey));
    }

    // ---------- countdown, pause, saving ----------
    startCount() {
      this.mode = "count";
      const seq = ["3", "2", "1", T.go];
      let i = 0;
      this.time.addEvent({
        delay: 520,
        repeat: seq.length - 1,
        callback: () => {
          this.cnt.setText(seq[i]).setAlpha(1).setScale(1.5);
          this.tweens.add({ targets: this.cnt, scale: 1, duration: 350, ease: "Back.easeOut" });
          this.sfx.tap();
          if (i === seq.length - 1) {
            this.time.delayedCall(380, () => {
              this.cnt.setAlpha(0);
              if (this.mode === "count") {
                this.mode = "play";
                this.acc = 0;
              }
            });
          }
          i += 1;
        },
      });
    }

    pause() {
      if (this.paused || this.mode !== "play") return;
      this.paused = true;
      this.saveNow(false);
      showPause(this, {
        title: T.paused, resume: T.resume, quit: T.quit,
        onResume: () => {
          this.paused = false;
          this.startCount();
        },
        onQuit: () => {
          this.saveNow(false);
          goTo(this, "title");
        },
      });
    }

    saveNow(show) {
      if (this.mode !== "play" && this.mode !== "count") return;
      const st = this.st;
      if (!st.steps && !st.score) return;
      writeSave({
        v: 1, t: Date.now(), snake: st.snake, dir: st.dir, food: st.food, bonus: st.bonus,
        score: st.score, eaten: st.eaten, combo: st.combo, since: st.since, steps: st.steps,
      });
      if (show) floatText(this, W / 2, 420, T.saved, "#4ade80", 44);
    }

    // saves by itself every 2 seconds, pauses and saves when the tab is hidden, saves when you leave
    setupAutoSave() {
      this.time.addEvent({ delay: 2000, loop: true, callback: () => this.saveNow(false) });
      const hide = () => {
        if (document.visibilityState !== "hidden") return;
        this.pause();
        this.saveNow(false);
      };
      const leave = () => this.saveNow(false);
      document.addEventListener("visibilitychange", hide);
      window.addEventListener("pagehide", leave);
      let done = false;
      const cleanup = () => {
        if (done) return;
        done = true;
        this.saveNow(false);
        document.removeEventListener("visibilitychange", hide);
        window.removeEventListener("pagehide", leave);
      };
      this.events.once("shutdown", cleanup);
      this.events.once("destroy", cleanup);
    }

    restore(save) {
      const st = this.st;
      st.snake = save.snake.map((c) => ({ x: c.x, y: c.y }));
      st.dir = Object.values(DIRS).find((d) => d.x === save.dir.x && d.y === save.dir.y) || DIRS.right;
      st.queue = [];
      st.score = save.score;
      st.eaten = save.eaten;
      st.combo = save.combo;
      st.since = save.since;
      st.steps = save.steps;
      st.bonus = inGrid(save.bonus) && !st.snake.some((c) => c.x === save.bonus.x && c.y === save.bonus.y)
        ? { x: save.bonus.x, y: save.bonus.y, ttl: Math.min(save.bonus.ttl, BONUS_LIFE) }
        : null;
      st.food = { x: save.food.x, y: save.food.y };
      if (st.snake.some((c) => c.x === st.food.x && c.y === st.food.y)) st.food = freeCell(st);
      this.from = st.snake.slice();
      this.frac = 1;
      this.updateHud();
      floatText(this, W / 2, 330, T.saved, "#4ade80", 54);
    }

    askResume(save) {
      this.mode = "ask";
      const D = 60;
      this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.82).setDepth(D).setInteractive();
      this.add.text(W / 2, 400, T.askTitle, style(50, "#22d3ee", true)).setOrigin(0.5).setDepth(D + 1);
      this.add.text(W / 2, 480, fill(T.askInfo, { score: save.score, len: save.snake.length }), style(34, "#ffffff", true)).setOrigin(0.5).setDepth(D + 1);
      makeButton(this, {
        x: 100, y: 570, w: 520, h: 110, label: T.cont, size: 40, color: 0x4ade80, depth: D + 2,
        onClick: () => {
          setResume(true);
          this.scene.restart();
        },
      });
      makeButton(this, {
        x: 100, y: 700, w: 520, h: 100, label: T.newGame, size: 34, color: 0xfde047, depth: D + 2,
        onClick: () => {
          clearSave();
          this.scene.restart();
        },
      });
      makeButton(this, { x: 100, y: 820, w: 520, h: 100, label: T.menu, size: 32, color: 0x94a3b8, depth: D + 2, onClick: () => goTo(this, "title") });
    }

    // ---------- the end ----------
    gameOver() {
      this.mode = "over";
      const st = this.st;
      const stats = saveBest(st.score);
      const name = opts.playerName();
      let status = "";
      if (st.score > 0) {
        status = name
          ? Promise.resolve(opts.saveScore(st.score)).then((res) => (res && res.error ? T.saveFail : fill(T.savedAs, { name })))
          : T.signIn;
      }
      const msg = () => `${fill(T.shareText, { score: st.score })} ${opts.shareUrl}`;
      showResults(this, {
        title: T.over,
        score: st.score,
        line1: stats.isNew && st.score > 0 ? T.newBest : `${T.best} ${stats.best}`,
        line1Color: stats.isNew ? "#4ade80" : "#94a3b8",
        line2: fill(T.length, { len: st.snake.length, lvl: level(st) + 1 }),
        status,
        statusFail: T.saveFail,
        buttons: [
          { label: T.again, color: 0x4ade80, size: 38, onClick: () => this.scene.restart() },
          {
            label: T.board, color: 0xfde047, size: 32,
            onClick: () =>
              showLeaderboard(this, {
                title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
                load: opts.topScores, you: name, accent: 0x22d3ee, hex: "#22d3ee",
              }),
          },
          { label: T.share, color: 0x22c55e, size: 30, onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(msg())}`, "_blank") },
          { label: T.menu, color: 0x94a3b8, size: 32, onClick: () => goTo(this, "title") },
        ],
      });
    }
  }

  return SnakeScene;
}
