import { skinOn, skinBox, BTN, variantFor } from "./uiSkin";
// src/games/core/ui.js
// Simple buttons for Phaser scenes. Every game uses these so they all look and feel the same.

import { saveSoundPref } from "./sfx";

const DEFAULT_FONT = "system-ui, Arial, sans-serif";
// live binding: a game can swap in its own (pixel) font with setFont, and putting it back is setFont()
export let FONT = DEFAULT_FONT;
export function setFont(f) {
  FONT = f || DEFAULT_FONT;
}

// o = { x, y, w, h, label, color, size, depth, onClick }  (x, y = top-left corner)
export function makeButton(scene, o) {
  const { x, y, w, h, label, color = 0x22d3ee, size = 34, depth = 5, onClick } = o;
  const state = { enabled: true, pressed: false };

  const g = scene.add.graphics().setDepth(depth);
  const text = scene.add
    .text(x + w / 2, y + h / 2, label, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color: "#ffffff", align: "center" })
    .setOrigin(0.5)
    .setDepth(depth + 1);
  const zone = scene.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true }).setDepth(depth + 2);

  const skinned = skinOn(scene);
  const cx = x + w / 2, cy = y + h / 2;
  let ns = null, VAR = BTN.steel;
  if (skinned) {
    VAR = BTN[o.variant || variantFor(color)] || BTN.steel;
    ns = skinBox(scene, { x: cx, y: cy, w, h, frame: VAR.frame, depth });
    text.setColor(VAR.ink);
  }

  const draw = () => {
    const a = state.enabled ? 1 : 0.35;
    if (skinned) {
      // wood / stone look: the face sinks a little when pressed, greyed out when disabled
      const on = state.enabled;
      ns.setFrame(on ? VAR.frame : BTN.dark.frame);
      ns.setTint(state.pressed ? 0xd0d0d0 : 0xffffff);
      ns.y = cy + (state.pressed ? 3 : 0);
      text.y = cy + (state.pressed ? 3 : 0);
      text.setColor(on ? VAR.ink : BTN.dark.ink);
      return;
    }
    g.clear();
    g.fillStyle(state.pressed ? 0x0b3350 : 0x061a2c, 0.92);
    g.fillRoundedRect(x, y, w, h, 18);
    g.lineStyle(3, color, a);
    g.strokeRoundedRect(x, y, w, h, 18);
    text.setAlpha(a);
  };
  draw();

  zone.on("pointerdown", () => {
    if (!state.enabled) return;
    state.pressed = true;
    draw();
  });
  zone.on("pointerout", () => {
    state.pressed = false;
    draw();
  });
  zone.on("pointerup", () => {
    const fire = state.pressed && state.enabled;
    state.pressed = false;
    draw();
    if (fire && onClick) onClick();
  });

  return {
    setEnabled(v) {
      state.enabled = !!v;
      draw();
    },
    setLabel(s) {
      text.setText(s);
    },
    setVisible(v) {
      g.setVisible(v);
      if (ns) ns.setVisible(v);
      text.setVisible(v);
      if (v) zone.setInteractive();
      else zone.disableInteractive();
    },
    destroy() {
      g.destroy();
      if (ns) ns.destroy();
      text.destroy();
      zone.destroy();
    },
  };
}

// the speaker icon every game shows in its top corner
export function addSoundToggle(scene, sfx, prefKey, x, y) {
  const icon = scene.add
    .text(x, y, sfx.isOn() ? "🔊" : "🔇", { fontFamily: FONT, fontSize: "40px" })
    .setOrigin(0.5)
    .setDepth(6);
  const zone = scene.add.zone(x, y, 76, 76).setInteractive({ useHandCursor: true }).setDepth(8);
  zone.on("pointerup", () => {
    const on = !sfx.isOn();
    sfx.setEnabled(on);
    icon.setText(on ? "🔊" : "🔇");
    saveSoundPref(prefKey, on);
    sfx.tap();
  });
  return icon;
}

// fade out, then start another scene
export function goTo(scene, key) {
  scene.cameras.main.fadeOut(220, 0, 0, 0);
  scene.time.delayedCall(240, () => scene.scene.start(key));
}
