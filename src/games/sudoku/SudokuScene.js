// src/games/sudoku/SudokuScene.js
// The Sudoku game: neon board, pencil notes, undo, hints, three mistakes, timer, pause and auto-save.
import { newGame, restart, place, toggleNote, erase, undo, hint, isSolved, filled, snapshot, fromSnapshot, ROW, COL, BOX } from "./game";
import { STR } from "./strings";
import { saveSolve, getDiff, readSave, writeSave, clearSave, setResume, takeResume, fmtTime } from "./progress";
import { makeButton, addSoundToggle, goTo, FONT } from "../core/ui";
import { makeSfx, readSoundPref } from "../core/sfx";
import { burst, ring, floatText, shake, haptic } from "../core/juice";
import { showResults, showPause } from "../core/Results";
import { W, H, BX, BY, BW, CELL, PAD_Y, TOOL_Y, cellX, cellY, cellAt, buildBoard, paintCells, paintValues, paintPad, paintTools } from "./view";

const txt = (size, color = "#ffffff") => ({ fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: "bold" });

// opts: { lang }
export function makeSudokuScene(Phaser, opts) {
  const L = opts.lang === "af" ? "af" : "en";
  const T = STR[L];
  const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
  let retry = null; // the same puzzle again after a game over

  class SudokuScene extends Phaser.Scene {
    constructor() {
      super("play");
    }

    create() {
      this.T = T;
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.sfx = makeSfx(readSoundPref("suSound"));
      this.mode = "play"; // play, dying, won, over, ask
      this.paused = false;
      this.sel = -1;
      this.noteMode = false;
      this.shown = {};

      buildBoard(this);
      this.timerText = this.add.text(W / 2, 62, "00:00", txt(60)).setOrigin(0.5).setDepth(6);
      this.diffText = this.add.text(W / 2, 128, "", txt(26, "#a78bfa")).setOrigin(0.5).setDepth(6);
      this.lives = [0, 1, 2].map((k) => this.add.text(560 + k * 46, 128, "✖", txt(34, "#334155")).setOrigin(0.5).setDepth(6));
      addSoundToggle(this, this.sfx, "suSound", 664, 62);
      makeButton(this, { x: 24, y: 24, w: 96, h: 80, label: "⏸", size: 38, color: 0x94a3b8, onClick: () => this.pause() });
      this.input.on("pointerdown", (p, over) => this.tap(p.x, p.y, over));
      this.setupKeys();
      this.setupAutoSave();

      // a saved game? CONTINUE brings it back; a game over can retry the same puzzle
      const raw = readSave();
      const saved = raw ? fromSnapshot(raw) : null;
      if (raw && !saved) clearSave();
      const resume = takeResume();
      if (retry) {
        this.g = retry;
        retry = null;
      } else if (saved && resume) this.g = saved;
      else if (saved) this.g = saved;
      else this.g = newGame(getDiff());
      this.refresh();
      if (saved && !resume && this.g === saved) this.askResume(saved);
      this.game.events.emit("scene-change", "play");
    }

    // ---------- drawing ----------
    refresh() {
      paintCells(this);
      paintValues(this);
      paintPad(this);
      paintTools(this, T);
      this.diffText.setText(T[this.g.diff]);
      this.lives.forEach((l, k) => l.setColor(k < this.g.mistakes ? "#ef4444" : "#334155"));
      this.timer();
    }

    timer() {
      const t = fmtTime(this.g.seconds);
      if (this.shown.t !== t) {
        this.shown.t = t;
        this.timerText.setText(t);
      }
    }

    update(_, delta) {
      if (this.mode === "play" && !this.paused) {
        this.g.seconds += delta / 1000;
        this.timer();
      }
    }

    // ---------- touches ----------
    tap(x, y, over) {
      if ((over && over.length) || this.mode !== "play" || this.paused) return;
      const c = cellAt(x, y);
      if (c >= 0) {
        this.sel = c;
        this.sfx.tap();
        this.refresh();
      } else if (y >= PAD_Y && y < PAD_Y + 104) {
        const n = Math.floor((x - 21) / 76) + 1;
        if (n >= 1 && n <= 9 && (x - 21) % 76 < 70) this.enter(n);
      } else if (y >= TOOL_Y && y < TOOL_Y + 92) {
        const k = Math.floor((x - 10) / 180);
        if (k >= 0 && k <= 3 && (x - 10) % 180 < 160) this.tool(k);
      }
    }

    toast(msg) {
      floatText(this, W / 2, BY + BW + 20, msg, "#fca5a5", 34);
    }

    enter(n) {
      const g = this.g;
      if (this.sel < 0) return this.toast(T.pick);
      if (this.noteMode) {
        if (toggleNote(g, this.sel, n)) this.sfx.tap();
        return this.refresh();
      }
      const i = this.sel;
      const r = place(g, i, n);
      if (!r) return;
      this.refresh();
      const cx = cellX(i) + CELL / 2;
      const cy = cellY(i) + CELL / 2;
      if (r.wrong) {
        this.sfx.lose();
        haptic([30, 30, 30]);
        shake(this, 160, 0.006);
        floatText(this, cx, cy - 40, T.wrong, "#fca5a5", 30);
        if (r.over) this.die();
        return;
      }
      this.sfx.pop(0);
      haptic(6);
      this.valText[i].setScale(1.5);
      this.tweens.add({ targets: this.valText[i], scale: 1, duration: 200, ease: "Back.easeOut" });
      this.flashUnits(i);
      if (r.solved) this.win();
    }

    // a finished row, column or box lights up
    flashUnits(i) {
      const g = this.g;
      const done = (match) => [...Array(81).keys()].filter(match).every((k) => g.vals[k] === g.sol[k]);
      const units = [];
      if (done((k) => ROW(k) === ROW(i))) units.push([BX, cellY(i), BW, CELL]);
      if (done((k) => COL(k) === COL(i))) units.push([cellX(i), BY, CELL, BW]);
      if (done((k) => BOX(k) === BOX(i))) units.push([BX + Math.floor(COL(i) / 3) * CELL * 3, BY + Math.floor(ROW(i) / 3) * CELL * 3, CELL * 3, CELL * 3]);
      units.forEach(([x, y, w, h]) => {
        const r = this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x22d3ee, 0.4).setDepth(7);
        this.tweens.add({ targets: r, alpha: 0, duration: 500, onComplete: () => r.destroy() });
      });
      if (units.length) {
        this.sfx.power();
        haptic(12);
      }
    }

    tool(k) {
      const g = this.g;
      if (k === 0) {
        const i = undo(g);
        if (i >= 0) this.sel = i;
        this.sfx.tap();
      } else if (k === 1) {
        if (this.sel < 0) return this.toast(T.pick);
        if (erase(g, this.sel)) this.sfx.tap();
      } else if (k === 2) {
        this.noteMode = !this.noteMode;
        this.sfx.tap();
      } else {
        const i = hint(g, this.sel);
        if (i < 0) return;
        this.sel = i;
        this.sfx.power();
        ring(this, cellX(i) + CELL / 2, cellY(i) + CELL / 2, 0xfde047, 20, 140);
        burst(this, cellX(i) + CELL / 2, cellY(i) + CELL / 2, 0xfde047, 10);
        this.refresh();
        if (isSolved(g)) return this.win();
      }
      this.refresh();
    }

    setupKeys() {
      const onKey = (e) => {
        if (this.mode !== "play" || this.paused) return;
        const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
        if (/^[1-9]$/.test(e.key)) this.enter(Number(e.key));
        else if (e.key === "Backspace" || e.key === "Delete") this.tool(1);
        else if (e.key === "n" || e.key === "N") this.tool(2);
        else if (e.key === "u" || e.key === "U") this.tool(0);
        else if (e.key === "h" || e.key === "H") this.tool(3);
        else if (e.key === "p" || e.key === "P" || e.key === "Escape") this.pause();
        else if (move) {
          this.sel = Math.max(0, Math.min(80, (this.sel < 0 ? 40 : this.sel) + move));
          this.refresh();
          e.preventDefault();
        }
      };
      window.addEventListener("keydown", onKey);
      this.events.once("shutdown", () => window.removeEventListener("keydown", onKey));
      this.events.once("destroy", () => window.removeEventListener("keydown", onKey));
    }

    // ---------- pause and saving ----------
    pause() {
      if (this.paused || this.mode !== "play") return;
      this.paused = true;
      this.saveNow();
      showPause(this, {
        title: T.paused, resume: T.resume, quit: T.quit,
        onResume: () => (this.paused = false),
        onQuit: () => {
          this.saveNow();
          goTo(this, "title");
        },
      });
    }

    saveNow() {
      if (this.mode !== "play") return;
      if (!this.g.history.length && this.g.seconds < 5 && !this.g.hintsUsed) return;
      writeSave(snapshot(this.g));
    }

    // saves by itself every 2 seconds, pauses when the tab is hidden, saves when you leave
    setupAutoSave() {
      this.time.addEvent({ delay: 2000, loop: true, callback: () => this.saveNow() });
      const hide = () => {
        if (document.visibilityState === "hidden") this.pause();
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

    askResume(saved) {
      this.mode = "ask";
      const D = 60;
      this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.86).setDepth(D).setInteractive();
      this.add.text(W / 2, 400, T.askTitle, txt(50, "#d8b4fe")).setOrigin(0.5).setDepth(D + 1);
      this.add.text(W / 2, 480, fill(T.askInfo, { diff: T[saved.diff], time: fmtTime(saved.seconds) }), txt(34)).setOrigin(0.5).setDepth(D + 1);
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
    win() {
      if (this.mode !== "play") return;
      this.mode = "won";
      clearSave();
      const g = this.g;
      const secs = Math.floor(g.seconds);
      const st = saveSolve(g.diff, secs);
      this.sfx.win();
      haptic([20, 30, 20, 30, 80]);
      for (let i = 0; i < 8; i++) this.time.delayedCall(i * 140, () => burst(this, 80 + Math.random() * 560, 260 + Math.random() * 560, [0x22d3ee, 0xa855f7, 0xfde047, 0x4ade80][i % 4], 16));
      this.time.delayedCall(1300, () => {
        this.mode = "over";
        showResults(this, {
          title: T.solved, titleColor: "#4ade80", score: fmtTime(secs),
          line1: st.isNew ? T.newBest : `${T.bestTime} ${fmtTime(st.best)}`,
          line1Color: st.isNew ? "#4ade80" : "#94a3b8",
          line2: fill(T.stats, { diff: T[g.diff], h: g.hintsUsed, m: g.mistakes }),
          buttons: [
            { label: T.nextPuzzle, color: 0x4ade80, size: 38, onClick: () => this.scene.restart() },
            { label: T.menu, color: 0x94a3b8, size: 32, onClick: () => goTo(this, "title") },
          ],
        });
      });
    }

    die() {
      if (this.mode !== "play") return;
      this.mode = "dying";
      clearSave();
      shake(this, 300, 0.014);
      this.time.delayedCall(1000, () => {
        this.mode = "over";
        const g = this.g;
        showResults(this, {
          title: T.over, score: fill(T.done, { p: Math.round((filled(g) / 81) * 100) }),
          line1: T.overLine, line1Color: "#f87171",
          line2: fill(T.stats, { diff: T[g.diff], h: g.hintsUsed, m: g.mistakes }),
          buttons: [
            { label: T.samePuzzle, color: 0x4ade80, size: 36, onClick: () => { retry = restart(g); this.scene.restart(); } },
            { label: T.newPuzzle, color: 0xfde047, size: 34, onClick: () => this.scene.restart() },
            { label: T.menu, color: 0x94a3b8, size: 32, onClick: () => goTo(this, "title") },
          ],
        });
      });
    }
  }

  return SudokuScene;
}
