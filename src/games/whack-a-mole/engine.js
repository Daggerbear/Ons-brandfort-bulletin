// src/games/whack-a-mole/engine.js
// Whack-a-Mole's rules, with no drawing in it: waves, mole types, bosses, power-ups, combos, hearts.
export const COLS = 3;
export const ROWS = 4;
export const HOLES = COLS * ROWS;
export const RISE_MS = 130; // time a mole takes to pop up
export const HIT_MS = 260; // how long a whacked mole stays stunned
export const SINK_MS = 170; // time a mole takes to go back down
export const INTRO_MS = 2000; // the wave banner
export const CLEAR_MS = 2200; // the wave-cleared banner
export const MAX_HEARTS = 5;
export const STAR_MS = 8000;
export const ITEM_UP_MS = 1500;
export const VALUE = { mole: 10, fast: 25, helmet: 30, golden: 100 };

// what is new on each wave, so the game can tell the player
export const NEW_KINDS = { 2: ["fast"], 3: ["bomb", "clock"], 4: ["helmet", "star"], 5: ["boss"], 6: ["golden", "mega"] };

const COUNTS = new Set(["mole", "fast", "helmet", "golden"]); // kinds that count towards the quota
const UP_SCALE = { mole: 1, fast: 0.62, helmet: 1.25, golden: 0.7, bomb: 1.1 };

export const isBossWave = (n) => n % 5 === 0;

export function waveConfig(n) {
  const boss = isBossWave(n);
  const w = {
    mole: 10,
    fast: n >= 2 ? 4 + n * 0.5 : 0,
    bomb: n >= 3 ? Math.min(4 + n * 0.4, 9) : 0,
    helmet: n >= 4 ? 3 + n * 0.3 : 0,
    golden: n >= 6 ? 1.2 : 0,
    clock: n >= 3 ? 0.7 : 0,
    star: n >= 4 ? 0.8 : 0,
    mega: n >= 6 ? 0.6 : 0,
  };
  if (boss) {
    // a boss wave only has a few small helpers
    Object.keys(w).forEach((k) => {
      if (!["mole", "fast", "bomb"].includes(k)) w[k] = 0;
    });
    w.bomb *= 0.7;
  }
  const bossHp = boss ? 6 + (n / 5 - 1) * 4 : 0;
  return {
    n, boss, bossHp,
    time: boss ? 35 : 20,
    quota: boss ? 0 : Math.min(28, 6 + 2 * n),
    gapMs: Math.max(320, 900 - 45 * n) * (boss ? 1.5 : 1),
    upMs: Math.max(620, 1400 - 55 * n),
    maxLive: boss ? 2 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4,
    weights: w,
  };
}

export function newRun() {
  const s = {
    wave: 1, phase: "intro", phaseT: 0, hearts: 3, score: 0, combo: 0, bestCombo: 0,
    timeLeft: 0, count: 0, cfg: null, holes: Array(HOLES).fill(null), spawnT: 0, star: 0, mega: 0,
    bossHopT: 0, lastClear: null,
    stats: { whacks: 0, misses: 0, golden: 0, bombs: 0, bosses: 0 },
  };
  startWave(s, 1);
  return s;
}

export function startWave(s, n) {
  s.wave = n;
  s.cfg = waveConfig(n);
  s.phase = "intro";
  s.phaseT = 0;
  s.timeLeft = s.cfg.time * 1000;
  s.count = 0;
  s.combo = 0;
  s.star = 0;
  s.mega = 0;
  s.holes = Array(HOLES).fill(null);
  s.spawnT = 500;
  s.bossHopT = 0;
}

export const mult = (s) => Math.min(5, 1 + Math.floor(s.combo / 5));

const live = (s) => s.holes.filter((h) => h && h.kind !== "boss" && (h.st === "rising" || h.st === "up")).length;
const emptyHoles = (s) => s.holes.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0);
const whackable = (h) => !!h && (h.st === "up" || (h.st === "rising" && h.t >= 50));
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

function pickKind(cfg, rng) {
  const entries = Object.entries(cfg.weights).filter(([, w]) => w > 0);
  let r = rng() * entries.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of entries) {
    r -= w;
    if (r <= 0) return k;
  }
  return "mole";
}

function place(s, idx, kind, extra = {}) {
  const cfg = s.cfg;
  const up = ["clock", "star", "mega"].includes(kind) ? ITEM_UP_MS : cfg.upMs * (UP_SCALE[kind] || 1);
  s.holes[idx] = { kind, st: "rising", t: 0, up, hp: kind === "helmet" ? 2 : 1, flash: 0, ...extra };
}

function spawnBoss(s, rng, keepHp) {
  const free = emptyHoles(s);
  if (!free.length) return;
  const idx = pick(free, rng);
  const hp = keepHp ?? s.cfg.bossHp;
  place(s, idx, "boss", { up: 99999, hp, max: s.cfg.bossHp });
  s.bossHopT = Math.max(800, 1700 - 70 * (s.cfg.bossHp - hp));
}

function sinkAll(s) {
  s.holes.forEach((h) => {
    if (h && h.st !== "hit") {
      h.st = "sinking";
      h.t = 0;
    }
  });
}

function clearWave(s, ev) {
  const timeBonus = Math.floor(s.timeLeft / 1000) * 10 * s.wave;
  const bossBonus = s.cfg.boss ? 300 * (s.wave / 5) : 0;
  const bonus = 50 * s.wave + timeBonus + bossBonus;
  s.score += bonus;
  const heartUp = s.cfg.boss && s.hearts < MAX_HEARTS;
  if (heartUp) s.hearts += 1;
  s.phase = "clear";
  s.phaseT = 0;
  s.lastClear = { bonus, timeBonus, bossBonus, heartUp };
  sinkAll(s);
  ev.push({ t: "waveClear", wave: s.wave, ...s.lastClear });
}

function failWave(s, ev) {
  s.hearts -= 1;
  s.combo = 0;
  sinkAll(s);
  if (s.hearts <= 0) {
    s.phase = "over";
    ev.push({ t: "waveFail", wave: s.wave, hearts: 0 });
    ev.push({ t: "over" });
  } else {
    s.phase = "fail";
    s.phaseT = 0;
    ev.push({ t: "waveFail", wave: s.wave, hearts: s.hearts });
  }
}

// time passes. Returns a list of events for the screen to show (sounds, popups, banners).
export function tick(s, dt, rng = Math.random) {
  const ev = [];
  // moles moving through their little life: rising -> up -> sinking -> gone
  s.holes.forEach((h, i) => {
    if (!h) return;
    h.t += dt;
    if (h.flash > 0) h.flash = Math.max(0, h.flash - dt);
    if (h.st === "rising" && h.t >= RISE_MS) {
      h.st = "up";
      h.t = 0;
    } else if (h.st === "up" && h.kind !== "boss" && h.t >= h.up) {
      h.st = "sinking";
      h.t = 0;
      ev.push({ t: "escape", hole: i, kind: h.kind });
    } else if (h.st === "hit" && h.t >= HIT_MS) {
      s.holes[i] = null;
    } else if (h.st === "sinking" && h.t >= SINK_MS) {
      s.holes[i] = null;
    }
  });

  s.phaseT += dt;
  if (s.phase === "intro" && s.phaseT >= INTRO_MS) {
    s.phase = "play";
    s.phaseT = 0;
    if (s.cfg.boss) spawnBoss(s, rng);
    ev.push({ t: "go" });
  } else if (s.phase === "clear" && s.phaseT >= CLEAR_MS) {
    startWave(s, s.wave + 1);
    ev.push({ t: "intro", wave: s.wave });
  } else if (s.phase === "fail" && s.phaseT >= CLEAR_MS) {
    startWave(s, s.wave);
    ev.push({ t: "intro", wave: s.wave });
  }
  if (s.phase !== "play") return ev;

  s.timeLeft -= dt;
  if (s.star > 0) {
    s.star -= dt;
    if (s.star <= 0) ev.push({ t: "starEnd" });
  }
  // the boss hops to a new hole every so often
  if (s.cfg.boss) {
    const bi = s.holes.findIndex((h) => h && h.kind === "boss" && h.st === "up");
    if (bi >= 0) {
      s.bossHopT -= dt;
      if (s.bossHopT <= 0 && emptyHoles(s).length) {
        const hp = s.holes[bi].hp;
        s.holes[bi].st = "sinking";
        s.holes[bi].t = 0;
        spawnBoss(s, rng, hp);
        ev.push({ t: "bossHop" });
      }
    }
  }
  s.spawnT -= dt;
  if (s.spawnT <= 0) {
    const free = emptyHoles(s);
    if (free.length && live(s) < s.cfg.maxLive) {
      const kind = pickKind(s.cfg, rng);
      const idx = pick(free, rng);
      place(s, idx, kind);
      ev.push({ t: "spawn", hole: idx, kind });
    }
    s.spawnT = s.cfg.gapMs * (0.7 + rng() * 0.6);
  }
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    if (!s.cfg.boss && s.count >= s.cfg.quota) clearWave(s, ev);
    else failWave(s, ev);
  }
  return ev;
}

function whack(s, i, ev) {
  const h = s.holes[i];
  const k = h.kind;
  if (k === "bomb") {
    s.hearts -= 1;
    s.combo = 0;
    s.stats.bombs += 1;
    h.st = "hit";
    h.t = 0;
    ev.push({ t: "bomb", hole: i, hearts: s.hearts });
    if (s.hearts <= 0) {
      sinkAll(s);
      s.phase = "over";
      ev.push({ t: "over" });
    }
    return true;
  }
  if (k === "clock" || k === "star" || k === "mega") {
    h.st = "hit";
    h.t = 0;
    if (k === "clock") s.timeLeft = Math.min(s.cfg.time * 1000, s.timeLeft + 5000);
    if (k === "star") s.star = STAR_MS;
    if (k === "mega") s.mega = 3;
    ev.push({ t: "item", hole: i, kind: k });
    return true;
  }
  // a mole of some kind. The hit that reaches 5 in a row already scores double.
  s.stats.whacks += 1;
  s.combo += 1;
  s.bestCombo = Math.max(s.bestCombo, s.combo);
  const m = mult(s) * (s.star > 0 ? 2 : 1);
  if (k === "boss") {
    h.hp -= 1;
    h.flash = 160;
    const gained = 20 * m;
    s.score += gained;
    if (h.hp > 0) {
      ev.push({ t: "hit", hole: i, kind: k, gained, hp: h.hp, combo: s.combo, mult: m });
    } else {
      h.st = "hit";
      h.t = 0;
      s.stats.bosses += 1;
      ev.push({ t: "whack", hole: i, kind: k, gained, combo: s.combo, mult: m, boss: true });
      clearWave(s, ev);
    }
    return true;
  }
  if (k === "helmet" && h.hp > 1) {
    h.hp -= 1;
    h.flash = 160;
    const gained = 5 * m;
    s.score += gained;
    ev.push({ t: "hit", hole: i, kind: k, gained, hp: h.hp, combo: s.combo, mult: m });
    return true;
  }
  const gained = VALUE[k] * m;
  s.score += gained;
  h.st = "hit";
  h.t = 0;
  if (COUNTS.has(k)) s.count += 1;
  if (k === "golden") {
    s.stats.golden += 1;
    s.timeLeft = Math.min(s.cfg.time * 1000, s.timeLeft + 3000);
  }
  ev.push({ t: "whack", hole: i, kind: k, gained, combo: s.combo, mult: m });
  return true;
}

// the player taps hole i (0..11). Returns events.
export function tap(s, i) {
  const ev = [];
  if (s.phase !== "play") return ev;
  const targets = [i];
  if (s.mega > 0) {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    targets.length = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) targets.push(rr * COLS + cc);
      }
    }
    s.mega -= 1;
    ev.push({ t: "mega", hole: i, left: s.mega });
  }
  let any = false;
  for (const idx of targets) {
    if (s.phase !== "play") break;
    if (whackable(s.holes[idx])) any = whack(s, idx, ev) || any;
  }
  if (!any) {
    s.combo = 0;
    s.stats.misses += 1;
    ev.push({ t: "miss", hole: i });
  }
  // the quota is met: the wave is won right away
  if (s.phase === "play" && !s.cfg.boss && s.count >= s.cfg.quota) clearWave(s, ev);
  return ev;
}
