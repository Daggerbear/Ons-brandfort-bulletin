// src/games/grid/build.js
// Backyard building: the item list, placing on tiles, drawing and saving to your account.
import { supabase } from "@/lib/supabase";
import { COLLIDERS, PLOT_POS, GREENHOUSE, areaOf } from "./data";
import { OBJECTS } from "./clearing";
import { RARES } from "./rares";
import { discover } from "./discover";
import { updateSeason } from "./seasons";
import { updateFarm } from "./farm";
import { updateMine } from "./mine";
import { SPR } from "./sprites";

export const TILE = 64;
// [id, English, Afrikaans, price, solid, blocks: [colour, x, y, w, h] from the tile's bottom centre]
export const BUILD = [
  ["fence", "Fence", "Heining", 5, 1, [[0xc08a52, -32, -34, 64, 7], [0xc08a52, -32, -18, 64, 7], [0x8b5a2b, -5, -44, 10, 44]]],
  ["path", "Stone path", "Klippaadjie", 3, 0, [[0x64748b, -30, -62, 28, 28], [0x94a3b8, 2, -46, 28, 28], [0x64748b, -26, -28, 30, 24]]],
  ["flowers", "Flowers", "Blomme", 8, 0, [[0x166534, -26, -18, 52, 12], [0xec4899, -22, -32, 12, 12], [0xfbbf24, -4, -26, 12, 12], [0x22d3ee, 14, -34, 12, 12]]],
  ["crate", "Crate", "Krat", 6, 1, [[0xa16207, -24, -46, 48, 46], [0x713f12, -24, -27, 48, 7]]],
  ["hedge", "Hedge", "Laning", 10, 1, [[0x166534, -32, -44, 64, 44], [0x22c55e, -24, -40, 14, 10], [0x22c55e, 8, -28, 14, 10]]],
  ["lantern", "Lantern", "Lantern", 15, 1, [[0x475569, -4, -60, 8, 60], [0xfde68a, -12, -82, 24, 22]]],
  ["sapling", "Young tree", "Jong boom", 20, 1, [[0x6b4423, -5, -36, 10, 36], [0x22c55e, -24, -82, 48, 48]]],
  ["bench", "Bench", "Bankie", 25, 1, [[0x8b5a2b, -30, -42, 60, 10], [0xc08a52, -32, -24, 64, 10], [0x475569, -26, -14, 6, 14], [0x475569, 20, -14, 6, 14]]],
  ["scarecrow", "Scarecrow", "Voëlverskrikker", 30, 1, [[0x6b4423, -4, -66, 8, 66], [0xc08a52, -28, -52, 56, 8], [0xfde68a, -12, -78, 24, 24]]],
  ["well", "Well", "Put", 150, 1, [[0x64748b, -30, -32, 60, 32], [0x6b4423, -28, -74, 6, 42], [0x6b4423, 22, -74, 6, 42], [0xb91c1c, -36, -88, 72, 16]]],
  ["shed", "Shed", "Skuur", 200, 1, [[0x92400e, -32, -62, 64, 62], [0x7f1d1d, -36, -82, 72, 22], [0x1c1917, -12, -36, 24, 36]]],
  ["pond", "Pond", "Dam", 250, 1, [[0x64748b, -32, -54, 64, 54], [0x0ea5e9, -26, -48, 52, 42], [0x22c55e, 2, -36, 16, 10]]],
  ["fountain", "Fountain", "Fontein", 400, 1, [[0x94a3b8, -32, -26, 64, 26], [0x0ea5e9, -26, -22, 52, 8], [0x94a3b8, -6, -62, 12, 38], [0x67e8f9, -18, -76, 36, 14]]],
  ["cottage", "Cottage", "Huisie", 500, 1, [[0xfde68a, -30, -58, 60, 58], [0x6d28d9, -36, -90, 72, 34], [0x6b4423, -8, -32, 16, 32], [0x22d3ee, 12, -46, 12, 12]]],
  ["statue", "Statue", "Standbeeld", 600, 1, [[0x64748b, -26, -22, 52, 22], [0xfbbf24, -12, -68, 24, 46], [0xfbbf24, -9, -88, 18, 18]]],
].map(([id, en, af, price, solid, blocks]) => ({ id, en, af, price, solid, blocks })).concat(RARES);

const ITEM = Object.fromEntries(BUILD.map((i) => [i.id, i]));

export const spare = (s, id) => (s.inv?.[id] || 0) - (s.layout || []).filter((p) => p[0] === id).length;

// the tile just above the player, where the next item goes
export const aim = (s) => [Math.floor(s.x / TILE), Math.floor((s.y - 72) / TILE)];

export function placedAt(s) {
  const [c, r] = aim(s);
  return (s.layout || []).findIndex((p) => p[1] === c && p[2] === r);
}

export function canPlace(s) {
  const [c, r] = aim(s);
  const x = c * TILE, y = r * TILE;
  const hit = ([a, b, w, h]) => x < a + w && x + TILE > a && y < b + h && y + TILE > b;
  if (areaOf(x).id !== "yard" || placedAt(s) >= 0 || COLLIDERS.some(hit)) return false;
  if (hit(GREENHOUSE)) return false;
  if (PLOT_POS.some(([px, py]) => hit([px - 45, py - 45, 90, 90]))) return false;
  if (s.fields?.[`${c},${r}`]) return false;
  return !OBJECTS.some((o) => !s.cleared[o.key] && hit([o.cx - 20, o.cy - 14, 40, 28]));
}

export async function buyItem(store, id) {
  const s = store.s;
  if (store.api) {
    const { data, error } = await supabase.rpc("grid_item_buy", { p_item: id });
    if (error) return false;
    s.inv = data.inv;
    s.coins = data.coins;
  } else {
    if (s.coins < ITEM[id].price) return false;
    s.coins -= ITEM[id].price;
    s.inv = { ...s.inv, [id]: (s.inv?.[id] || 0) + 1 };
  }
  return true;
}

const progressOf = (s) => ({ bag: s.bag, cleared: s.cleared, hits: s.hits, friends: s.friends, owned: s.owned, total: s.total, season: s.season, deepest: s.deepest, pick: s.pick });

// load once when signed in, then save whenever something changed
async function sync(scene, store) {
  const h = scene.home;
  h.busy = true;
  const s = store.s;
  if (!h.loaded) {
    const { data, error } = await supabase.rpc("grid_home_get");
    if (!error) {
      h.loaded = true;
      if (Object.keys(data.progress).length) Object.assign(s, data.progress, { inv: data.inv, layout: data.layout });
      else {
        s.inv = data.inv;
        s.layout = data.layout;
      }
    }
  } else {
    const next = JSON.stringify([s.layout || [], progressOf(s)]);
    if (next !== h.saved) {
      const { error } = await supabase.rpc("grid_home_save", { p_layout: s.layout || [], p_progress: progressOf(s) });
      if (!error) h.saved = next;
    }
  }
  h.busy = false;
}

export function addBuild(scene) {
  scene.home = { loaded: false, busy: false, next: 0, drawn: "", parts: [], solid: [] };
  scene.ghost = scene.add.graphics().setDepth(60);
}

export function updateBuild(scene, store, time) {
  const h = scene.home, s = store.s;
  if (store.api && !h.busy && time > h.next) {
    h.next = time + 5000;
    sync(scene, store);
  }

  updateSeason(scene, store, time);
  updateFarm(scene, store);
  updateMine(scene, store, time);

  // anything new to discover? (when signed in, only after your account has loaded)
  if (!h.looking && time > (h.look || 0) && (!store.api || h.loaded)) {
    h.look = time + 2000;
    h.looking = true;
    discover(store).finally(() => (h.looking = false));
  }

  const key = JSON.stringify(s.layout || []);
  if (key !== h.drawn) {
    h.drawn = key;
    h.parts.forEach((g) => g.destroy());
    h.solid.forEach((r) => scene.solid.splice(scene.solid.indexOf(r), 1));
    h.solid = [];
    h.parts = (s.layout || []).filter(([id]) => ITEM[id]).map(([id, c, r]) => {
      const item = ITEM[id], x = c * TILE + TILE / 2, y = (r + 1) * TILE;
      const depth = item.solid ? 10 + y / 100 : 1;
      let g;
      if (scene.textures.exists(`bi_${id}`)) g = scene.add.image(x, y, `bi_${id}`).setOrigin(0.5, 1).setScale(SPR).setDepth(depth);
      else {
        g = scene.add.graphics({ x, y }).setDepth(depth);
        item.blocks.forEach(([color, dx, dy, w, hh]) => g.fillStyle(color, 1).fillRect(dx, dy, w, hh));
      }
      if (item.solid) {
        const rect = [x - 28, y - 30, 56, 28];
        scene.solid.push(rect);
        h.solid.push(rect);
      }
      return g;
    });
  }

  scene.ghost.clear();
  if ((store.building || store.farming) && scene.area.id === "yard") {
    const [c, r] = aim(s);
    scene.ghost.lineStyle(4, canPlace(s) || (store.farming && s.fields?.[`${c},${r}`]) ? 0x4ade80 : 0xef4444, 1).strokeRect(c * TILE, r * TILE, TILE, TILE);
  }
}
