// src/games/grid/seasons.js
// Four seasons (one real week each), their weather, and things growing back.
import { nowOf } from "./engine";
import { OBJECTS, addClearing } from "./clearing";

const WEEK = 7 * 86400000;
const HOUR = 3600000;
const REGROW = { weed: 3 * HOUR, rock: 10 * HOUR, stump: 16 * HOUR, tree: 30 * HOUR };

// id, icon, English, Afrikaans, ground tint, strength, falling bits
export const SEASONS = [
  ["spring", "🌸", "Spring", "Lente", 0xf472b6, 0.07, 0xf9a8d4],
  ["summer", "☀️", "Summer", "Somer", 0xfbbf24, 0.08, 0xfde68a],
  ["autumn", "🍂", "Autumn", "Herfs", 0xea580c, 0.13, 0xf59e0b],
  ["winter", "❄️", "Winter", "Winter", 0xbae6fd, 0.2, 0xffffff],
];
export const weekOf = (s) => Math.floor(nowOf(s) / WEEK);
export const seasonOf = (s) => weekOf(s) % 4;
export const daysLeft = (s) => Math.max(1, Math.ceil(((weekOf(s) + 1) * WEEK - nowOf(s)) / 86400000));
export const seasonWork = (s) => (s.season?.week === weekOf(s) ? s.season.n : 0);

// count new clearing, then bring back what has had time to regrow
function regrow(scene, store) {
  const s = store.s;
  const now = nowOf(s);
  let back = false;
  const first = !s.total; // things cleared before seasons existed do not count for this one
  s.total = s.total || {};
  OBJECTS.forEach((o) => {
    const when = s.cleared[o.key];
    if (!when) return;
    if (when === 1) {
      // just cleared: remember when, and add it to your lifetime and season totals
      s.cleared[o.key] = now;
      s.total[o.type] = (s.total[o.type] || 0) + 1;
      if (!first) s.season = { week: weekOf(s), n: seasonWork(s) + 1 };
      return;
    }
    const built = (s.layout || []).some(([, c, r]) => Math.abs(c * 64 + 32 - o.cx) < 52 && Math.abs(r * 64 + 32 - o.cy) < 46);
    const farmed = Object.keys(s.fields || {}).some((k) => {
      const [c, r] = k.split(",").map(Number);
      return Math.abs(c * 64 + 32 - o.cx) < 52 && Math.abs(r * 64 + 32 - o.cy) < 46;
    });
    if (now - when > REGROW[o.type] && !built && !farmed && Math.hypot(s.x - o.cx, s.y - o.cy) > 120) {
      delete s.cleared[o.key];
      back = true;
    }
  });
  if (!back) return;
  scene.objects.forEach((obj) => {
    obj.g.destroy();
    obj.zone.destroy();
    if (obj.rect) scene.solid.splice(scene.solid.indexOf(obj.rect), 1);
  });
  addClearing(scene, store);
}

export function updateSeason(scene, store, time) {
  const s = store.s;
  if (!scene.weather) {
    scene.weather = scene.add.graphics().setDepth(55);
    scene.tint = scene.add.rectangle(2000, -80, 2160, 2080, 0, 0).setOrigin(0, 0).setDepth(0.4);
    scene.regrowAt = 0;
  }
  if (time > scene.regrowAt && (!store.api || scene.home.loaded)) {
    scene.regrowAt = time + 1000;
    regrow(scene, store);
  }

  const [, , , , color, alpha, bits] = SEASONS[seasonOf(s)];
  scene.tint.setFillStyle(color, alpha);
  scene.weather.clear();
  if (scene.area.id !== "yard" && scene.area.id !== "town") return;
  const v = scene.cameras.main.worldView;
  scene.weather.fillStyle(bits, 0.8);
  for (let i = 0; i < 26; i++) {
    const y = v.y + ((i * 97 + time * (0.025 + (i % 4) * 0.008)) % v.height);
    const x = v.x + ((i * 173 + Math.sin(time / 900 + i) * 30 + v.width) % v.width);
    scene.weather.fillRect(x, y, 5, 5);
  }
}
