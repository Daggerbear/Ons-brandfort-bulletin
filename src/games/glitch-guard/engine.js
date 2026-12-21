// src/games/glitch-guard/engine.js
// Pure rules of Glitch Guard. No Phaser in here, the state is plain JSON
// so a battle can be saved and loaded.
import { TILE, ROWS, TOWERS, ENEMIES, STAGES, BRANCHES, getWave, levelStat, posOf } from "./data";

const cache = {};

// Path in map pixels. The path is stretched one tile past the map edge at the
// start and the end so enemies walk in and out of view.
export function pathFor(si) {
  if (cache[si]) return cache[si];
  const raw = STAGES[si].path.map(([c, r]) => [c, r]);
  const a = raw[0], b = raw[1];
  if (a[0] === 0 && a[1] === b[1]) raw.unshift([-1, a[1]]);
  else if (a[1] === 0 && a[0] === b[0]) raw.unshift([a[0], -1]);
  const z = raw[raw.length - 1];
  if (z[1] === ROWS - 1) raw.push([z[0], ROWS]);
  const pts = raw.map(([c, r]) => ({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 }));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  cache[si] = { pts, cum, total: cum[cum.length - 1] };
  return cache[si];
}

export function posAt(p, d) {
  if (d <= 0) return p.pts[0];
  if (d >= p.total) return p.pts[p.pts.length - 1];
  let i = 1;
  while (i < p.cum.length - 1 && p.cum[i] < d) i++;
  const k = (d - p.cum[i - 1]) / (p.cum[i] - p.cum[i - 1]);
  const a = p.pts[i - 1], b = p.pts[i];
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

export function newRun(si, ws) {
  const st = STAGES[si];
  const lives = 20 + ws.lives;
  return {
    v: 1, si, t: 0, lives, maxLives: lives, coins: st.start + ws.coins,
    wave: -1, phase: "prep", prepT: 14, waveT: 0, queue: [], enemies: [], towers: [],
    nid: 1, kills: 0, over: null, ev: [], hpMul: 1, rewardMul: 1,
    mods: { dmg: ws.dmg, refund: ws.refund, coin: ws.coin, range: ws.range, haste: ws.haste, pierce: ws.pierce, slayer: ws.slayer, bounty: ws.bounty },
  };
}

export function towerStat(s, t) {
  const b = levelStat(t.type, t.lv, t.br);
  let boost = 0, rb = 0;
  if (t.type !== "amp") {
    // amplifier towers nearby make this tower hit harder (they stack, up to double damage)
    for (const a of s.towers) {
      if (a.type !== "amp") continue;
      const ab = levelStat("amp", a.lv, a.br);
      if (d2(a, t) <= (ab.range * TILE) ** 2) {
        boost += ab.boost;
        rb += ab.rateBoost || 0;
      }
    }
  }
  const m = s.mods;
  return {
    ...b,
    dmg: b.dmg * m.dmg * (1 + Math.min(boost, 1)),
    rate: b.rate * (m.haste ?? 1) * (1 + Math.min(rb, 0.6)),
    range: b.range * (m.range ?? 1),
  };
}

// next level's numbers (or null at max). For the branch choice pass the branch letter.
export function nextStat(s, t, br) {
  if (t.lv >= 4) return null;
  const nb = t.lv === 2 ? br || t.br : t.br;
  return towerStat(s, { ...t, lv: t.lv + 1, br: nb });
}

export function spotXY(s, i) {
  const [c, r] = STAGES[s.si].spots[i];
  return { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
}

export function towerAt(s, spot) {
  return s.towers.find((t) => t.spot === spot) || null;
}

export function build(s, spot, type) {
  if (s.over || towerAt(s, spot)) return null;
  const T = TOWERS[type];
  if (!T || s.coins < T.cost) return null;
  s.coins -= T.cost;
  const p = spotXY(s, spot);
  const t = { id: s.nid++, type, spot, lv: 1, cd: 0, x: p.x, y: p.y, inv: T.cost, kills: 0 };
  s.towers.push(t);
  return t;
}

export function upgradeCost(t) {
  return TOWERS[t.type].up[t.lv - 1] ?? null;
}

export function canBranch(t) {
  return t.lv === 2 && !!BRANCHES[t.type];
}

// at level 2 the player must pass br = "a" or "b"
export function upgrade(s, id, br) {
  const t = s.towers.find((x) => x.id === id);
  if (!t || s.over) return false;
  const c = upgradeCost(t);
  if (c == null || s.coins < c) return false;
  if (canBranch(t) && br !== "a" && br !== "b") return false;
  s.coins -= c;
  t.inv += c;
  t.lv += 1;
  if (t.lv === 3 && BRANCHES[t.type]) t.br = br;
  return true;
}

export function sellValue(s, t) {
  return Math.floor(t.inv * s.mods.refund);
}

export function sell(s, id) {
  const i = s.towers.findIndex((x) => x.id === id);
  if (i < 0 || s.over) return false;
  s.coins += sellValue(s, s.towers[i]);
  s.towers.splice(i, 1);
  return true;
}

function startWave(s) {
  s.wave += 1;
  const w = getWave(s.si, s.wave);
  s.hpMul = w.hpMul;
  s.rewardMul = w.rewardMul;
  s.queue = [];
  let cursor = 0;
  for (const g of w.groups) {
    for (let i = 0; i < g.count; i++) s.queue.push({ t: cursor + i * g.gap, type: g.type });
    cursor += (g.count - 1) * g.gap + 1.4;
  }
  s.phase = "wave";
  s.waveT = 0;
  s.ev.push({ k: "wave", n: s.wave });
}

// Send the next wave early. The faster, the bigger the coin bonus.
export function sendWave(s) {
  if (s.over || s.phase !== "prep") return 0;
  const bonus = Math.max(0, Math.floor(s.prepT));
  s.coins += bonus;
  startWave(s);
  return bonus;
}

export function previewNext(s) {
  const idx = s.wave + 1;
  if (idx >= STAGES[s.si].waves) return null;
  const sums = {};
  for (const g of getWave(s.si, idx).groups) sums[g.type] = (sums[g.type] || 0) + g.count;
  return { n: idx + 1, list: Object.entries(sums).map(([type, count]) => ({ type, count })) };
}

function spawn(s, type, dist = 0) {
  const E = ENEMIES[type];
  const p = pathFor(s.si);
  const hp = type === "boss" ? E.hp * (1 + posOf(s.si) * 0.25) : E.hp * s.hpMul;
  const pos = posAt(p, dist);
  const e = { id: s.nid++, type, hp, maxHp: hp, dist, speed: E.speed, slow: 0, slowT: 0, x: pos.x, y: pos.y, dead: false };
  s.enemies.push(e);
  return e;
}

function hit(s, e, dmg, t) {
  if (e.dead) return;
  const armor = Math.max(0, (ENEMIES[e.type].armor || 0) - (s.mods.pierce || 0));
  if (e.type === "boss" || e.type === "ironclad") dmg *= s.mods.slayer || 1;
  e.hp -= Math.max(dmg * 0.2, dmg - armor);
  if (e.hp <= 0) die(s, e, t);
}

function die(s, e, t) {
  if (e.dead) return;
  e.dead = true;
  const E = ENEMIES[e.type];
  const gain = Math.max(1, Math.round(E.reward * s.rewardMul * s.mods.coin));
  s.coins += gain;
  s.kills += 1;
  if (t) t.kills += 1;
  s.ev.push({ k: "kill", x: e.x, y: e.y, gain });
  if (e.pois && e.pois.t > 0 && e.pois.spread) {
    for (const o of s.enemies) {
      if (o.dead || o === e || d2(e, o) > (e.pois.spread * TILE) ** 2) continue;
      if (!o.pois || e.pois.dps > o.pois.dps) o.pois = { ...e.pois, t: Math.max(e.pois.t, 2.5) };
    }
  }
  if (E.split) {
    for (let i = 0; i < E.split; i++) {
      const c = spawn(s, "crawler", Math.max(0, e.dist - i * 18));
      c.hp = c.maxHp = ENEMIES.crawler.hp * s.hpMul * 0.75;
    }
  }
}

const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

function fire(s, t) {
  const L = towerStat(s, t);
  const R = L.range * TILE;
  const inr = s.enemies.filter((e) => !e.dead && d2(t, e) <= R * R);
  if (!inr.length) return;
  inr.sort((a, b) => b.dist - a.dist); // furthest along first
  t.cd = 1 / L.rate;
  const first = inr[0];
  if (t.type === "pulse") {
    for (const e of inr.slice(0, L.multi || 1)) {
      const ex = e.x, ey = e.y;
      hit(s, e, L.dmg, t);
      s.ev.push({ k: "shot", id: t.id, tp: t.type, x1: t.x, y1: t.y, x2: ex, y2: ey });
    }
  } else if (t.type === "sniper") {
    const big = inr.reduce((m, e) => (e.hp > m.hp ? e : m), first);
    const bx = big.x, by = big.y;
    hit(s, big, L.dmg, t);
    if (L.exec && !big.dead && big.type !== "boss" && big.hp <= big.maxHp * L.exec) die(s, big, t);
    s.ev.push({ k: "shot", id: t.id, tp: t.type, x1: t.x, y1: t.y, x2: bx, y2: by });
  } else if (t.type === "frost") {
    const targets = inr.slice(0, L.hits);
    const pts = targets.map((e) => ({ x: e.x, y: e.y }));
    for (const e of targets) {
      const sl = L.slow * (1 - (ENEMIES[e.type].slowResist || 0));
      if (sl >= e.slow) e.slow = sl;
      e.slowT = L.dur;
      hit(s, e, L.dmg, t);
    }
    s.ev.push({ k: "frost", id: t.id, x1: t.x, y1: t.y, pts });
  } else if (t.type === "mortar") {
    const cx = first.x, cy = first.y, rr = L.splash * TILE;
    for (const e of s.enemies) {
      if (!e.dead && d2({ x: cx, y: cy }, e) <= rr * rr) hit(s, e, L.dmg, t);
    }
    s.ev.push({ k: "boom", id: t.id, x1: t.x, y1: t.y, x2: cx, y2: cy, r: rr });
  } else if (t.type === "venom") {
    // poison ignores armor and keeps ticking after the shot
    const targets = inr.slice(0, L.hits);
    for (const e of targets) {
      if (!e.pois || L.dmg >= e.pois.dps) e.pois = { dps: L.dmg, t: L.dur, by: t.id, spread: L.spread || 0, slow: L.pslow || 0 };
      else e.pois.t = Math.max(e.pois.t, L.dur);
      s.ev.push({ k: "shot", id: t.id, tp: t.type, x1: t.x, y1: t.y, x2: e.x, y2: e.y });
    }
  } else if (t.type === "arc") {
    const pts = [{ x: t.x, y: t.y }];
    const used = new Set();
    let cur = first, dmg = L.dmg;
    for (let i = 0; i < L.chain && cur; i++) {
      used.add(cur.id);
      pts.push({ x: cur.x, y: cur.y });
      const from = { x: cur.x, y: cur.y };
      hit(s, cur, dmg, t);
      dmg *= L.falloff ?? 0.85;
      let best = null, bd = (TILE * 1.7) ** 2;
      for (const e of s.enemies) {
        if (e.dead || used.has(e.id)) continue;
        const dd = d2(from, e);
        if (dd < bd) { bd = dd; best = e; }
      }
      cur = best;
    }
    s.ev.push({ k: "arc", id: t.id, pts });
  }
}

export function step(s, dt) {
  if (s.over) return;
  s.t += dt;
  const P = pathFor(s.si);

  if (s.phase === "prep") {
    s.prepT -= dt;
    if (s.prepT <= 0) startWave(s);
  }
  if (s.phase === "wave") {
    s.waveT += dt;
    while (s.queue.length && s.queue[0].t <= s.waveT) spawn(s, s.queue.shift().type);
  }

  for (const e of s.enemies) {
    if (e.dead) continue;
    if (e.slowT > 0) {
      e.slowT -= dt;
      if (e.slowT <= 0) e.slow = 0;
    }
    if (e.pois && e.pois.t > 0) {
      e.pois.t -= dt;
      e.hp -= e.pois.dps * dt;
      if (e.hp <= 0) {
        die(s, e, s.towers.find((x) => x.id === e.pois.by) || null);
        continue;
      }
    }
    const rg = ENEMIES[e.type].regen;
    if (rg && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * rg * dt);
    const ps = e.pois && e.pois.t > 0 && e.pois.slow ? e.pois.slow * (1 - (ENEMIES[e.type].slowResist || 0)) : 0;
    e.dist += e.speed * (1 - Math.max(e.slow, ps)) * dt;
    if (e.dist >= P.total) {
      e.dead = true;
      s.lives -= ENEMIES[e.type].leak;
      s.ev.push({ k: "leak", type: e.type });
    } else {
      const p = posAt(P, e.dist);
      e.x = p.x;
      e.y = p.y;
    }
  }

  // healers patch up the enemies around them
  for (const h of s.enemies) {
    if (h.dead || !ENEMIES[h.type].heal) continue;
    for (const o of s.enemies) {
      if (o === h || o.dead || o.hp >= o.maxHp) continue;
      if (d2(h, o) <= (TILE * 1.6) ** 2) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * ENEMIES[h.type].heal * dt);
    }
  }

  for (const t of s.towers) {
    if (t.type === "amp") continue;
    t.cd -= dt;
    if (t.cd <= 0) fire(s, t);
  }

  s.enemies = s.enemies.filter((e) => !e.dead);

  if (s.lives <= 0) {
    s.lives = 0;
    s.over = "lose";
    return;
  }
  if (s.phase === "wave" && !s.queue.length && !s.enemies.length) {
    s.coins += 12 + s.wave * 2 + Math.round((s.mods.bounty || 0) * (1 + s.wave * 0.1));
    s.ev.push({ k: "clear", n: s.wave });
    if (s.wave + 1 >= STAGES[s.si].waves) s.over = "win";
    else {
      s.phase = "prep";
      s.prepT = 10;
    }
  }
}

export function drain(s) {
  const e = s.ev;
  s.ev = [];
  return e;
}

export function starsFor(s) {
  const lost = s.maxLives - s.lives;
  return lost <= 1 ? 3 : lost <= 6 ? 2 : 1;
}

export function snapshot(s) {
  return JSON.parse(JSON.stringify({ ...s, ev: [] }));
}
