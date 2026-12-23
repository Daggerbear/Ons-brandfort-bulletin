// src/games/block-rush/input.js
// How you play Block Rush: touch gestures (drag, tap, flick), on-screen buttons, and the keyboard.
// Everything calls scene.act("left" | "right" | "rotCW" | "rotCCW" | "hold" | "hard") or sets scene.soft.
import { FONT } from "../core/ui";

const STEP = 34; // drag this far sideways to move the piece one square
const KEYMAP = {
  ArrowLeft: "left", a: "left", A: "left",
  ArrowRight: "right", d: "right", D: "right",
  ArrowUp: "rotCW", w: "rotCW", W: "rotCW", x: "rotCW", X: "rotCW",
  z: "rotCCW", Z: "rotCCW",
  " ": "hard",
  c: "hold", C: "hold", Shift: "hold",
};

export function setupInput(scene) {
  let g = null;

  if (scene.control === "gesture") {
    scene.input.on("pointerdown", (p, over) => {
      if (over && over.length) return;
      g = { x0: p.x, y0: p.y, ax: p.x, t: Date.now(), moved: false };
    });
    // the piece follows your finger a square at a time, and holding your finger lower than
    // where you started drops it faster
    scene.input.on("pointermove", (p) => {
      if (!g) return;
      let dx = p.x - g.ax;
      while (Math.abs(dx) >= STEP) {
        scene.act(dx > 0 ? "right" : "left");
        g.ax += dx > 0 ? STEP : -STEP;
        g.moved = true;
        dx = p.x - g.ax;
      }
      scene.soft = p.y - g.y0 > 70;
    });
    scene.input.on("pointerup", (p) => {
      if (!g) return;
      const dt = Date.now() - g.t;
      const dx = p.x - g.x0;
      const dy = p.y - g.y0;
      scene.soft = false;
      if (dt < 260 && !g.moved) {
        if (Math.abs(dx) < 16 && Math.abs(dy) < 16) scene.act("rotCW");
        else if (dy > 110 && Math.abs(dx) < 80) scene.act("hard");
        else if (dy < -110 && Math.abs(dx) < 80) scene.act("hold");
      }
      g = null;
    });
  }

  const down = (e) => {
    const a = KEYMAP[e.key];
    if (a) {
      scene.act(a);
      e.preventDefault();
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      scene.soft = true;
      e.preventDefault();
    } else if (e.key === "p" || e.key === "P" || e.key === "Escape") scene.pause();
  };
  const up = (e) => {
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") scene.soft = false;
  };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  const off = () => {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
  };
  scene.events.once("shutdown", off);
  scene.events.once("destroy", off);
}

// six big buttons at the bottom of the screen. Left, right and down keep going while held.
export function buildPad(scene) {
  const mk = (x, y, w, h, label, size, opts) => {
    const gfx = scene.add.graphics().setDepth(5);
    const paint = (on) => {
      gfx.clear();
      gfx.fillStyle(on ? 0x4c1d95 : 0x120b24, 0.95);
      gfx.fillRoundedRect(x, y, w, h, 22);
      gfx.lineStyle(3, 0xa855f7, on ? 1 : 0.6);
      gfx.strokeRoundedRect(x, y, w, h, 22);
    };
    paint(false);
    scene.add
      .text(x + w / 2, y + h / 2, label, { fontFamily: FONT, fontSize: `${size}px`, color: "#e9d5ff", fontStyle: "bold" })
      .setOrigin(0.5)
      .setDepth(6);
    const z = scene.add.zone(x + w / 2, y + h / 2, w, h).setInteractive().setDepth(8);
    let rep = null;
    const stop = () => {
      paint(false);
      if (rep) {
        rep.remove();
        rep = null;
      }
      if (opts.holdSoft) scene.soft = false;
    };
    z.on("pointerdown", () => {
      paint(true);
      if (opts.holdSoft) scene.soft = true;
      if (opts.act) scene.act(opts.act);
      if (opts.repeat) {
        rep = scene.time.addEvent({
          delay: 170,
          callback: () => {
            if (rep) rep.remove();
            rep = scene.time.addEvent({ delay: 55, loop: true, callback: () => scene.act(opts.act) });
          },
        });
      }
    });
    z.on("pointerup", stop);
    z.on("pointerout", stop);
  };
  mk(10, 1050, 160, 100, "◀", 52, { act: "left", repeat: true });
  mk(190, 1050, 160, 100, "▶", 52, { act: "right", repeat: true });
  mk(370, 1050, 160, 100, "⟲", 56, { act: "rotCCW" });
  mk(550, 1050, 160, 100, "⟳", 56, { act: "rotCW" });
  mk(10, 1164, 220, 92, "↓", 52, { holdSoft: true });
  mk(250, 1164, 220, 92, "⇓", 52, { act: "hard" });
  mk(490, 1164, 220, 92, scene.T.btnHold, 32, { act: "hold" });
}
