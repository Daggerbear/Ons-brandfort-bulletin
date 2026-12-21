// src/games/core/uiSkin.js
// Pixel-art UI skin shared by every game: "UI Pack - Pixel Adventure" by Kenney (CC0).
// One tiny atlas is loaded once. makeButton and the panels use it when it is there and fall back
// to the old drawn look when it is not (404, old browser).
export const PA = "pa";
export const PX = 3; // the 32px tiles are drawn 3x bigger

export function preloadUi(scene) {
  scene.load.atlas(PA, "/games/ui/pa.png", "/games/ui/pa.json");
}

export function finishUi(scene) {
  if (scene.textures.exists(PA)) scene.textures.get(PA).setFilter(1); // NEAREST: sharp pixels
}

export function skinOn(scene) {
  return !!(scene.textures && scene.textures.exists(PA) && scene.add && typeof scene.add.nineslice === "function");
}

// frame + the ink colour that reads well on its face
export const BTN = {
  cream: { frame: "btn_cream", ink: "#4a2e12" },
  brown: { frame: "btn_brown", ink: "#fff3da" },
  steel: { frame: "btn_steel", ink: "#1b2a40" },
  red: { frame: "btn_red", ink: "#1b2a40" },
  green: { frame: "btn_green", ink: "#1b2a40" },
  blue: { frame: "btn_blue", ink: "#1b2a40" },
  dark: { frame: "btn_dark", ink: "#8fa0b8" },
};

// the old API passes a colour, so pick the nearest wooden/steel button from it
export function variantFor(color) {
  const r = (color >> 16) & 255, g = (color >> 8) & 255, b = color & 255;
  if (r > 200 && g > 170 && b < 130) return "cream"; // yellow, gold
  if (r > 230 && g > 100 && g < 170 && b < 110) return "cream"; // orange
  if (r > 200 && g < 150) return "red"; // red, pink
  if (g > 170 && r < 140 && b < 170) return "green";
  if (b > 190 && r < 150) return "blue"; // cyan, sky
  return "steel";
}

// x, y = CENTRE. w, h in game pixels. insets = left, right, top, bottom in sprite pixels.
export function skinBox(scene, { x, y, w, h, frame, depth = 5, insets = [8, 8, 8, 8] }) {
  const [l, r, t, b] = insets;
  const ns = scene.add.nineslice(x, y, PA, frame, w / PX, h / PX, l, r, t, b);
  ns.setScale(PX);
  ns.setDepth(depth);
  return ns;
}

// dark card: wooden frame normally, grey stone when locked (colour 0x475569), ornate stone for specials
export function skinPanel(scene, { x, y, w, h, color = 0x22d3ee, depth = 1, alpha = 1 }) {
  const frame = color === 0x475569 ? "panel_steel" : color === 0xf472b6 ? "panel_steel_orn" : "panel_wood";
  const ns = skinBox(scene, { x, y, w, h, frame, depth });
  ns.setAlpha(alpha);
  return ns;
}

// red ribbon for screen titles, w = width in game pixels
export function skinRibbon(scene, { x, y, w, depth = 1 }) {
  return skinBox(scene, { x, y, w, h: 96, frame: "ribbon_red", depth, insets: [32, 32, 0, 0] });
}
