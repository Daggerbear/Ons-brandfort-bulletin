// src/games/grid/farm.js
// Farming anywhere on your land: hoe, plant, water, harvest. The server keeps time and coins.
import { supabase } from "@/lib/supabase";
import { nowOf } from "./engine";
import { SPR } from "./sprites";

// [id, icon, English, Afrikaans, seed price, sell, minutes, season (-1 = all year), colour, parents]
export const CROPS2 = [
  ["carrot", "🥕", "Carrot", "Wortel", 4, 7, 20, -1, 0xf97316],
  ["spinach", "🥬", "Spinach", "Spinasie", 6, 11, 45, -1, 0x22c55e],
  ["strawberry", "🍓", "Strawberry", "Aarbei", 12, 24, 120, 0, 0xf43f5e],
  ["peas", "🫛", "Peas", "Ertjies", 8, 15, 60, 0, 0x84cc16],
  ["melon", "🍉", "Watermelon", "Waatlemoen", 20, 46, 360, 1, 0x16a34a],
  ["chili", "🌶️", "Chilli", "Brandrissie", 10, 20, 90, 1, 0xdc2626],
  ["maize", "🌽", "Maize", "Mielie", 14, 31, 240, 2, 0xfacc15],
  ["grape", "🍇", "Grapes", "Druiwe", 24, 58, 480, 2, 0x9333ea],
  ["cabbage", "🥗", "Cabbage", "Kool", 12, 27, 240, 3, 0xa7f3d0],
  ["beet", "🫜", "Beetroot", "Beet", 9, 18, 100, 3, 0x9f1239],
  ["rainbow", "🌈", "Rainbow carrot", "Reënboogwortel", 30, 90, 360, -1, 0xe879f9, ["carrot", "spinach"]],
  ["firemelon", "🔥", "Fire melon", "Vuurspanspek", 50, 160, 720, 1, 0xfb923c, ["melon", "chili"]],
  ["goldcorn", "✨", "Golden maize", "Goue mielie", 40, 130, 600, 2, 0xfde047, ["maize", "grape"]],
  ["snowberry", "❄️", "Snowberry", "Sneeubessie", 40, 125, 600, 3, 0xbae6fd, ["cabbage", "beet"]],
].map(([id, icon, en, af, price, sell, mins, season, color, parents]) => ({ id, icon, en, af, price, sell, mins, season, color, parents }));
const CROP = Object.fromEntries(CROPS2.map((c) => [c.id, c]));

export const fieldKey = (c, r) => `${c},${r}`;

// what the one farm button does on this tile
export function nextAction(s, key) {
  const f = s.fields?.[key];
  if (!f) return "hoe";
  if (!f.c) return "plant";
  if (nowOf(s) >= f.r) return "harvest";
  return f.w ? "wait" : "water";
}

export async function act(store, c, r, action, crop) {
  const before = store.s.fields?.[`${c},${r}`]?.c; // what was growing here
  const { data, error } = await supabase.rpc("grid_field", { p_col: c, p_row: r, p_action: action, p_crop: crop || null });
  if (error) return { error: error.message };
  const s = store.s;
  s.fields = data.fields;
  s.hybrids = data.hybrids;
  Object.assign(s, { coins: data.coins, harvested: data.harvested, earned: data.earned });
  if (action === "harvest" && before && CROP[before]) {
    // keep one to eat in the mine (the coins are already yours)
    s.food = s.food || {};
    s.food[before] = (s.food[before] || 0) + 1;
    store.toasts.push(`+1 ${CROP[before].en}`);
  }
  return { found: data.found };
}

export function updateFarm(scene, store) {
  const s = store.s;
  if (store.api && !scene.fieldsAsked) {
    scene.fieldsAsked = true;
    // try again shortly if the account was not ready yet
    act(store, 0, 0, "load").then((res) => res.error && setTimeout(() => (scene.fieldsAsked = false), 5000));
  }
  if (!scene.fieldArt) scene.fieldArt = new Map(); // one soil picture and three plants per field
  const art = scene.fieldArt;
  const inYard = scene.area.id === "yard";
  const nice = scene.textures.exists("g_field_dry") && scene.textures.exists("g_field_crops");
  const now = nowOf(s);
  const seen = new Set();
  if (inYard && nice)
    Object.entries(s.fields || {}).forEach(([key, f]) => {
      const [c, r] = key.split(",").map(Number);
      const x = c * 64, y = r * 64;
      seen.add(key);
      let a = art.get(key);
      if (!a) {
        const soil = scene.add.image(x, y, "g_field_dry").setOrigin(0, 0).setScale(1).setDepth(2);
        const plants = [[32, 62]].map(([dx, dy]) =>
          scene.add.image(x + dx, y + dy, "g_field_crops", 0).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + (y + dy) / 100)
        );
        a = { soil, plants };
        art.set(key, a);
      }
      a.soil.setTexture(f.w ? "g_field_wet" : "g_field_dry").setVisible(true);
      const idx = CROPS2.findIndex((cr) => cr.id === f.c);
      const grown = idx < 0 ? 0 : Math.min(1, (now - f.t) / (f.r - f.t));
      const frame = grown >= 1 ? 3 : grown > 0.5 ? 2 : grown > 0.15 ? 1 : 0;
      a.plants.forEach((p) => (idx < 0 ? p.setVisible(false) : p.setVisible(true).setFrame(idx * 4 + frame)));
    });
  art.forEach((a, key) => {
    if (seen.has(key)) return;
    a.soil.destroy();
    a.plants.forEach((p) => p.destroy());
    art.delete(key);
  });
  // fallback: the old drawn shapes when the pictures are missing
  if (!nice) {
    if (!scene.fieldG) scene.fieldG = scene.add.graphics().setDepth(2);
    const g = scene.fieldG.clear();
    if (!inYard) return;
    Object.entries(s.fields || {}).forEach(([key, f]) => {
      const [c, r] = key.split(",").map(Number);
      g.fillStyle(f.w ? 0x2b1a12 : 0x6b4423, 1).fillRoundedRect(c * 64 + 3, r * 64 + 3, 58, 58, 8);
    });
  }
}
