// src/games/block-rush/BlockScene.js
// The Block Rush game: ghost piece, hold, next queue, lock delay, levels, combos, pause, auto-save.
import { newGame, tick, move, rotate, hold, hardDrop, snapshot, fromSnapshot, level, cells } from "./engine";
import { STR } from "./strings";
import { saveBest, readBest, readSave, writeSave, clearSave, setResume, takeResume, getControl } from "./progress";
import { makeButton, addSoundToggle, goTo, FONT } from "../core/ui";
import { makeSfx, readSoundPref } from "../core/sfx";
import { burst, ring, floatText, shake, haptic } from "../core/juice";
import { showResults, showPause } from "../core/Results";
import { showLeaderboard } from "../core/Board";
import { W, H, BX, BY, BW, BH, CELL, COLORS, buildBoard, drawFrame } from "./view";
import { setupInput, buildPad } from "./input";

// opts: { lang, shareUrl, playerName(), saveScore(score) -> Promise<{error}>, topScores() -> Promise<[{name,score}]> }
export function makeBlockScene(Phaser, opts) {
  const L = opts.lang === "af" ? "af" : "en";
  const T = STR[L];
  const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
  const style = (size, color = "#ffffff", bold = true) => ({
    fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? "bold" : "normal",
  });

  class BlockScene extends Phaser.Scene {
    constructor() {
      super("play");
    }

    create() {
      this.T = T;
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.sfx = makeSfx(readSoundPref("brSound"));
      this.control = getControl();
      this.s = newGame();
      this.mode = "count"; // count, play, dying, over, ask
      this.paused = false;
      this.soft = false;
      this.locks = 0;
      this.lastLevel = 1;

      buildBoard(this);
      this.gfx = this.add.graphics().setDepth(4);
      this.scoreText = this.add.text(W / 2, 74, "0", { ...style(76), stroke: "#6d28d9", strokeThickness: 8 }).setOrigin(0.5).setDepth(6);
      this.infoText = this.add.text(W / 2, 142, "", style(26, "#94a3b8")).setOrigin(0.5).setDepth(6);
      this.cnt = this.add.text(W / 2, BY + BH / 2, "", { ...style(150), stroke: "#6d28d9", strokeThickness: 12 }).setOrigin(0.5).setDepth(20).setAlpha(0);
      addSoundToggle(this, this.sfx, "brSound", 664, 62);
      makeButton(this, { x: 24, y: 24, w: 96, h: 80, label: "⏸", size: 38, color: 0x94a3b8, onClick: () => this.pause() });
      if (this.control === "pad") buildPad(this);
      else {
        this.hint = this.add
          .text(W / 2, 1120, `${T.hint1}\n${T.hint2}`, { ...style(26, "#64748b"), align: "center", lineSpacing: 12 })
          .setOrigin(0.5)
          .setDepth(5);
      }
      setupInput(this);
      this.setupAutoSave();

      // a saved game waiting? CONTINUE brings it back, NEW GAME starts over
      const save = readSave();
      const resume = takeResume();
      const restored = save ? fromSnapshot(save) : null;
      if (save && !restored) clearSave();
      if (restored && resume) {
        this.s = restored;
        this.lastLevel = level(restored);
        floatText(this, W / 2, 330, T.saved, "#4ade80", 54);
        this.updateHud();
        this.startCount();
      } else if (restored) {
        this.updateHud();
        this.askResume(save);
      } else {
        this.updateHud();
        this.startCount();
      }
      this.game.events.emit("scene-change", "play");
    }

    // ---------- every frame ----------
    update(_, delta) {
      if (this.mode === "play" && !this.paused) {
        const ev = tick(this.s, Math.min(delta, 100), this.soft);
        if (ev.rows && this.soft) this.updateHud();
        if (ev.locked) this.afterLock(ev.locked);
      }
      drawFrame(this);
    }

    updateHud() {
      const s = this.s;
      this.scoreText.setText(String(s.score));
      this.levelVal.setText(String(level(s)));
      this.linesVal.setText(String(s.lines));
      if (s.combo >= 1) this.infoText.setText(fill(T.combo, { n: s.combo + 1 })).setColor("#fde047");
      else this.infoText.setText(`${T.best} ${Math.max(readBest().best, s.score)}`).setColor("#64748b");
    }

    // ---------- your moves ----------
    act(a) {
      if (this.mode !== "play" || this.paused) return;
      const s = this.s;
      if (a === "left") move(s, -1);
      else if (a === "right") move(s, 1);
      else if (a === "rotCW" || a === "rotCCW") {
        if (rotate(s, a === "rotCW" ? 1 : -1)) this.sfx.tap();
      } else if (a === "hold") {
        if (hold(s)) {
          this.sfx.pop(0);
          haptic(10);
          if (s.over) this.die();
        }
      } else if (a === "hard") this.doHard();
    }

    doHard() {
      const before = cells(this.s.piece).filter((c) => c.y >= 0);
      const topY = before.length ? Math.min(...before.map((c) => c.y)) : 0;
      const color = COLORS[this.s.piece.k];
      const r = hardDrop(this.s);
      // a quick streak shows where the piece fell from
      new Set(r.cells.map((c) => c.x)).forEach((x) => {
        const bottom = Math.max(...r.cells.filter((c) => c.x === x).map((c) => c.y));
        const streak = this.add.rectangle(BX + x * CELL + CELL / 2, BY + ((topY + bottom) / 2) * CELL + CELL / 2, CELL - 8, (bottom - topY + 1) * CELL, color, 0.28).setDepth(3);
        this.tweens.add({ targets: streak, alpha: 0, duration: 220, onComplete: () => streak.destroy() });
      });
      this.sfx.fire();
      haptic(12);
      shake(this, 120, 0.004);
      this.afterLock(r);
    }

    afterLock(r) {
      this.locks += 1;
      if (this.hint && this.locks >= 4) {
        this.hint.destroy();
        this.hint = null;
      }
      if (!r.cleared) this.sfx.pop(0);
      if (r.cleared) {
        r.rows.forEach((row) => {
          const flash = this.add.rectangle(BX + BW / 2, BY + row * CELL + CELL / 2, BW, CELL, 0xffffff, 0.85).setDepth(7);
          this.tweens.add({ targets: flash, alpha: 0, scaleY: 1.6, duration: 320, onComplete: () => flash.destroy() });
          burst(this, BX + BW / 2, BY + row * CELL + CELL / 2, 0xd8b4fe, 10);
        });
        const label = [fill("+{g}", { g: r.gained }), T.clear[r.cleared]].filter(Boolean);
        if (r.b2bBonus) label.push(T.bonus);
        floatText(this, W / 2, BY + 260, label.join("\n"), r.tetris ? "#fde047" : "#e9d5ff", r.tetris ? 54 : 44);
        if (r.tetris) {
          this.sfx.win();
          shake(this, 260, 0.012);
          haptic([20, 30, 20, 30, 60]);
        } else {
          this.sfx.power();
          haptic(14);
        }
      }
      if (r.level > this.lastLevel) {
        this.lastLevel = r.level;
        floatText(this, W / 2, 360, fill(T.lvlUp, { n: r.level }), "#22d3ee", 66);
        ring(this, W / 2, BY + BH / 2, 0x22d3ee, 30, 360);
      }
      this.updateHud();
      if (r.over) this.die();
    }

    die() {
      if (this.mode === "dying" || this.mode === "over") return;
      this.mode = "dying";
      this.soft = false;
      clearSave();
      this.sfx.lose();
      haptic([60, 40, 60]);
      shake(this, 320, 0.016);
      this.time.delayedCall(950, () => this.gameOver());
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
              if (this.mode === "count") this.mode = "play";
            });
          }
          i += 1;
        },
      });
    }

    pause() {
      if (this.paused || this.mode !== "play") return;
      this.paused = true;
      this.soft = false;
      this.saveNow();
      showPause(this, {
        title: T.paused, resume: T.resume, quit: T.quit,
        onResume: () => {
          this.paused = false;
          this.startCount();
        },
        onQuit: () => {
          this.saveNow();
          goTo(this, "title");
        },
      });
    }

    saveNow() {
      if (this.mode !== "play" && this.mode !== "count") return;
      const s = this.s;
      if (!s.score && !s.lines && !this.locks) return;
      writeSave(snapshot(s));
    }

    // saves by itself every 2 seconds, pauses and saves when the tab is hidden, saves when you leave
    setupAutoSave() {
      this.time.addEvent({ delay: 2000, loop: true, callback: () => this.saveNow() });
      const hide = () => {
        if (document.visibilityState !== "hidden") return;
        this.pause();
        this.saveNow();
      };
      const leave = () => this.saveNow();
      document.addEventListener("visibilitychange", hide);
      window.addEventListener("pagehide", leave);
      let done = false;
      const cleanup = () => {
        if (done) return;
        done = true;
        this.saveNow();
        document.removeEventListener("visibilitychange", hide);
        window.removeEventListener("pagehide", leave);
      };
      this.events.once("shutdown", cleanup);
      this.events.once("destroy", cleanup);
    }

    askResume(save) {
      this.mode = "ask";
      const D = 60;
      this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.82).setDepth(D).setInteractive();
      this.add.text(W / 2, 400, T.askTitle, style(50, "#d8b4fe")).setOrigin(0.5).setDepth(D + 1);
      this.add.text(W / 2, 480, fill(T.askInfo, { score: save.score, lines: save.lines }), style(34)).setOrigin(0.5).setDepth(D + 1);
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
      const s = this.s;
      const stats = saveBest(s.score);
      const name = opts.playerName();
      let status = "";
      if (s.score > 0) {
        status = name
          ? Promise.resolve(opts.saveScore(s.score)).then((res) => (res && res.error ? T.saveFail : fill(T.savedAs, { name })))
          : T.signIn;
      }
      const msg = () => `${fill(T.shareText, { score: s.score })} ${opts.shareUrl}`;
      showResults(this, {
        title: T.over,
        score: s.score,
        line1: stats.isNew && s.score > 0 ? T.newBest : `${T.best} ${stats.best}`,
        line1Color: stats.isNew ? "#4ade80" : "#94a3b8",
        line2: fill(T.stats, { lines: s.lines, lvl: level(s) }),
        status,
        statusFail: T.saveFail,
        buttons: [
          { label: T.again, color: 0x4ade80, size: 38, onClick: () => this.scene.restart() },
          {
            label: T.board, color: 0xfde047, size: 32,
            onClick: () =>
              showLeaderboard(this, {
                title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
                load: opts.topScores, you: name, accent: 0xa855f7, hex: "#a855f7",
              }),
          },
          { label: T.share, color: 0x22c55e, size: 30, onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(msg())}`, "_blank") },
          { label: T.menu, color: 0x94a3b8, size: 32, onClick: () => goTo(this, "title") },
        ],
      });
    }
  }

  return BlockScene;
}
