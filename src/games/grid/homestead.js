// src/games/grid/homestead.js
// Draws your yard and the inside of your house. Positions and walls live in data.js.
import { drawHouse } from "./art";
import { has, SPR } from "./sprites";

export function drawHomestead(scene) {
  const g = scene.add.graphics().setDepth(0.6);
  // a custom sprite standing on (x, y); returns false when the file is missing
  const put = (key, x, y, depth = 10 + y / 100) => {
    if (!has(scene, key)) return false;
    scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(SPR).setDepth(depth);
    return true;
  };

  // yard ground, painted from the same tile sheet as the town
  if (has(scene, "g_terrain")) {
    if (scene.textures.exists("g_yard")) scene.textures.remove("g_yard");
    const tex = scene.textures.createCanvas("g_yard", 1080, 1040);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    const src = scene.textures.get("g_terrain").getSourceImage();
    const tile = (n, x, y, size = 16) => ctx.drawImage(src, (n % 16) * 16, Math.floor(n / 16) * 16, 16, 16, x, y, size, size);
    for (let y = 0; y < 65; y++)
      for (let x = 0; x < 68; x++) {
        const r = (x * 73 + y * 151 + x * y * 7) % 29;
        tile(r < 4 ? r : 0, x * 16, y * 16);
      }
    for (let y = 232; y < 1040; y += 16) {
      tile(4, 224, y);
      tile(4, 240, y);
    } // path from the door to the gate
    tex.refresh();
    tex.setFilter(1);
    scene.add.image(2000, -80, "g_yard").setOrigin(0, 0).setScale(SPR).setDepth(0);
  }

  // your house (the same sprite as in town)
  if (!put("g_house", 2480, 390)) {
    const house = scene.add.graphics({ x: 2480, y: 390 }).setDepth(13.9);
    drawHouse(house);
    house.setScale(1.6);
  }
  for (let x = 2046; x <= 4130; x += 32) {
    put("h_fence", x, 150);
    if (x < 2410 || x > 2550) put("h_fence", x, 1910); // leave the gate open
  }
  [["bush_1", 2120, 300], ["bush_2", 2830, 320], ["flower_patch_1", 2340, 420], ["flower_patch_2", 2620, 420], ["barrel", 2620, 370], ["rock_1", 2130, 960], ["grass_tuft_1", 2800, 900]].forEach(([name, x, y]) => put(`g_${name}`, x, y));

  // inside: wall and wooden floor
  const fill = (key, color, x, y, w, h) => {
    if (has(scene, key)) scene.add.tileSprite(x, y, w, h, key).setOrigin(0, 0).setTileScale(SPR).setDepth(0.5);
    else g.fillStyle(color, 1).fillRect(x, y, w, h);
  };
  fill("h_floor", 0x603844, 5000, 192, 480, 528);
  fill("h_wall", 0x312658, 5000, 0, 480, 192);
  g.fillStyle(0x0e0b22, 1).fillRect(5000, 192, 16, 528).fillRect(5464, 192, 16, 528).fillRect(5000, 708, 480, 12);
  g.fillStyle(0x5c3446, 1).fillRoundedRect(5200, 682, 80, 26, 6); // doormat

  // furniture (the walls you bump into are in data.js)
  put("h_window", 5240, 130, 1);
  put("h_rug", 5240, 590, 1);
  put("h_bed", 5072, 360);
  put("h_chest", 5170, 250);
  put("h_bench", 5340, 256);
  put("h_stove", 5432, 256);
  put("h_table", 5370, 446);
  put("h_chair", 5292, 446);
  put("h_plant", 5042, 690);
}
