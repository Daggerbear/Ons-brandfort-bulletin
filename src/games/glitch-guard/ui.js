// src/games/glitch-guard/ui.js
// Thin helpers on top of the shared ../core/ui so Glitch Guard looks and feels like every other game.
import { makeButton, addSoundToggle, goTo, FONT } from "../core/ui";
import { skinOn, skinPanel, skinRibbon } from "../core/uiSkin";

export { addSoundToggle, goTo, FONT };

export function label(scene, x, y, str, size = 28, color = "#ffffff", o = {}) {
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT,
    fontSize: size + "px",
    fontStyle: "bold",
    color,
    align: o.align || "center",
    wordWrap: o.wrap ? { width: o.wrap } : undefined,
  });
  t.setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
  t.setDepth(o.depth ?? 2); // above the cards (depth 1) by default
  return t;
}

// Same buttons as the other games. Takes the CENTRE of the button.
export function button(scene, cx, cy, w, h, text, cb, o = {}) {
  const b = makeButton(scene, {
    x: cx - w / 2, y: cy - h / 2, w, h,
    label: text, size: o.size ?? 30, color: o.color ?? 0x22d3ee, depth: o.depth ?? 5, onClick: cb, variant: o.variant,
  });
  return { setText: b.setLabel, setEnabled: b.setEnabled, setVisible: b.setVisible, destroy: b.destroy };
}

// dark rounded card with a coloured edge (same look as the how-to panel)
export function panel(scene, cx, cy, w, h, color = 0x22d3ee, o = {}) {
  if (skinOn(scene)) {
    const a = o.alpha != null && o.alpha < 0.8 ? o.alpha : 1;
    return skinPanel(scene, { x: cx, y: cy, w, h, color, depth: o.depth ?? 1, alpha: a });
  }
  const g = scene.add.graphics().setDepth(o.depth ?? 1);
  g.fillStyle(0x061a2c, 0.92);
  g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 18);
  g.lineStyle(3, color, o.alpha ?? 0.9);
  g.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 18);
  return g;
}

// screen title on a red ribbon (plain bold text if the art is missing)
export function title(scene, x, y, str, size = 46) {
  if (!skinOn(scene)) return label(scene, x, y, str, size, "#ffffff");
  skinRibbon(scene, { x, y, w: 440, depth: 1 });
  const t = label(scene, x, y - 2, str, size, "#ffffff", { depth: 3 });
  t.setStroke("#5b1c1c", 5);
  return t;
}

export function backdrop(scene) {
  const g = scene.add.graphics().setDepth(-9);
  g.lineStyle(1, 0x22d3ee, 0.06);
  for (let x = 0; x <= 720; x += 60) g.lineBetween(x, 0, x, 1280);
  for (let y = 0; y <= 1280; y += 60) g.lineBetween(0, y, 720, y);
  return g;
}

// every battle start goes through here (the shared goTo cannot carry data)
export function launch(scene, ctx, si, resume) {
  ctx.launch = { si, resume: !!resume };
  goTo(scene, "battle");
}

export function buzz(ms = 12) {
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(ms);
  } catch {}
}

export function stars(n) {
  return "★".repeat(n) + "☆".repeat(3 - n);
}
