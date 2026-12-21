// src/games/grid/clearing.js
// Grass, rocks, stumps and trees on your farm. Placeholder shapes until the matching sprite set.
export const KINDS = {
  weed: { hits: 1, item: "fibre", n: 1, solid: false },
  rock: { hits: 3, item: "stone", n: 2, solid: true },
  stump: { hits: 4, item: "wood", n: 3, solid: true },
  tree: { hits: 6, item: "wood", n: 6, solid: true },
};

const rand = (n) => Math.abs(Math.sin(n * 91.7) * 43758.5453) % 1;

// the same layout every time, keeping the house, path, plots and gate open
export const OBJECTS = [];
for (let row = 0; row < 16; row++)
  for (let col = 0; col < 20; col++) {
    const n = row * 20 + col + 1;
    const x = Math.round(2090 + col * 102 + rand(n) * 40);
    const y = Math.round(200 + row * 102 + rand(n + 500) * 40);
    if (x > 2260 && x < 3000 && y < 920) continue;
    if (x > 2370 && x < 2600) continue;
    if (x > 3800 && y < 440) continue; // the mine entrance
    const r = rand(n + 900);
    if (r > 0.7) continue;
    const type = r < 0.32 ? "weed" : r < 0.48 ? "rock" : r < 0.6 ? "stump" : "tree";
    OBJECTS.push({ id: `o${n}`, key: n, type, name: type, kind: "clear", x, y: y + 36, cx: x, cy: y });
  }

function draw(g, type) {
  const c = (color, x, y, r) => g.fillStyle(color, 1).fillCircle(x, y, r);
  if (type === "weed") {
    g.lineStyle(4, 0x4ade80, 1);
    [-12, 0, 12].forEach((d) => g.lineBetween(d / 3, 12, d, -10));
  } else if (type === "rock") {
    c(0x475569, 0, 0, 22);
    c(0x64748b, -5, -6, 14);
  } else if (type === "stump") {
    g.fillStyle(0x6b4423, 1).fillRect(-20, -8, 40, 24);
    g.fillStyle(0xc08a52, 1).fillEllipse(0, -8, 40, 18);
  } else {
    g.fillStyle(0x6b4423, 1).fillRect(-9, -20, 18, 38);
    c(0x166534, 0, -52, 38);
    c(0x22c55e, -10, -62, 22);
  }
}

// draw each shape once, then reuse the picture (much lighter than redrawing every frame)
function makeTextures(scene) {
  Object.keys(KINDS).forEach((type) => {
    if (scene.textures.exists(`clear_${type}`)) return;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.translateCanvas(40, 100);
    draw(g, type);
    g.generateTexture(`clear_${type}`, 80, 128);
    g.destroy();
  });
}

export function addClearing(scene, store) {
  makeTextures(scene);
  scene.objects = [];
  OBJECTS.forEach((o) => {
    if (store.s.cleared[o.key]) return;
    const k = KINDS[o.type];
    const g = scene.add.image(o.cx, o.cy, `clear_${o.type}`).setOrigin(0.5, 100 / 128).setDepth(10 + o.cy / 100);
    const zone = scene.add.zone(o.cx, o.cy - 10, 80, 90).setInteractive({ useHandCursor: true }).setDepth(45);
    zone.on("pointerdown", () => scene.goTo(o));
    const rect = k.solid ? [o.cx - 20, o.cy - 14, 40, 28] : null;
    if (rect) scene.solid.push(rect);
    scene.objects.push({ spot: o, g, zone, rect, hits: store.s.hits[o.key] || 0 });
  });
}

// shake what was hit, remove what is gone
export function updateClearing(scene, store) {
  const inYard = scene.area.id === "yard";
  scene.objects = scene.objects.filter((obj) => {
    const key = obj.spot.key;
    if (store.s.cleared[key]) {
      obj.g.destroy();
      obj.zone.destroy();
      if (obj.rect) scene.solid.splice(scene.solid.indexOf(obj.rect), 1);
      return false;
    }
    obj.g.setVisible(inYard); // nothing to draw while you are elsewhere
    const hits = store.s.hits[key] || 0;
    if (hits !== obj.hits) {
      obj.hits = hits;
      scene.tweens.add({ targets: obj.g, x: obj.spot.cx + 7, duration: 50, yoyo: true, repeat: 2 });
    }
    return true;
  });
}
