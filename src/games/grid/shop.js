// src/games/grid/shop.js
// The workshop: things for your house and yard, paid for with materials.
import { SPR } from "./sprites";
import { supabase } from "@/lib/supabase";
import { GREENHOUSE } from "./data";
// draw: [colour, x, y, width, height] blocks, measured from the bottom centre of the item.
// These stand in fixed spots inside your house. Yard things are crafted below and placed with Build.
export const ITEMS = [
  { id: "shelf", en: "Bookshelf", af: "Boekrak", cost: { wood: 15 }, at: [5046, 480], solid: true,
    draw: [[0x6b4423, -26, -88, 52, 88], [0x22d3ee, -20, -80, 12, 20], [0xec4899, -4, -80, 10, 20], [0xfbbf24, -18, -50, 26, 20], [0x4ade80, -10, -22, 24, 18]] },
  { id: "sofa", en: "Couch", af: "Rusbank", cost: { wood: 12, fibre: 20 }, at: [5080, 600], solid: true,
    draw: [[0x6d28d9, -44, -52, 88, 30], [0x7c3aed, -48, -30, 96, 24], [0xf472b6, -36, -44, 22, 18], [0x1e1b4b, -42, -6, 8, 6], [0x1e1b4b, 34, -6, 8, 6]] },
  { id: "fire", en: "Fireplace", af: "Kaggel", cost: { stone: 25, wood: 6 }, at: [5420, 660], solid: true,
    draw: [[0x64748b, -36, -76, 72, 76], [0x0b1230, -22, -44, 44, 40], [0xf97316, -14, -30, 28, 26], [0xfbbf24, -7, -20, 14, 16], [0x94a3b8, -42, -86, 84, 12]] },
  { id: "art", en: "Painting", af: "Skildery", cost: { wood: 5, fibre: 6 }, at: [5130, 130], solid: false,
    draw: [[0xc08a52, -32, -46, 64, 46], [0x1e3a8a, -26, -40, 52, 34], [0xfbbf24, 6, -34, 12, 12], [0x166534, -26, -18, 52, 12]] },
];

// yard things: crafted from materials, then placed wherever you like
export const CRAFT = [
  ["fence", { wood: 2 }], ["path", { stone: 1 }], ["flowers", { fibre: 4 }], ["crate", { wood: 3 }],
  ["hedge", { fibre: 6 }], ["lantern", { stone: 4, wood: 2 }], ["sapling", { wood: 5, fibre: 5 }],
  ["bench", { wood: 10 }], ["scarecrow", { wood: 8, fibre: 10 }], ["well", { stone: 30, wood: 10 }], ["shed", { wood: 60, stone: 20 }],
].map(([id, cost]) => ({ id, cost }));

export const canBuy = (s, item) => !s.owned[item.id] && affords(s, item);
export const affords = (s, item) => Object.entries(item.cost).every(([k, n]) => (s.bag[k] || 0) >= n);
const pay = (s, item) => Object.entries(item.cost).forEach(([k, n]) => (s.bag[k] -= n));

// put a crafted item in your bag; false if the server said no
async function grant(store, id) {
  const s = store.s;
  if (!store.api) {
    s.inv = { ...s.inv, [id]: (s.inv?.[id] || 0) + 1 };
    return true;
  }
  const { data, error } = await supabase.rpc("grid_item_craft", { p_item: id });
  if (!error) s.inv = data;
  return !error;
}

export async function craft(store, item) {
  if (!affords(store.s, item)) return false;
  if (!(await grant(store, item.id))) return false;
  pay(store.s, item);
  return true;
}

// things bought for the yard at the old stall go into your bag, so nothing is lost
const OLD = { scarecrow: "scarecrow", lamp: "lantern", well: "well" };
async function moveOld(scene, store) {
  const s = store.s;
  for (const [was, now] of Object.entries(OLD)) {
    if (s.owned[was] && (await grant(store, now))) delete s.owned[was];
  }
  // anything built where the greenhouse now stands goes back into your bag
  const [x, y, w, h] = GREENHOUSE;
  s.layout = (s.layout || []).filter(([, c, r]) => !(c * 64 + 64 > x && c * 64 < x + w && r * 64 + 64 > y && r * 64 < y + h));
  scene.movedOld = true;
}

export function buy(s, item) {
  if (!canBuy(s, item)) return;
  pay(s, item);
  s.owned[item.id] = 1;
}

// the stall in town
export function addShop(scene) {
  if (scene.textures.exists("g_shop_stall")) {
    scene.add.image(640, 1200, "g_shop_stall").setOrigin(0.5, 1).setScale(SPR).setDepth(22);
    scene.shopShown = {};
    return;
  }
  const g = scene.add.graphics({ x: 640, y: 1200 }).setDepth(22);
  g.fillStyle(0x8b5a2b, 1).fillRect(-60, -40, 120, 40).fillRect(-58, -110, 8, 70).fillRect(50, -110, 8, 70);
  for (let i = 0; i < 7; i++) g.fillStyle(i % 2 ? 0xf8fafc : 0xf97316, 1).fillRect(-70 + i * 20, -128, 20, 26);
  scene.shopShown = {};
}

// put newly bought things in their places
export function updateShop(scene, store) {
  if (!scene.movedOld && !scene.moving && (!store.api || scene.home.loaded)) {
    scene.moving = true;
    moveOld(scene, store).finally(() => (scene.moving = false));
  }
  ITEMS.forEach((item) => {
    if (!store.s.owned[item.id] || scene.shopShown[item.id]) return;
    scene.shopShown[item.id] = true;
    const [x, y] = item.at;
    if (scene.textures.exists(`bi_${item.id}`)) {
      const im = scene.add.image(x, y, `bi_${item.id}`).setOrigin(0.5, 1).setScale(SPR).setDepth(item.solid ? 10 + y / 100 : 1);
      // block the whole picture so you can never end up hidden behind it
      if (item.solid) scene.solid.push([x - im.displayWidth / 2, y - im.displayHeight, im.displayWidth, im.displayHeight]);
      return;
    }
    const g = scene.add.graphics({ x, y }).setDepth(item.solid ? 10 + y / 100 : 1);
    item.draw.forEach(([c, dx, dy, w, h]) => g.fillStyle(c, 1).fillRect(dx, dy, w, h));
    if (item.solid) scene.solid.push([x - 30, y - 26, 60, 24]);
  });
}
