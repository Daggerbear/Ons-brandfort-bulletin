// src/games/whack-a-mole/MoleScene.js
// The Whack-a-Mole game: waves, mole types, bosses, power-ups, combos, hearts, pause and a save at every wave.
import { newRun, startWave, tick, tap, mult, NEW_KINDS } from "./engine";
import { STR } from "./strings";
import { saveBest, readBest, readSave, writeSave, clearSave, setResume, takeResume } from "./progress";
import { makeButton, addSoundToggle, goTo, FONT } from "../core/ui";
import { makeSfx, readSoundPref } from "../core/sfx";
import { burst, ring, floatText, shake, haptic } from "../core/juice";
import { showResults, showPause } from "../core/Results";
import { showLeaderboard } from "../core/Board";
import { W, H, holeX, holeY, holeAt, buildGarden, buildHud, drawHud } from "./view";
import { drawCreature, swingHammer } from "./moles";

const KIND_COLOR = { mole: 0xc9955c, fast: 0x60a5fa, helmet: 0xcbd5e1, golden: 0xfde047, boss: 0xa78bfa, bomb: 0xfb923c };

// opts: { lang, shareUrl, playerName(), saveScore(score) -> Promise<{error}>, topScores() -> Promise<[{name,score}]> }
export function makeMoleScene(Phaser, opts) {
  const L = opts.lang === "af" ? "af" : "en";
  const T = STR[L];
  const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
  const style = (size, color = "#ffffff") => ({ fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: "bold" });

  class MoleScene extends Phaser.Scene {
    constructor() {
      super("play");
    }

    create() {
      this.T = T;
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.sfx = makeSfx(readSoundPref("wmSound"));
      this.s = newRun();
      this.mode = "play"; // play, dying, over, ask
      this.paused = false;
      this.shown = {};

      buildGarden(this);
      buildHud(this);
      addSoundToggle(this, this.sfx, "wmSound", 664, 62);
      makeButton(this, { x: 24, y: 24, w: 96, h: 80, label: "⏸", size: 38, color: 0x94a3b8, onClick: () => this.pause() });

      this.input.on("pointerdown", (p, over) => {
        if (over && over.length) return;
        this.whack(p.x, p.y);
      });
      const hide = () => {
        if (document.visibilityState === "hidden") this.pause();
      };
      document.addEventListener("visibilitychange", hide);
      const off = () => document.removeEventListener("visibilitychange", hide);
      this.events.once("shutdown", off);
      this.events.once("destroy", off);

      // a saved game? it brings you back to the start of the wave you reached
      const save = readSave();
      const resume = takeResume();
      if (save && resume) {
        this.s = newRun();
        this.s.hearts = save.hearts;
        this.s.score = save.score;
        startWave(this.s, save.wave);
        this.showIntro();
      } else if (save) {
        this.askResume(save);
      } else {
        this.showIntro();
      }
      this.game.events.emit("scene-change", "play");
    }

    // ---------- every frame ----------
    update(_, delta) {
      if (this.mode === "play" && !this.paused) {
        const ev = tick(this.s, Math.min(delta, 100));
        if (ev.length) this.handle(ev);
      }
      this.draw();
    }

    draw() {
      const s = this.s;
      const now = this.time.now;
      this.gfx.clear();
      s.holes.forEach((h, i) => {
        if (h) drawCreature(this.gfx, holeX(i), holeY(i), h, now);
      });
      drawHud(this);
      this.setText("scoreText", String(s.score));
      this.setText("waveText", fill(T.waveShort, { n: s.wave }));
      this.setText("timeText", fill(T.time, { s: Math.ceil(s.timeLeft / 1000) }));
      this.setText("goalText", s.cfg.boss ? `👑 ${T.bossName.replace("!", "")}` : `${s.count} / ${s.cfg.quota}`);
      this.setText("comboText", s.combo >= 2 ? fill(T.combo, { n: s.combo, m: mult(s) * (s.star > 0 ? 2 : 1) }) : `${T.best} ${Math.max(readBest().best, s.score)}`);
      this.comboText.setColor(s.combo >= 2 ? "#fde047" : "#64748b");
      const fx = [];
      if (s.star > 0) fx.push(fill(T.star, { s: Math.ceil(s.star / 1000) }));
      if (s.mega > 0) fx.push(fill(T.mega, { n: s.mega }));
      this.setText("fxText", fx.join("   "));
    }

    setText(name, value) {
      if (this.shown[name] === value) return;
      this.shown[name] = value;
      this[name].setText(value);
    }

    // ---------- the player ----------
    whack(x, y) {
      const s = this.s;
      if (this.mode !== "play" || this.paused || s.phase !== "play") return;
      const hole = holeAt(x, y);
      if (hole < 0) return;
      swingHammer(this, holeX(hole), holeY(hole) - 40, s.mega > 0);
      this.handle(tap(s, hole));
    }

    // ---------- what happened ----------
    handle(events) {
      for (const e of events) {
        const x = e.hole !== undefined ? holeX(e.hole) : W / 2;
        const y = e.hole !== undefined ? holeY(e.hole) - 70 : 600;
        if (e.t === "intro") this.showIntro();
        else if (e.t === "go") this.go();
        else if (e.t === "whack" || e.t === "hit") {
          const col = KIND_COLOR[e.kind] || 0xffffff;
          burst(this, x, y, col, e.t === "whack" ? 14 : 7);
          const big = e.mult > 1 ? ` x${e.mult}` : "";
          floatText(this, x, y - 20, `+${e.gained}${big}`, e.kind === "golden" ? "#fde047" : e.mult > 1 ? "#fde047" : "#ffffff", e.kind === "golden" ? 56 : 42);
          this.sfx.pop(Math.min(8, e.combo || 0));
          haptic(8);
          if (e.kind === "boss") shake(this, e.t === "whack" ? 400 : 130, e.t === "whack" ? 0.016 : 0.006);
          else if (e.kind === "golden") {
            ring(this, x, y, 0xfde047, 20, 200);
            this.sfx.win();
          }
        } else if (e.t === "bomb") {
          burst(this, x, y, 0xfb923c, 26);
          ring(this, x, y, 0xef4444, 20, 260);
          floatText(this, W / 2, 560, T.bomb, "#f87171", 64);
          this.sfx.lose();
          shake(this, 300, 0.014);
          haptic([50, 30, 50]);
        } else if (e.t === "item") {
          ring(this, x, y, 0xfde047, 20, 200);
          floatText(this, x, y - 20, T.item[e.kind], "#fde047", 52);
          this.sfx.power();
          haptic(12);
        } else if (e.t === "mega") {
          this.sfx.fire();
        } else if (e.t === "miss") {
          this.sfx.tap();
        } else if (e.t === "bossHop") {
          this.sfx.tap();
        } else if (e.t === "waveClear") {
          this.sfx.win();
          haptic([20, 30, 20, 30, 60]);
          for (let i = 0; i < 6; i++) this.time.delayedCall(i * 150, () => burst(this, 100 + Math.random() * 520, 500 + Math.random() * 400, [0xfde047, 0x4ade80, 0x22d3ee][i % 3], 14));
          const lines = [fill(T.clearedSub, { b: e.bonus }), fill(T.timeBonus, { t: e.timeBonus })];
          if (e.heartUp) lines.push(T.heartUp);
          this.banner(T.cleared, lines.join("\n"), "#4ade80");
        } else if (e.t === "waveFail") {
          this.sfx.lose();
          shake(this, 250, 0.01);
          if (e.hearts > 0) this.banner(T.failed, T.failedSub, "#f87171");
        } else if (e.t === "over") {
          this.die();
        }
      }
    }

    banner(title, sub, color) {
      this.bannerTop.setText(title).setColor(color).setAlpha(1).setScale(0.6);
      this.bannerSub.setText(sub || "").setAlpha(sub ? 1 : 0);
      this.tweens.add({ targets: this.bannerTop, scale: 1, duration: 320, ease: "Back.easeOut" });
    }

    hideBanner() {
      this.tweens.add({ targets: [this.bannerTop, this.bannerSub], alpha: 0, duration: 220 });
    }

    // the banner before every wave: what to do, and what is new
    showIntro() {
      const s = this.s;
      const lines = [s.cfg.boss ? T.bossGoal : fill(T.goal, { q: s.cfg.quota })];
      (NEW_KINDS[s.wave] || []).forEach((k) => lines.push(T.kinds[k]));
      if (s.wave === 1) lines.push(T.tapHint);
      this.banner(s.cfg.boss ? T.bossName : fill(T.wave, { n: s.wave }), lines.join("\n"), s.cfg.boss ? "#c4b5fd" : "#ffffff");
      writeSave({ v: 1, wave: s.wave, hearts: s.hearts, score: s.score });
    }

    go() {
      this.hideBanner();
      this.sfx.tap();
      const g = this.add.text(W / 2, 560, T.go, { ...style(110, "#fde047"), stroke: "#14532d", strokeThickness: 12 }).setOrigin(0.5).setDepth(20);
      this.tweens.add({ targets: g, scale: 1.5, alpha: 0, duration: 520, onComplete: () => g.destroy() });
    }

    die() {
      if (this.mode !== "play") return;
      this.mode = "dying";
      clearSave();
      this.hideBanner();
      this.time.delayedCall(1200, () => this.gameOver());
    }

    // ---------- pause and saved game ----------
    pause() {
      if (this.paused || this.mode !== "play") return;
      this.paused = true;
      showPause(this, {
        title: T.paused, resume: T.resume, quit: T.quit,
        onResume: () => (this.paused = false),
        onQuit: () => goTo(this, "title"),
      });
    }

    askResume(save) {
      this.mode = "ask";
      const D = 60;
      this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.82).setDepth(D).setInteractive();
      this.add.text(W / 2, 400, T.askTitle, style(50, "#4ade80")).setOrigin(0.5).setDepth(D + 1);
      this.add.text(W / 2, 480, fill(T.askInfo, { wave: save.wave, score: save.score }), style(34)).setOrigin(0.5).setDepth(D + 1);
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
      const stats = saveBest(s.score, s.wave);
      const name = opts.playerName();
      let status = "";
      if (s.score > 0) {
        status = name
          ? Promise.resolve(opts.saveScore(s.score)).then((res) => (res && res.error ? T.saveFail : fill(T.savedAs, { name })))
          : T.signIn;
      }
      const msg = () => `${fill(T.shareText, { score: s.score, wave: s.wave })} ${opts.shareUrl}`;
      showResults(this, {
        title: T.over,
        score: s.score,
        line1: stats.isNew && s.score > 0 ? T.newBest : `${T.best} ${stats.best}`,
        line1Color: stats.isNew ? "#4ade80" : "#94a3b8",
        line2: fill(T.stats, { wave: s.wave, combo: s.bestCombo }),
        status,
        statusFail: T.saveFail,
        buttons: [
          { label: T.again, color: 0x4ade80, size: 38, onClick: () => this.scene.restart() },
          {
            label: T.board, color: 0xfde047, size: 32,
            onClick: () =>
              showLeaderboard(this, {
                title: T.boardTitle, loadingText: T.loading, emptyText: T.boardEmpty, close: T.close,
                load: opts.topScores, you: name, accent: 0x4ade80, hex: "#4ade80",
              }),
          },
          { label: T.share, color: 0x22c55e, size: 30, onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(msg())}`, "_blank") },
          { label: T.menu, color: 0x94a3b8, size: 32, onClick: () => goTo(this, "title") },
        ],
      });
    }
  }

  return MoleScene;
}
