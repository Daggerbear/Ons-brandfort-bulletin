// src/games/battleship/OnlineScene.js
// The online match. It reuses the whole offline scene (placing ships, aiming, drawing) and only
// swaps the brain: every move goes to the server, and the other player's moves come back from it.
// The other player's ships are never on this phone.
import { makeBattleshipScene } from "./BattleshipScene";
import { FLEET, key } from "./engine";
import { STR } from "./strings";
import { OSTR, errText } from "./onlineStrings";
import { net, loadGame, watchGame, errKey } from "./net";
import { makeButton, FONT } from "../core/ui";
import { burst, floatText, haptic } from "../core/juice";

// opts: { lang, code, seat (1 or 2), oppName, init: { game, shots, fleet }, onLeave }
export function makeOnlineScene(Phaser, opts) {
  const Base = makeBattleshipScene(Phaser, opts);
  const L = opts.lang === "af" ? "af" : "en";
  const T = STR[L];
  const O = OSTR[L];
  const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
  const style = (size, color = "#ffffff", bold = false) => ({
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    fontStyle: bold ? "bold" : "normal",
  });

  class OnlineScene extends Base {
    create() {
      super.create();
      this.seat = opts.seat;
      this.code = opts.code;
      this.g = opts.init.game;
      this.seen = new Set(); // numbers of the shots already on the boards
      this.busy = false;
      this.ending = false;
      this.alive = true;
      this.lastMsg = "";
      this.foe.ships = []; // only ships the server tells us are sunk
      this.placeUi[1].setVisible(false); // the "enemy level" line belongs to the AI game
      if (opts.init.fleet) this.mine.ships = opts.init.fleet;

      this.add
        .text(this.W / 2, 22, fill(O.vs, { name: opts.oppName }), style(24, "#94a3b8"))
        .setOrigin(0.5, 0)
        .setDepth(6);
      // shows up when the other player has gone quiet
      this.claimBtn = makeButton(this, {
        x: 400, y: 1140, w: 280, h: 90, label: O.claimWin, size: 30, color: 0xfde047,
        onClick: () => this.claim(),
      });
      this.claimBtn.setVisible(false);

      this.afterPlaceChange();
      this.applyServer({ game: opts.init.game, shots: opts.init.shots || [] }, true);
      this.stop = watchGame(opts.init.game.id, () => this.pull());
      const stopAll = () => {
        this.alive = false;
        if (this.stop) this.stop();
        this.stop = null;
      };
      this.events.once("shutdown", stopAll);
      this.events.once("destroy", stopAll);
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
    }

    // ---------- talking to the server ----------
    async pull() {
      if (!this.alive) return;
      if (this.pulling) {
        this.again = true;
        return;
      }
      this.pulling = true;
      try {
        const st = await loadGame(this.code);
        if (st && this.alive) this.applyServer(st, false);
      } catch {}
      this.pulling = false;
      if (this.again) {
        this.again = false;
        this.pull();
      }
    }

    applyServer(st, initial) {
      // an answer that is missing a shot we already know about is out of date: only take its new shots
      const behind = st.shots.length < this.seen.size;
      if (!behind) this.g = st.game;
      const g = this.g;
      const mineReady = this.seat === 1 ? g.p1_ready : g.p2_ready;
      if (!behind) {
        if (g.status === "playing" || (g.status === "finished" && st.shots.length)) this.enterBattle();
        else if (g.status === "placing" && mineReady && this.phase === "place") this.toWait();
      }
      [...st.shots].sort((a, b) => a.n - b.n).forEach((s) => this.applyShot(s, !initial));
      if (behind) return;
      this.turn = g.status === "playing" ? (g.turn === this.seat ? "me" : "foe") : "none";
      if (g.status === "playing" && this.phase === "battle") this.battleBanner();
      if (g.status === "finished") this.endSoon(initial);
    }

    applyShot(s, animate) {
      if (this.seen.has(s.n)) return;
      this.seen.add(s.n);
      const k = key(s.x, s.y);
      const res = { hit: s.hit, sunk: s.sunk || null };
      if (s.seat === this.seat) {
        this.foe.shots[k] = s.hit;
        this.stats.shots += 1;
        if (s.hit) this.stats.hits += 1;
        if (s.sunk && !this.foe.ships.some((f) => f.id === s.sunk.id)) this.foe.ships.push(s.sunk);
        if (animate) {
          this.aimCell = null;
          this.views.foe.setAim(null);
          this.sfx.fire();
          this.impact(this.views.foe, s.x, s.y, res);
          this.lastMsg = s.sunk ? fill(T.youSunk, { ship: T.ships[s.sunk.id] }) : s.hit ? O.hitDirect : T.youMiss;
        }
      } else {
        this.mine.shots[k] = s.hit;
        if (animate) {
          this.impact(this.views.mini, s.x, s.y, res);
          this.lastMsg = s.sunk ? fill(T.foeSunk, { ship: T.ships[s.sunk.id] }) : s.hit ? O.foeHitGeneric : T.foeMiss;
        }
      }
      this.refresh();
    }

    // ---------- screens ----------
    toWait() {
      this.phase = "wait";
      this.drag = null;
      this.ghost = null;
      this.placeUi.forEach((o) => o.setVisible(false));
      this.say(fill(O.waitOpp, { name: opts.oppName }), O.waitOppSub, "#67e8f9");
      this.refresh();
    }

    enterBattle() {
      if (this.phase === "battle" || this.phase === "over") return;
      this.phase = "battle";
      this.drag = null;
      this.ghost = null;
      this.placeUi.forEach((o) => o.setVisible(false));
      this.views.place.setVisible(false);
      this.battleUi.forEach((o) => o.setVisible(true));
      this.views.foe.setVisible(true);
      this.views.mini.setVisible(true);
      this.ui.fire.setEnabled(false);
      this.sfx.tap();
      haptic(15);
      this.refresh();
    }

    battleBanner() {
      if (this.turn === "me") this.say(T.yourTurn, this.lastMsg || T.tapToAim, "#86efac");
      else this.say(T.enemyTurn, this.lastMsg || O.waitShot, "#fca5a5");
    }

    refresh() {
      if (this.phase === "wait") {
        this.views.place.render({ ships: this.mine.ships, shots: this.mine.shots, showShips: true });
        return;
      }
      super.refresh();
    }

    toast(msg) {
      floatText(this, this.W / 2, 640, msg, "#fca5a5", 30);
    }

    // ---------- your moves ----------
    async startBattle() {
      if (this.busy || this.phase !== "place" || this.mine.ships.length < FLEET.length) return;
      this.busy = true;
      this.ui.ready.setEnabled(false);
      this.sfx.tap();
      haptic(8);
      try {
        const g = await net.place(this.code, this.mine.ships);
        this.applyServer({ game: g, shots: [] }, false);
      } catch (e) {
        const k = errKey(e);
        this.toast(errText(L, k));
        if (k === "already_placed" || k === "not_placing") this.pull();
        else this.afterPlaceChange();
      }
      this.busy = false;
    }

    async fire() {
      if (this.phase !== "battle" || this.turn !== "me" || !this.aimCell || this.busy) return;
      const [x, y] = this.aimCell;
      this.busy = true;
      this.ui.fire.setEnabled(false);
      try {
        const r = await net.fire(this.code, x, y);
        this.applyShot({ n: r.n, seat: this.seat, x, y, hit: r.hit, sunk: r.sunk }, true);
        if (r.win) {
          this.g = { ...this.g, status: "finished", winner: this.seat, end_reason: "sunk" };
          this.turn = "none";
          this.say(T.victory, this.lastMsg, "#fde047");
          this.endSoon(false);
        } else {
          this.turn = "foe";
          this.battleBanner();
        }
      } catch (e) {
        this.toast(errText(L, errKey(e)));
        this.pull();
      }
      this.busy = false;
    }

    async claim() {
      try {
        this.g = await net.claim(this.code);
        this.turn = "none";
        this.endSoon(false);
      } catch (e) {
        this.toast(errText(L, errKey(e)));
        this.pull();
      }
    }

    // the other player has gone quiet for too long: offer the win
    tick() {
      const g = this.g;
      if (!g || this.ending || this.phase === "over") return;
      const idle = Date.now() - Date.parse(g.last_move_at);
      const can = (g.status === "playing" && this.turn === "foe" && idle > 120000) || (this.phase === "wait" && idle > 180000);
      this.claimBtn.setVisible(can);
      if (this.phase === "battle") this.ui.fire.setVisible(!can);
    }

    // ---------- leaving and the end screen ----------
    confirmQuit() {
      if (this.quitUi) return;
      if (this.g.status === "finished") return opts.onLeave();
      const D = 120;
      const dim = this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x000000, 0.78).setDepth(D).setInteractive();
      const q = this.add
        .text(this.W / 2, 520, O.quitOnline, { ...style(40, "#ffffff", true), align: "center", wordWrap: { width: 600 } })
        .setOrigin(0.5)
        .setDepth(D + 1);
      const close = () => {
        this.quitUi.forEach((o) => o.destroy && o.destroy());
        this.quitUi = null;
      };
      const yes = makeButton(this, {
        x: 100, y: 640, w: 240, h: 100, label: T.yes, size: 38, color: 0xf87171, depth: D + 2,
        onClick: async () => {
          try {
            await net.forfeit(this.code);
          } catch {}
          opts.onLeave();
        },
      });
      const no = makeButton(this, { x: 380, y: 640, w: 240, h: 100, label: T.no, size: 38, color: 0x4ade80, depth: D + 2, onClick: close });
      this.quitUi = [dim, q, yes, no];
    }

    endSoon(initial) {
      if (this.ending) return;
      this.ending = true;
      this.claimBtn.setVisible(false);
      this.time.delayedCall(initial ? 0 : 1200, () => this.finishOnline());
    }

    finishOnline() {
      this.phase = "over";
      this.turn = "none";
      const g = this.g;
      const won = g.winner === this.seat;
      const { shots, hits } = this.stats;
      const acc = shots ? Math.round((hits / shots) * 100) : 0;
      const reason = g.end_reason;
      const line =
        reason === "left" ? (won ? O.wonLeft : O.lostLeft)
        : reason === "timeout" ? (won ? O.wonTimeout : O.lostTimeout)
        : fill(T.accuracy, { shots, acc });
      const D = 100;

      this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x000000, 0.75).setDepth(D).setInteractive();
      const title = this.add
        .text(this.W / 2, 400, won ? T.victory : T.defeat, style(92, won ? "#fde047" : "#f87171", true))
        .setOrigin(0.5)
        .setDepth(D + 1);
      this.add
        .text(this.W / 2, 520, line, { ...style(32, "#e0f2fe"), align: "center", wordWrap: { width: 600 } })
        .setOrigin(0.5)
        .setDepth(D + 1);
      this.add
        .text(this.W / 2, 600, fill(O.vs, { name: opts.oppName }), style(26, "#94a3b8"))
        .setOrigin(0.5)
        .setDepth(D + 1);
      this.tweens.add({ targets: title, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      makeButton(this, {
        x: 100, y: 700, w: 520, h: 110, label: O.lobby, size: 36, color: 0x4ade80, depth: D + 2,
        onClick: () => opts.onLeave(),
      });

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

  return OnlineScene;
}
