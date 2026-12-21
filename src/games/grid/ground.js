// src/games/grid/ground.js
// The town floor: tiles, plaza, roads and the world edge.
import { WORLD_W, WORLD_H } from "./data";
import { has, SPR } from "./sprites";

export function drawGround(scene) {
  const tiled = drawTiles(scene);
  if (tiled) return; // the tile sheet paints everything: grass, roads and plaza
  // fallback: the old drawn shapes, used only when the tile sheet is missing
  const g = scene.add.graphics().setDepth(0);
  g.fillStyle(0x0b1230, 1);
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  g.fillStyle(0x141b48, 1);
  g.fillCircle(800, 800, 250);
  g.lineStyle(4, 0xa855f7, 0.7);
  g.strokeCircle(800, 800, 250);
  const road = (x, y, w, h) => {
    g.fillStyle(0x161a3d, 1);
    g.fillRect(x, y, w, h);
  };
  road(770, 580, 60, 560);
  road(300, 770, 1000, 60);
  road(770, 1140, 60, 380);
  g.lineStyle(4, 0xa855f7, 0.8);
  g.strokeRect(70, 70, WORLD_W - 140, WORLD_H - 140);
}

// floor, roads and plaza painted once from the tile sheet (16 columns of 16x16 tiles)
// tiles: 0-3 grass, 4 road down, 5 road across, 6 plaza cobbles, 10 crossing
function drawTiles(scene) {
  if (!has(scene, "g_terrain")) return false;
  if (scene.textures.exists("g_ground")) scene.textures.remove("g_ground");
  const tex = scene.textures.createCanvas("g_ground", WORLD_W / SPR, WORLD_H / SPR);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  const src = scene.textures.get("g_terrain").getSourceImage();
  const put = (n, x, y) => ctx.drawImage(src, (n % 16) * 16, Math.floor(n / 16) * 16, 16, 16, x, y, 16, 16);
  const cols = WORLD_W / SPR / 16;
  const rows = WORLD_H / SPR / 16;
  // grass with a little variety
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const r = (x * 73 + y * 151 + x * y * 7) % 29;
      put(r < 4 ? r : 0, x * 16, y * 16);
    }
  // plaza: cobbles inside a circle of 250 game pixels around (800, 800)
  const cx = 800 / SPR;
  const cy = 800 / SPR;
  const rad = 250 / SPR;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (Math.hypot(x * 16 + 8 - cx, y * 16 + 8 - cy) < rad) put(6, x * 16, y * 16);
    }
  // roads are two tiles thick: across (y 768-832) and down (x 768-832)
  const outside = (x, y) => Math.hypot(x + 8 - cx, y + 8 - cy) >= rad;
  for (let x = 150; x <= 650; x += 16)
    for (const y of [384, 400]) if (outside(x, y)) put(5, x, y);
  for (let y = 290; y <= 765; y += 16)
    for (const x of [384, 400]) if (outside(x, y)) put(4, x, y);
  tex.refresh();
  tex.setFilter(1);
  scene.add.image(0, 0, "g_ground").setOrigin(0, 0).setScale(SPR).setDepth(-1);
  return true;
}
