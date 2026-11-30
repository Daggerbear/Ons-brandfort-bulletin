// src/games/battleship/BattleshipScene.js
import { SIZE, FLEET, canPlace, randomFleet, shoot, aiPick, isSunk, shipAt } from "./engine";
import { BoardView } from "./BoardView";
import { STR } from "./strings";
import { makeButton, addSoundToggle, goTo, FONT } from "../core/ui";
import { makeSfx, readSoundPref } from "../core/sfx";
import { drawOcean } from "./ocean";
import { effectiveLevel, finishMatch } from "./progress";
import { burst, ring, floatText, shake, haptic } from "../core/juice";

const BIG = { x: 40, y: 170, cell: 64 };
const MINI = { x: 40, y: 880, cell: 32 };

// opts: { lang, shareUrl }
export function makeBattleshipScene(Phaser, opts) {
  const T = STR[opts.lang === "af" ? "af" : "en"];
  const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
  const shipName = (id) => T.ships[id];
  const style = (size, color = "#ffffff", bold = false) => ({
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    fontStyle: bold ? "bold" : "normal",
  });

  class BattleshipScene extends Phaser.Scene {
    constructor() {
      super("battleship");
    }

    create() {
      this.W = this.scale.width;
      this.H = this.scale.height;
      this.sfx = makeSfx(readSoundPref("bsSound"));
      this.level = effectiveLevel();
      this.phase = "place"; // place, battle, over
      this.turn = "me"; // me, foe, none
      this.horizontal = true;
      this.mine = { ships: [], shots: {} }; // my fleet, and the enemy's shots at it
      this.foe = { ships: randomFleet(), shots: {} }; // enemy fleet, and my shots at it
      this.drag = null;
      this.ghost = null;
      this.aimCell = null;
      this.stats = { shots: 0, hits: 0 };
      this.placeUi = [];
      this.battleUi = [];

      this.cameras.main.fadeIn(300, 0, 0, 0);
      drawOcean(this);
      this.views = {
        place: new BoardView(this, BIG.x, BIG.y, BIG.cell),
        foe: new BoardView(this, BIG.x, BIG.y, BIG.cell),
        mini: new BoardView(this, MINI.x, MINI.y, MINI.cell),
      };
      this.views.foe.setVisible(false);
      this.views.mini.setVisible(false);
      this.buildHud();
      this.buildPlacementUi();
      this.buildBattleUi();
      this.setupInput();

      this.say(T.placeTitle, T.placeHint, "#67e8f9");
      this.afterPlaceChange();
      this.game.events.emit("scene-change", "battleship");
    }

    buildHud() {
      const { W } = this;
      this.banner = this.add
        .text(W / 2, 62, "", style(42, "#67e8f9", true))
        .setOrigin(0.5)
        .setDepth(6);
      this.sub = this.add
        .text(W / 2, 122, "", { ...style(26, "#a5f3fc"), align: "center", wordWrap: { width: 640 } })
        .setOrigin(0.5)
        .setDepth(6);

      addSoundToggle(this, this.sfx, "bsSound", 664, 62);
      makeButton(this, {
        x: 24, y: 24, w: 96, h: 80, label: "✕", size: 36, color: 0x94a3b8,
        onClick: () => this.confirmQuit(),
      });
    }

    confirmQuit() {
      if (this.quitUi) return;
      const D = 120;
      const dim = this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x000000, 0.78).setDepth(D).setInteractive();
      const q = this.add.text(this.W / 2, 520, T.quitAsk, style(44, "#ffffff", true)).setOrigin(0.5).setDepth(D + 1);
      const close = () => {
        this.quitUi.forEach((o) => o.destroy && o.destroy());
        this.quitUi = null;
      };
      const yes = makeButton(this, { x: 100, y: 620, w: 240, h: 100, label: T.yes, size: 38, color: 0xf87171, depth: D + 2, onClick: () => goTo(this, "title") });
      const no = makeButton(this, { x: 380, y: 620, w: 240, h: 100, label: T.no, size: 38, color: 0x4ade80, depth: D + 2, onClick: close });
      this.quitUi = [dim, q, yes, no];
    }

    say(main, sub, color = "#67e8f9") {
      this.banner.setText(main).setColor(color);
      this.sub.setText(sub || "");
    }

    // ---------- placement screen ----------
    buildPlacementUi() {
      this.placeText = this.add.text(this.W / 2, 872, "", style(32, "#ffffff", true)).setOrigin(0.5).setDepth(6);
      const levelName = T.levels[this.level - 1];
      const lvl = this.add
        .text(this.W / 2, 1236, fill(T.enemyLevel, { level: `${levelName} (${this.level})` }), style(26, "#94a3b8"))
        .setOrigin(0.5)
        .setDepth(6);

      this.ui = {};
      this.ui.rotate = makeButton(this, {
        x: 40, y: 940, w: 200, h: 100, label: `⟳ ${T.rotate}`, size: 30,
        onClick: () => {
          this.horizontal = !this.horizontal;
          this.sfx.tap();
          haptic(6);
        },
      });
      this.ui.random = makeButton(this, {
        x: 260, y: 940, w: 200, h: 100, label: T.random, size: 30,
        onClick: () => {
          this.mine.ships = randomFleet();
          this.sfx.tap();
          this.afterPlaceChange();
        },
      });
      this.ui.clear = makeButton(this, {
        x: 480, y: 940, w: 200, h: 100, label: T.clear, size: 30, color: 0xf87171,
        onClick: () => {
          this.mine.ships = [];
          this.sfx.tap();
          this.afterPlaceChange();
        },
      });
      this.ui.ready = makeButton(this, {
        x: 40, y: 1070, w: 640, h: 120, label: T.ready, size: 44, color: 0x4ade80,
        onClick: () => this.startBattle(),
      });
      this.placeUi = [this.placeText, lvl, this.ui.rotate, this.ui.random, this.ui.clear, this.ui.ready];
    }

    nextShip() {
      return FLEET.find((f) => !this.mine.ships.some((s) => s.id === f.id)) || null;
    }

    afterPlaceChange() {
      const next = this.nextShip();
      const done = this.mine.ships.length;
      this.placeText.setText(
        next
          ? fill(T.placeShip, { name: shipName(next.id), len: next.len, done, total: FLEET.length })
          : T.allPlaced
      );
      this.ui.ready.setEnabled(done === FLEET.length);
      this.refresh();
    }

    // ---------- input ----------
    setupInput() {
      this.input.on("pointerdown", (p, over) => {
        if (over && over.length) return; // a button took this touch
        if (this.phase === "place") this.placeDown(p);
        else if (this.phase === "battle" && this.turn === "me") this.aim(p);
      });
      this.input.on("pointermove", (p) => {
        if (this.phase === "place" && this.drag) this.placeMove(p);
      });
      this.input.on("pointerup", (p) => {
        if (this.phase === "place" && this.drag) this.placeUp(p);
      });
    }

    placeDown(p) {
      const c = this.views.place.cellAt(p.x, p.y);
      if (!c) return;
      const found = shipAt(this.mine.ships, c[0], c[1]);
      if (found) {
        this.mine.ships = this.mine.ships.filter((s) => s !== found);
        this.horizontal = found.h;
        this.drag = { ship: { id: found.id, len: found.len }, orig: found, start: c, moved: false };
      } else {
        const next = this.nextShip();
        if (!next) return;
        this.drag = { ship: { id: next.id, len: next.len }, orig: null, start: c, moved: false };
      }
      this.updateGhost(p);
    }

    placeMove(p) {
      const raw = this.views.place.rawCell(p.x, p.y);
      if (raw[0] !== this.drag.start[0] || raw[1] !== this.drag.start[1]) this.drag.moved = true;
      this.updateGhost(p);
    }

    updateGhost(p) {
      const d = this.drag;
      const raw = this.views.place.rawCell(p.x, p.y);
      const inside = raw[0] >= 0 && raw[0] < SIZE && raw[1] >= 0 && raw[1] < SIZE;
      const lift = p.wasTouch && d.moved ? 2 : 0; // while dragging, the ship rides above your finger
      const h = this.horizontal;
      let x = raw[0];
      let y = raw[1] - lift;
      if (inside) {
        x = Math.min(Math.max(x, 0), SIZE - (h ? d.ship.len : 1));
        y = Math.min(Math.max(y, 0), SIZE - (h ? 1 : d.ship.len));
      }
      const ship = { ...d.ship, h, x, y };
      this.ghost = { ship, ok: inside && canPlace(this.mine.ships, ship) };
      this.refresh();
    }

    placeUp() {
      const d = this.drag;
      const g = this.ghost;
      this.drag = null;
      this.ghost = null;
      if (d.orig && !d.moved) {
        // a tap on a placed ship rotates it in place
        const o = d.orig;
        const h = !o.h;
        const r = {
          ...o,
          h,
          x: Math.min(o.x, SIZE - (h ? o.len : 1)),
          y: Math.min(o.y, SIZE - (h ? 1 : o.len)),
        };
        const ok = canPlace(this.mine.ships, r);
        this.mine.ships.push(ok ? r : o);
        this.horizontal = ok ? h : o.h;
        this.sfx.tap();
        haptic(6);
      } else if (g && g.ok) {
        this.mine.ships.push({ ...g.ship });
        this.sfx.tap();
        haptic(8);
      }
      this.afterPlaceChange();
    }

    // ---------- battle screen ----------
    buildBattleUi() {
      const hdr = this.add.text(400, 872, T.enemyFleet, style(22, "#94a3b8", true)).setDepth(6);
      const mineLabel = this.add.text(MINI.x, 846, T.yourFleet, style(22, "#94a3b8", true)).setDepth(6);
      this.fleetRows = FLEET.map((f, i) => this.add.text(400, 910 + i * 38, "", style(26)).setDepth(6));
      this.statText = this.add.text(400, 1106, "", style(24, "#a5f3fc")).setDepth(6);
      this.ui.fire = makeButton(this, {
        x: 400, y: 1140, w: 280, h: 90, label: T.fire, size: 40, color: 0xf87171,
        onClick: () => this.fire(),
      });
      // radar band sweeping over the enemy board
      this.scan = this.add.rectangle(BIG.x + 320, BIG.y + 30, 640, 60, 0x22d3ee, 0.1).setDepth(3);
      this.tweens.add({ targets: this.scan, y: BIG.y + 610, duration: 2400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.battleUi = [hdr, mineLabel, ...this.fleetRows, this.statText, this.ui.fire, this.scan];
      this.battleUi.forEach((o) => o.setVisible(false));
    }

    startBattle() {
      if (this.mine.ships.length < FLEET.length) return;
      this.phase = "battle";
      this.turn = "me";
      this.placeUi.forEach((o) => o.setVisible(false));
      this.views.place.setVisible(false);
      this.battleUi.forEach((o) => o.setVisible(true));
      this.views.foe.setVisible(true);
      this.views.mini.setVisible(true);
      this.ui.fire.setEnabled(false);
      this.say(T.yourTurn, T.tapToAim, "#86efac");
      this.sfx.tap();
      haptic(15);
      this.refresh();
    }

    aim(p) {
      const c = this.views.foe.cellAt(p.x, p.y);
      if (!c) return;
      if (this.foe.shots[`${c[0]},${c[1]}`] !== undefined) return; // already shot there
      if (this.aimCell && this.aimCell[0] === c[0] && this.aimCell[1] === c[1]) {
        this.fire(); // tapping the aimed square again fires
        return;
      }
      this.aimCell = c;
      this.views.foe.setAim(c[0], c[1]);
      this.ui.fire.setEnabled(true);
      this.sfx.tap();
      haptic(6);
    }

    fire() {
      if (this.phase !== "battle" || this.turn !== "me" || !this.aimCell) return;
      const [x, y] = this.aimCell;
      const res = shoot(this.foe.ships, this.foe.shots, x, y);
      if (!res) return;
      this.aimCell = null;
      this.views.foe.setAim(null);
      this.ui.fire.setEnabled(false);
      this.stats.shots += 1;
      if (res.hit) this.stats.hits += 1;
      this.sfx.fire();
      this.impact(this.views.foe, x, y, res);
      this.refresh();

      const msg = res.sunk
        ? fill(T.youSunk, { ship: shipName(res.sunk.id) })
        : res.hit
        ? fill(T.youHit, { ship: shipName(res.ship.id) })
        : T.youMiss;

      if (res.allSunk) {
        this.turn = "none";
        this.say(T.victory, msg, "#fde047");
        this.time.delayedCall(1100, () => this.finish(true));
        return;
      }
      this.turn = "foe";
      this.say(T.enemyTurn, msg, "#fca5a5");
      this.time.delayedCall(1200, () => this.enemyTurn());
    }

    enemyTurn() {
      if (this.phase !== "battle") return;
      const p = aiPick(this.mine.ships, this.mine.shots, this.level);
      if (!p) return;
      this.views.mini.setAim(p[0], p[1]);
      this.sfx.tap();
      this.time.delayedCall(650, () => {
        this.views.mini.setAim(null);
        const res = shoot(this.mine.ships, this.mine.shots, p[0], p[1]);
        if (!res) return;
        this.impact(this.views.mini, p[0], p[1], res);
        this.refresh();
        const msg = res.sunk
          ? fill(T.foeSunk, { ship: shipName(res.sunk.id) })
          : res.hit
          ? fill(T.foeHit, { ship: shipName(res.ship.id) })
          : T.foeMiss;
        if (res.allSunk) {
          this.turn = "none";
          this.say(T.defeat, msg, "#f87171");
          this.time.delayedCall(1100, () => this.finish(false));
          return;
        }
        this.turn = "me";
        this.say(T.yourTurn, msg, "#86efac");
      });
    }

    // splash, explosion, shake, sound and vibration for one shot
    impact(view, x, y, res) {
      const [cx, cy] = view.center(x, y);
      const small = view.cell < 40;
      if (res.hit) {
        burst(this, cx, cy, 0xf97316, small ? 10 : 18);
        ring(this, cx, cy, 0xef4444, small ? 6 : 12, small ? 50 : 120);
        this.sfx.hit();
        haptic(20);
        if (small) this.cameras.main.flash(140, 255, 70, 40);
        shake(this, res.sunk ? 320 : 160, res.sunk ? 0.016 : 0.007);
        if (res.sunk) {
          const [sx, sy] = view.shipCenter(res.sunk);
          burst(this, sx, sy, 0xfde047, 22);
          floatText(this, sx, sy - 10, T.sunkBang, "#fca5a5", small ? 34 : 56);
          this.sfx.sunk();
          haptic([40, 40, 90]);
        } else {
          floatText(this, cx, cy - 10, T.hitBang, "#fdba74", small ? 28 : 44);
        }
      } else {
        ring(this, cx, cy, 0x7dd3fc, 6, small ? 40 : 90);
        burst(this, cx, cy, 0x7dd3fc, 8);
        this.sfx.miss();
      }
    }

    // ---------- drawing and panels ----------
    refresh() {
      const v = this.views;
      if (this.phase === "place") {
        v.place.render({ ships: this.mine.ships, shots: this.mine.shots, showShips: true, ghost: this.ghost });
      } else {
        v.foe.render({ ships: this.foe.ships, shots: this.foe.shots, showShips: false });
        v.mini.render({ ships: this.mine.ships, shots: this.mine.shots, showShips: true });
        this.updatePanel();
      }
    }

    updatePanel() {
      FLEET.forEach((f, i) => {
        const ship = this.foe.ships.find((s) => s.id === f.id);
        const sunk = ship && isSunk(ship, this.foe.shots);
        this.fleetRows[i]
          .setText(`${sunk ? "✕" : "■"} ${shipName(f.id)} ${"▪".repeat(f.len)}`)
          .setColor(sunk ? "#f87171" : "#e0f2fe")
          .setAlpha(sunk ? 0.6 : 1);
      });
      this.statText.setText(`${T.shots} ${this.stats.shots} · ${T.hits} ${this.stats.hits}`);
    }

    // ---------- end screen ----------
    finish(won) {
      this.phase = "over";
      this.turn = "none";
      const { shots, hits } = this.stats;
      const acc = shots ? Math.round((hits / shots) * 100) : 0;
      const result = finishMatch(won, shots);
      const levelName = T.levels[(result.level || this.level) - 1];
      const D = 100;

      const dim = this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x000000, 0.75).setDepth(D).setInteractive();
      const title = this.add
        .text(this.W / 2, 330, won ? T.victory : T.defeat, style(92, won ? "#fde047" : "#f87171", true))
        .setOrigin(0.5)
        .setDepth(D + 1);
      this.add
        .text(this.W / 2, 450, fill(T.accuracy, { shots, acc }), style(34, "#e0f2fe"))
        .setOrigin(0.5)
        .setDepth(D + 1);
      this.add
        .text(
          this.W / 2,
          520,
          result.leveledUp ? fill(T.levelUp, { level: levelName }) : fill(T.enemyLevel, { level: levelName }),
          { ...style(28, result.leveledUp ? "#fde047" : "#94a3b8"), align: "center", wordWrap: { width: 620 } }
        )
        .setOrigin(0.5)
        .setDepth(D + 1);

      this.tweens.add({ targets: title, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

      const endButtons = [];
      endButtons.push(
        makeButton(this, { x: 100, y: 640, w: 520, h: 110, label: T.again, size: 38, color: 0x4ade80, depth: D + 2, onClick: () => this.scene.restart() })
      );
      if (won) {
        endButtons.push(
          makeButton(this, {
            x: 100, y: 780, w: 520, h: 100, label: T.share, size: 32, color: 0x22c55e, depth: D + 2,
            onClick: () => {
              const msg = `${fill(T.shareText, { shots, level: levelName })} ${opts.shareUrl}`;
              window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
            },
          })
        );
      }
      endButtons.push(
        makeButton(this, { x: 100, y: won ? 910 : 780, w: 520, h: 100, label: T.leave, size: 32, color: 0x94a3b8, depth: D + 2, onClick: () => goTo(this, "title") })
      );

      if (won) {
        this.sfx.win();
        haptic([30, 40, 30, 40, 90]);
        for (let i = 0; i < 7; i++) {
          this.time.delayedCall(i * 240, () =>
            burst(this, 100 + Math.random() * 520, 200 + Math.random() * 500, [0xfde047, 0x22d3ee, 0x4ade80, 0xf97316][i % 4], 16)
          );
        }
      } else {
        this.sfx.lose();
      }
    }
  }

  return BattleshipScene;
}
