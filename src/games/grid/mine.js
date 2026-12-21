// src/games/grid/mine.js
// The Mine: floors of ore and glitch creatures. Leave by the ladder to keep your loot.
import { SPR } from "./sprites";
const X = 9000;
export const LOOT = { stone: "🪨", copper: "🟠", crystal: "💎" };
export const PICKS = [null, { stone: 30, copper: 15 }, { copper: 40, crystal: 15 }]; // cost of the next pickaxe

export function startRun(store, floor) {
  store.run = { floor, energy: 100, loot: {}, fresh: true };
  [store.s.x, store.s.y] = [X + 240, 640];
}

function leave(store, died) {
  const s = store.s;
  Object.entries(store.run.loot).forEach(([k, n]) => (s.bag[k] = (s.bag[k] || 0) + (died ? Math.floor(n / 2) : n)));
  if (died) store.dialog = { kind: "mineend" };
  store.run = null;
  [s.x, s.y] = [3910, 340];
}

function build(store) {
  const { floor } = store.run;
  const spots = [{ id: "up", kind: "ladder", label: "⬆", up: true, x: X + 240, y: 675, cx: X + 240, cy: 675 }];
  const cells = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) cells.push([X + 60 + c * 72, 250 + r * 66]);
  cells.sort(() => Math.random() - 0.5);
  cells.slice(0, 12).forEach(([x, y], i) => {
    const roll = Math.random();
    const ore = floor >= 5 && roll < 0.2 ? "crystal" : floor >= 2 && roll < 0.55 ? "copper" : "stone";
    spots.push({ id: `ore${i}`, kind: "ore", label: LOOT[ore], ore, hp: ore === "stone" ? 2 : ore === "copper" ? 3 : 5, ladder: i === 0, x, y: y + 34, cx: x, cy: y });
  });
  cells.slice(12, 12 + Math.min(1 + Math.floor(floor / 2), 7)).forEach(([x, y], i) => {
    spots.push({ id: `bug${i}`, kind: "bug", label: "👾", hp: 2 + Math.floor(floor / 4), x, y, cx: x, cy: y });
  });
  return spots;
}

export function mineHit(store, spot) {
  const run = store.run;
  if (!run) return;
  if (spot.kind === "ladder") {
    if (spot.up) return leave(store, false);
    run.floor += 1;
    run.fresh = true;
    store.s.deepest = Math.max(store.s.deepest || 0, run.floor);
    [store.s.x, store.s.y] = [X + 240, 640];
    return;
  }
  spot.hp -= store.s.pick || 1;
  spot.shake = true;
  if (spot.kind === "ore") run.energy -= 2;
  store.sfx.push("pop");
  if (spot.hp > 0) return;
  spot.dead = true;
  if (spot.kind === "ore") {
    const n = 1 + Math.floor(Math.random() * (1 + run.floor / 4));
    run.loot[spot.ore] = (run.loot[spot.ore] || 0) + n;
    store.float(spot.cx, spot.cy - 30, `+${n} ${LOOT[spot.ore]}`);
  }
}

function art(scene, spot) {
  const has = (k) => scene.textures.exists(k);
  if (spot.kind === "ore" && has(`g_ore_${spot.ore}`)) return scene.add.image(spot.cx, spot.cy, `g_ore_${spot.ore}`).setScale(SPR).setDepth(10 + spot.cy / 100);
  if (spot.kind === "bug" && has("g_mine_bug")) return scene.add.sprite(spot.cx, spot.cy, "g_mine_bug", 0).setScale(SPR).setDepth(10 + spot.cy / 100);
  if (spot.kind === "ladder" && has("g_ladder")) return scene.add.image(spot.cx, spot.cy, "g_ladder").setScale(SPR).setDepth(2);
  const g = scene.add.graphics({ x: spot.cx, y: spot.cy });
  if (spot.kind === "ore") {
    g.fillStyle(0x475569, 1).fillCircle(0, 0, 24).fillStyle(0x64748b, 1).fillCircle(-6, -7, 13);
    const vein = { copper: 0xfb923c, crystal: 0x67e8f9 }[spot.ore];
    if (vein) g.fillStyle(vein, 1).fillRect(-12, -2, 9, 9).fillRect(6, -10, 9, 9).fillRect(2, 8, 8, 8);
  } else if (spot.kind === "bug") {
    g.fillStyle(0xc026d3, 1).fillRect(-18, -18, 36, 32).fillStyle(0x22d3ee, 1).fillRect(-11, -10, 7, 7).fillRect(5, -10, 7, 7);
    g.fillStyle(0xc026d3, 1).fillRect(-18, 14, 8, 9).fillRect(10, 14, 8, 9);
  } else {
    g.fillStyle(0x0b0618, 1).fillRoundedRect(-30, -24, 60, 48, 8).lineStyle(4, 0xfbbf24, 1);
    [-12, 0, 12].forEach((d) => g.lineBetween(-18, d, 18, d));
  }
  return g.setDepth(spot.kind === "ladder" ? 2 : 10 + spot.cy / 100);
}

function clear(scene) {
  (scene.mine || []).forEach((m) => {
    m.g.destroy();
    if (m.rect) scene.solid.splice(scene.solid.indexOf(m.rect), 1);
  });
  scene.mine = [];
  scene.mineSpots = [];
}

function add(scene, spot) {
  const rect = spot.kind === "ore" ? [spot.cx - 22, spot.cy - 16, 44, 32] : null;
  if (rect) scene.solid.push(rect);
  scene.mine.push({ spot, g: art(scene, spot), rect });
}

export function updateMine(scene, store, time) {
  const s = store.s;
  const run = store.run;
  if (scene.area.id !== "mine" || !run) {
    if (s.x >= 8900 && !run) [s.x, s.y] = [3910, 340]; // reopened the game while down there
    if (scene.mine?.length) clear(scene);
    scene.hud?.setVisible(false);
    return;
  }
  if (!scene.hud) scene.hud = scene.add.text(X + 240, 100, "", { fontSize: "22px", color: "#ffffff", align: "center" }).setOrigin(0.5).setDepth(60);
  if (run.fresh) {
    run.fresh = false;
    clear(scene);
    build(store).forEach((spot) => add(scene, spot));
    scene.bitAt = time + 1500;
  }
  const dt = Math.min(scene.game.loop.delta, 50) / 1000;
  scene.mine = scene.mine.filter((m) => {
    const { spot, g } = m;
    if (spot.kind === "bug") {
      const d = Math.hypot(s.x - spot.cx, s.y - 20 - spot.cy);
      const step = (30 + run.floor * 3) * dt;
      if (d > 34) {
        spot.cx += ((s.x - spot.cx) / d) * step;
        spot.cy += ((s.y - 20 - spot.cy) / d) * step;
        Object.assign(spot, { x: spot.cx, y: spot.cy });
        g.setPosition(spot.cx, spot.cy);
        if (g.setFrame) g.setFrame(Math.floor(time / 180) % 4).setFlipX(s.x < spot.cx);
      }
      if (d < 48 && time > scene.bitAt) {
        scene.bitAt = time + 1000;
        run.energy -= 8;
        scene.cameras.main.shake(120, 0.008);
      }
    }
    if (spot.shake) {
      spot.shake = false;
      scene.tweens.add({ targets: g, alpha: 0.3, duration: 60, yoyo: true });
    }
    if (!spot.dead) return true;
    g.destroy();
    if (m.rect) scene.solid.splice(scene.solid.indexOf(m.rect), 1);
    if (spot.ladder) add.later = { id: "down", kind: "ladder", label: "⬇", x: spot.cx, y: spot.cy, cx: spot.cx, cy: spot.cy };
    return false;
  });
  if (add.later) {
    add(scene, add.later);
    add.later = null;
  }
  scene.mineSpots = scene.mine.map((m) => m.spot);
  const loot = Object.entries(run.loot).map(([k, n]) => `${LOOT[k]} ${n}`).join("  ");
  scene.hud.setVisible(false).setText(`⛏️ ${run.floor}   ⚡ ${Math.max(0, run.energy)}\n${loot}`);
  if (run.energy <= 0) leave(store, true);
}
