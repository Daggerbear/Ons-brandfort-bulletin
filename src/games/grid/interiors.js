// src/games/grid/interiors.js
// The café and Town Hall rooms, plus the notice board outside. Placeholder shapes until the sprite set.
import { GREENHOUSE } from "./data";
import { has, SPR } from "./sprites";

export function drawInteriors(scene) {
  // your greenhouse, seen from the yard
  const [x, y, w, h] = GREENHOUSE;
  if (has(scene, "g_greenhouse")) {
    scene.add.image(x, y, "g_greenhouse").setOrigin(0, 0).setScale(SPR).setDepth(10 + (y + h) / 100);
  } else {
    const house = scene.add.graphics().setDepth(10 + (y + h) / 100);
    house.fillStyle(0x0e7490, 0.85).fillRect(x, y + 90, w, h - 90);
    house.fillStyle(0x67e8f9, 0.55).fillTriangle(x - 16, y + 90, x + w + 16, y + 90, x + w / 2, y);
    house.fillStyle(0x1e293b, 1).fillRect(x + w / 2 - 34, y + h - 100, 68, 100);
  }
  const g = scene.add.graphics().setDepth(0.6);
  const box = (c, x, y, w, h, r = 4) => g.fillStyle(c, 1).fillRoundedRect(x, y, w, h, r);
  const picture = (key, x) => has(scene, key) && scene.add.image(x, 0, key).setOrigin(0, 0).setScale(SPR).setDepth(0.6);
  const room = (x, wall, floor) => {
    g.fillStyle(wall, 1).fillRect(x, 0, 480, 192);
    g.fillStyle(floor, 1).fillRect(x, 192, 480, 528);
    g.lineStyle(2, 0x000000, 0.25);
    for (let y = 232; y < 720; y += 40) g.lineBetween(x, y, x + 480, y);
    box(0x5c3446, x + 200, 682, 80, 26);
  };

  // café: counter, barista, shelves and two tables
  const cafeArt = picture("g_room_cafe", 6000);
  if (!cafeArt) {
  room(6000, 0x3b1f4a, 0x6b4050);
  [6040, 6150, 6330].forEach((x) => { box(0x8b5a2b, x, 70, 90, 10); [10, 36, 62].forEach((d) => box(0x22d3ee, x + d, 48, 14, 22)); });
  box(0xc68642, 6222, 172, 36, 36, 18);
  box(0xf472b6, 6214, 204, 52, 40, 10);
  box(0x8b5a2b, 6120, 240, 240, 64, 10);
  box(0xc08a52, 6120, 240, 240, 16);
  [6090, 6390].forEach((x) => { box(0x8b5a2b, x - 36, 440, 72, 48, 24); box(0xfde68a, x - 7, 452, 14, 16); });
  }

  // town hall: banner, mayor's desk and the missions board
  const hallArt = picture("g_room_hall", 7000);
  if (!hallArt) {
  room(7000, 0x1e2a5a, 0x4b4a63);
  box(0x6d28d9, 7200, 30, 80, 120);
  box(0xfbbf24, 7222, 60, 36, 36, 18);
  box(0x8b5a2b, 7150, 250, 180, 64, 10);
  box(0xf8fafc, 7180, 262, 44, 28);
  box(0x8b5a2b, 7044, 90, 112, 90);
  [[7054, 100], [7104, 108], [7064, 140], [7112, 146]].forEach(([x, y]) => box(0xfef3c7, x, y, 34, 28, 2));
  }

  // inside the greenhouse: glass back wall, stone floor, pot shelves
  const greenArt = picture("g_room_green", 8000);
  if (!greenArt) {
  room(8000, 0x155e75, 0x334155);
  for (let i = 8040; i < 8480; i += 64) g.lineStyle(3, 0xbae6fd, 0.7).lineBetween(i, 0, i, 192);
  g.lineBetween(8000, 96, 8480, 96);
  [8050, 8110, 8340, 8400].forEach((px) => { box(0x92400e, px, 160, 34, 30); box(0x22c55e, px + 3, 134, 28, 28, 12); });
  }

  // the mine entrance on your farm, and the cave floor
  if (has(scene, "g_mine_door")) {
    scene.add.image(3830, 180, "g_mine_door").setOrigin(0, 0).setScale(SPR).setDepth(3);
  } else {
    box(0x475569, 3830, 180, 160, 110, 50);
    box(0x0b0618, 3874, 220, 72, 70, 24);
    box(0x8b5a2b, 3866, 214, 88, 12);
  }
  if (!picture("g_room_cave", 9000)) {
    g.fillStyle(0x1c1626, 1).fillRect(9000, 192, 480, 528);
    g.fillStyle(0x0b0618, 1).fillRect(9000, 0, 480, 192);
  }

  // notice board outside the Town Hall
  if (has(scene, "g_notice")) {
    scene.add.image(1050, 610, "g_notice").setOrigin(0.5, 1).setScale(SPR).setDepth(16.1);
    return;
  }
  const b = scene.add.graphics({ x: 1050, y: 610 }).setDepth(16.1);
  b.fillStyle(0x6b4423, 1).fillRect(-40, -30, 10, 30).fillRect(30, -30, 10, 30).fillRoundedRect(-50, -92, 100, 66, 6);
  [[-42, -84], [-8, -80], [22, -84], [-28, -54], [10, -52]].forEach(([x, y]) => b.fillStyle(0xfef3c7, 1).fillRect(x, y, 22, 22));
}
