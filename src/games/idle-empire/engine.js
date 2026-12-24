// src/games/idle-empire/engine.js
// The rules of Idle Empire. No Phaser and no React in here, so it can be tested on its own.
import {
  RES, MILESTONES, BASE_OFFLINE_HOURS, CREW_BONUS, CREW_CAP, HQ_BONUS, RELIC_BASE, CHARGE_SECONDS, DAILY_GAP_HOURS,
  SECTORS, BUILDINGS, START_LV, CREW_BUILDINGS, TAP_COST, TECHS, AWARDS, PERKS, HEAD_START, rankOf,
} from "./data";

export const SAVE_KEY = "idle_empire_v2"; // a new world, so a new save. The old town save is read once for its Legacy Stars.
const OLD_KEY = "idle_empire_v1";
const SUFFIX = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc"];

export function fmt(n, dec = false) {
  if (!isFinite(n)) return "∞";
  if (n < 1000) return dec && n < 100 ? n.toFixed(1) : Math.floor(n).toString();
  const i = Math.min(Math.floor(Math.log10(n) / 3), SUFFIX.length - 1);
  return (n / Math.pow(10, i * 3)).toFixed(2) + SUFFIX[i];
}

export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// ---------- state ----------
const noFx = () => ({ storm: 0, boom: 0, frenzy: 0, tapfx: 0, charge: 0 });
const newSector = (k) => ({ lv: BUILDINGS.map((b) => (k === 0 ? START_LV[b.id] : 0)), crew: BUILDINGS.map(() => 0) });

export function freshState() {
  return {
    res: { food: 40, water: 30, wood: 60, power: 0, scrap: 0 },
    runEarned: 0, totalEarned: 0,
    sec: SECTORS.map((_, k) => newSector(k)),
    cur: 0, unlocked: 1,
    tapLvl: 0, stars: 0, points: 0, prestiges: 0,
    techs: {}, research: [], perks: {}, awards: {},
    taps: 0, drones: 0, raids: 0, charges: 0,
    fx: noFx(),
    nextEvent: 240, nextDrone: 75, nextRaid: 600, drone: null, raid: null,
    daily: { last: 0, streak: 0 },
    rankSeen: 0, lastSeen: Date.now(),
  };
}

export function loadState() {
  const s = freshState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      Object.assign(s, p);
      s.res = { ...freshState().res, ...(p.res || {}) };
      s.sec = SECTORS.map((_, k) => {
        const q = (p.sec && p.sec[k]) || {};
        const base = newSector(k);
        return { lv: base.lv.map((v, i) => (q.lv && q.lv[i]) || v), crew: base.crew.map((v, i) => (q.crew && q.crew[i]) || 0) };
      });
      s.fx = { ...noFx(), ...(p.fx || {}) };
      s.daily = { last: 0, streak: 0, ...(p.daily || {}) };
      ["techs", "perks", "awards"].forEach((k) => (s[k] = p[k] || {}));
      s.research = Array.isArray(p.research) ? p.research : [];
      s.cur = Math.min(s.cur || 0, s.unlocked - 1);
    } else {
      // first time in the new world: carry over the Legacy Stars from the old town game
      const old = localStorage.getItem(OLD_KEY);
      if (old) {
        const o = JSON.parse(old);
        s.stars = Math.min(o.stars || 0, 50);
        s.points = Math.min(o.points ?? o.stars ?? 0, 50);
        s.prestiges = o.prestiges || 0;
      }
    }
  } catch {}
  s.rankSeen = rankOf(s.totalEarned);
  return s;
}

export function saveState(s) {
  s.lastSeen = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {}
}

// ---------- numbers ----------
export const perk = (s, id) => s.perks[id] || 0;
export const awardCount = (s) => Object.keys(s.awards).length;
export const milestoneMult = (lv) => Math.pow(2, MILESTONES.filter((m) => lv >= m).length);
export const nextMilestone = (lv) => MILESTONES.find((m) => lv < m) || null;
export const sumLv = (s, i) => s.sec.reduce((a, x) => a + x.lv[i], 0);
export const labLevels = (s) => sumLv(s, 7);
export const labSlots = (s) => {
  const L = labLevels(s);
  return 1 + (L >= 8 ? 1 : 0) + (L >= 25 ? 1 : 0) + (L >= 60 ? 1 : 0);
};
export const crewTotal = (s) => sumLv(s, 6);
export const crewUsed = (s) => s.sec.reduce((a, x) => a + x.crew.reduce((p, q) => p + q, 0), 0);
export const crewFree = (s) => Math.max(0, crewTotal(s) - crewUsed(s));
export const isAvailable = (s, k, i) => k < s.unlocked && (i === 0 || s.sec[k].lv[0] >= BUILDINGS[i].hq);

function techFx(s) {
  const o = { all: 1, prod: { food: 1, water: 1, wood: 1, power: 1, scrap: 1 }, tap: 0, crew: 0, cost: 0, drone: 0, shelter: false, offline: 0 };
  TECHS.forEach((t) => {
    if (!s.techs[t.id]) return;
    const f = t.fx;
    if (f.all) o.all *= 1 + f.all;
    if (f.prod) Object.keys(f.prod).forEach((r) => (o.prod[r] *= f.prod[r]));
    if (f.tap) o.tap += f.tap;
    if (f.crew) o.crew += f.crew;
    if (f.cost) o.cost += f.cost;
    if (f.drone) o.drone += f.drone;
    if (f.shelter) o.shelter = true;
    if (f.offline) o.offline += f.offline;
  });
  return o;
}

// everything derived from the state, in one place
export function derive(s, ignoreFx = false) {
  const t = techFx(s);
  const fx = ignoreFx ? noFx() : s.fx;
  const gentle = perk(s, "gen") > 0 || t.shelter;
  const fxMult = (fx.boom > 0 ? 2 : 1) * (fx.storm > 0 ? (gentle ? 0.7 : 0.5) : 1) * (fx.frenzy > 0 ? 7 : 1) * (fx.charge > 0 ? 3 : 1);
  const relic = 1 + 0.1 * Math.pow(s.stars, 0.6); // each Relic adds a bit less than the one before
  const awardMult = 1 + 0.02 * awardCount(s);
  const global = relic * awardMult * t.all;
  const crewEach = CREW_BONUS + t.crew;
  const rates = { food: 0, water: 0, wood: 0, power: 0, scrap: 0 };
  const per = SECTORS.map((sec, k) =>
    BUILDINGS.map((b) => {
      if (!b.res) return 0;
      const lv = s.sec[k].lv[b.id];
      if (!lv) return 0;
      const v = b.rate * sec.rate * lv * milestoneMult(lv) * (1 + crewEach * s.sec[k].crew[b.id]) * (1 + HQ_BONUS * s.sec[k].lv[0]) * t.prod[b.res] * global;
      rates[b.res] += v;
      return v;
    })
  );
  const baseRates = { ...rates };
  RES.forEach((r) => (rates[r] = baseRates[r] * fxMult));
  const tapBase = (1 + 0.5 * s.tapLvl) * (1 + t.tap) * (1 + 0.25 * perk(s, "hands")) * (fx.tapfx > 0 ? 10 : 1) * global;
  return {
    relic, awardMult, global, per, baseRates, rates, fxMult, crewEach, tapBase, tech: t,
    costMult: Math.max(0.2, (1 - 0.03 * perk(s, "cheap")) * (1 - t.cost)),
    offlineCap: (BASE_OFFLINE_HOURS + t.offline + 2 * perk(s, "sleep")) * 3600,
    droneEvery: Math.pow(0.75, perk(s, "drone")) * (1 - t.drone),
  };
}

export const rateSum = (d) => RES.reduce((a, r) => a + d.rates[r], 0);

// ---------- buying ----------
export function canPay(s, c) {
  return RES.every((r) => !c[r] || s.res[r] >= c[r]);
}
function pay(s, c) {
  if (!canPay(s, c)) return false;
  RES.forEach((r) => {
    if (c[r]) s.res[r] -= c[r];
  });
  return true;
}
function earn(s, r, n) {
  s.res[r] += n;
  s.runEarned += n;
  s.totalEarned += n;
}

// the price of n more levels of building i in sector k
export function levelCost(s, k, i, n, d = derive(s)) {
  const b = BUILDINGS[i];
  const L = s.sec[k].lv[i];
  const f = ((Math.pow(b.g, n) - 1) / (b.g - 1)) * Math.pow(b.g, L) * SECTORS[k].cost * d.costMult;
  const out = {};
  Object.keys(b.cost).forEach((r) => (out[r] = Math.ceil(b.cost[r] * f)));
  return out;
}

export function maxLevels(s, k, i, d = derive(s)) {
  let lo = 0;
  let hi = 400;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (canPay(s, levelCost(s, k, i, mid, d))) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function buyLevels(s, k, i, mode) {
  if (!isAvailable(s, k, i)) return 0;
  const d = derive(s);
  const n = mode === "max" ? maxLevels(s, k, i, d) : mode;
  if (n < 1 || !pay(s, levelCost(s, k, i, n, d))) return 0;
  s.sec[k].lv[i] += n;
  return n;
}

export function setCrew(s, k, i, delta) {
  if (!CREW_BUILDINGS.includes(i)) return false;
  const now = s.sec[k].crew[i];
  const next = now + delta;
  if (next < 0 || next > CREW_CAP || (delta > 0 && crewFree(s) < delta)) return false;
  s.sec[k].crew[i] = next;
  return true;
}

export const tapGearCost = (s) => TAP_COST(s.tapLvl);
export function buyTapGear(s) {
  if (!pay(s, tapGearCost(s))) return false;
  s.tapLvl += 1;
  return true;
}

export function buyPerk(s, id) {
  const p = PERKS.find((x) => x.id === id);
  const lvl = perk(s, id);
  if (!p || lvl >= p.max || s.points < p.cost[lvl]) return false;
  s.points -= p.cost[lvl];
  s.perks[id] = lvl + 1;
  return true;
}

// ---------- research ----------
export const researchTime = (s, t) => t.time * (1 - Math.min(0.5, 0.01 * labLevels(s)));
export const researching = (s, id) => s.research.find((r) => r.id === id);

export function startResearch(s, id, now = Date.now()) {
  const t = TECHS.find((x) => x.id === id);
  if (!t || s.techs[id] || researching(s, id)) return false;
  if (labLevels(s) < t.lab || s.research.length >= labSlots(s) || !pay(s, t.cost)) return false;
  s.research.push({ id, end: now + researchTime(s, t) * 1000 });
  return true;
}

// ---------- sectors ----------
export function canUnlock(s, k) {
  const sec = SECTORS[k];
  return k === s.unlocked && k < SECTORS.length && s.sec[k - 1].lv[0] >= sec.needHq && canPay(s, sec.unlock);
}
export function unlockSector(s, k) {
  if (!canUnlock(s, k) || !pay(s, SECTORS[k].unlock)) return false;
  s.unlocked += 1;
  s.cur = k;
  return true;
}

// ---------- overcharge ----------
export const chargeCost = (s) => Math.max(25, derive(s, true).baseRates.power * 120);
export function startCharge(s) {
  const c = chargeCost(s);
  if (s.fx.charge > 0 || s.res.power < c) return false;
  s.res.power -= c;
  s.fx.charge = CHARGE_SECONDS;
  s.charges += 1;
  return true;
}

// ---------- daily supply drop ----------
const HOUR = 3600 * 1000;
export function dailyInfo(s, now = Date.now()) {
  const last = s.daily.last;
  const ready = !last || now - last >= DAILY_GAP_HOURS * HOUR;
  const broke = last && now - last > 48 * HOUR;
  const next = !last || broke ? 1 : (s.daily.streak % 7) + 1;
  return { ready, next, msLeft: ready ? 0 : DAILY_GAP_HOURS * HOUR - (now - last) };
}
export function claimDaily(s, now = Date.now()) {
  const info = dailyInfo(s, now);
  if (!info.ready) return null;
  const d = derive(s, true);
  const secs = 600 * info.next;
  const got = {};
  RES.forEach((r) => {
    const a = Math.max(d.baseRates[r] * secs, 60 * info.next);
    got[r] = a;
    earn(s, r, a);
  });
  s.daily = { last: now, streak: info.next };
  const bonus = info.next === 7 ? 1 : 0;
  s.points += bonus;
  return { got, day: info.next, bonus };
}

// ---------- relocating (prestige) ----------
export const relicsGain = (s) => Math.floor(Math.sqrt(s.runEarned / RELIC_BASE));

export function prestige(s) {
  const gain = relicsGain(s);
  if (gain < 1) return 0;
  s.stars += gain;
  s.points += gain;
  s.prestiges += 1;
  const head = HEAD_START[perk(s, "head") - 1] || 0;
  s.res = { food: 40 + head, water: 30 + head, wood: 60 + head, power: 0, scrap: 0 };
  s.runEarned = 0;
  s.sec = SECTORS.map((_, k) => newSector(k));
  s.cur = 0;
  s.unlocked = 1;
  s.tapLvl = 0;
  s.fx = noFx();
  s.drone = null;
  s.raid = null;
  return gain;
}

// ---------- time ----------
// resources earned while away. Events never carry over.
export function applyOffline(s, now = Date.now()) {
  const d = derive(s, true);
  const elapsed = Math.min(Math.max((now - (s.lastSeen || now)) / 1000, 0), d.offlineCap);
  s.fx = noFx();
  s.drone = null;
  s.raid = null;
  const gains = {};
  let any = 0;
  RES.forEach((r) => {
    gains[r] = d.baseRates[r] * elapsed;
    any += gains[r];
  });
  if (elapsed > 60 && any > 0) {
    RES.forEach((r) => earn(s, r, gains[r]));
    return { gains, elapsed };
  }
  return null;
}

export function checkAwards(s) {
  const out = [];
  AWARDS.forEach((a) => {
    if (!s.awards[a.id] && a.test(s)) {
      s.awards[a.id] = true;
      out.push(a.id);
    }
  });
  return out;
}

export const towerLevels = (s) => sumLv(s, 8);
const raiderCount = (s) => 3 + (s.unlocked >= 3 ? 1 : 0) + (s.unlocked >= 4 ? 1 : 0);
const raiderHp = (s) => Math.max(2, 5 - Math.floor(towerLevels(s) / 12));

// advance the game by dt seconds. Returns messages for the screen to show.
export function tick(s, dt, rng = Math.random, now = Date.now()) {
  const msgs = [];
  const d = derive(s);
  RES.forEach((r) => earn(s, r, d.rates[r] * dt));
  Object.keys(s.fx).forEach((k) => (s.fx[k] = Math.max(0, s.fx[k] - dt)));

  // research that finished (also while the game was closed)
  s.research = s.research.filter((r) => {
    if (now < r.end) return true;
    s.techs[r.id] = true;
    msgs.push({ type: "tech", id: r.id });
    return false;
  });

  // random events (not during the very first minutes)
  if (s.totalEarned > 1e3) {
    s.nextEvent -= dt;
    if (s.nextEvent <= 0) {
      if (rng() < 0.6) {
        s.fx.storm = perk(s, "gen") || d.tech.shelter ? 15 : 30;
        msgs.push({ type: "storm" });
      } else {
        s.fx.boom = 30;
        msgs.push({ type: "boom" });
      }
      s.nextEvent = 240 + rng() * 180;
    }
  }

  // raiders
  if (s.raid) {
    s.raid.life -= dt;
    if (s.raid.life <= 0) {
      const frac = 0.1 * (1 - Math.min(0.7, 0.02 * towerLevels(s)));
      ["food", "wood", "scrap"].forEach((r) => (s.res[r] -= s.res[r] * frac));
      s.raid = null;
      s.nextRaid = 480 + rng() * 300;
      msgs.push({ type: "raidLose", frac });
    }
  } else if (s.totalEarned > 3e3) {
    s.nextRaid -= dt;
    if (s.nextRaid <= 0) {
      const n = raiderCount(s);
      const hp = raiderHp(s);
      s.raid = { hp: Array.from({ length: n }, () => hp), max: hp, life: 14 };
      msgs.push({ type: "raid" });
    }
  }

  // supply drone
  if (s.drone) {
    s.drone.life -= dt;
    if (s.drone.life <= 0) s.drone = null;
  } else if (s.totalEarned > 100) {
    s.nextDrone -= dt;
    if (s.nextDrone <= 0) {
      s.drone = { x: 0.1 + rng() * 0.8, y: 0.12 + rng() * 0.3, life: 14 };
      s.nextDrone = (60 + rng() * 60) * d.droneEvery;
    }
  }

  checkAwards(s).forEach((id) => msgs.push({ type: "award", id }));
  const rk = rankOf(s.totalEarned);
  if (rk > s.rankSeen) {
    s.rankSeen = rk;
    msgs.push({ type: "rank", rank: rk });
  }
  return msgs;
}

// a tap. res = which resource (a producer was tapped) or null for the ground. combo is 0 to 60.
export function tapNow(s, res, combo, rng = Math.random) {
  const d = derive(s);
  let r = res;
  if (!r) {
    const open = RES.filter((x) => d.baseRates[x] > 0);
    if (!open.length) return null;
    r = open[Math.floor(rng() * open.length)];
  }
  const amount = d.tapBase * Math.max(2, d.rates[r] * 1.2) * (1 + Math.min(2, combo / 30));
  earn(s, r, amount);
  s.taps += 1;
  if (s.fx.storm > 0) s.fx.storm = Math.max(0, s.fx.storm - 1.2); // tapping clears the dust faster
  return { res: r, amount };
}

// one hit on raider i. Returns { hit, killed, won, loot }
export function hitRaider(s, i) {
  const r = s.raid;
  if (!r || !(r.hp[i] > 0)) return null;
  r.hp[i] -= 1;
  const killed = r.hp[i] <= 0;
  if (!r.hp.every((h) => h <= 0)) return { killed, won: false };
  const d = derive(s, true);
  const loot = {};
  RES.forEach((x) => {
    loot[x] = Math.max(d.baseRates[x] * (x === "scrap" ? 180 : 90), 20);
    earn(s, x, loot[x]);
  });
  s.raids += 1;
  s.raid = null;
  s.nextRaid = 480 + Math.random() * 300;
  return { killed, won: true, loot };
}

// the supply drone was tapped
export function clickDrone(s, rng = Math.random) {
  if (!s.drone) return null;
  s.drone = null;
  s.drones += 1;
  const d = derive(s, true);
  const bonus = 1 + 0.2 * perk(s, "drone");
  const r = rng();
  if (r < 0.55) {
    const got = {};
    RES.forEach((x) => {
      got[x] = Math.max(d.baseRates[x] * 600 * bonus, 50 * bonus);
      earn(s, x, got[x]);
    });
    return { kind: "lump", got };
  }
  if (r < 0.85) {
    s.fx.frenzy = 20 * bonus;
    return { kind: "frenzy" };
  }
  s.fx.tapfx = 15 * bonus;
  return { kind: "tapfx" };
}

// ---------- the store the screen talks to ----------
export class Store {
  constructor(state) {
    this.s = state;
    this.msgs = [];
    this.combo = 0;
    this.sel = { i: null, t: 0 }; // building picked in the scene, so the panel can show it
    this.flash = []; // little "+n" pops the scene should draw: { k, i, res, amount }
  }
  get d() {
    return derive(this.s);
  }
  tick(dt) {
    this.msgs.push(...tick(this.s, dt));
    this.combo = Math.max(0, this.combo - dt * 10);
  }
  tap(res) {
    const out = tapNow(this.s, res, this.combo);
    if (out) this.combo = Math.min(60, this.combo + 1);
    return out;
  }
  select(i) {
    this.sel = { i, t: Date.now() };
  }
  raidHit(i) {
    const out = hitRaider(this.s, i);
    if (out && out.won) this.msgs.push({ type: "raidWin", loot: out.loot });
    return out;
  }
  droneTap() {
    return clickDrone(this.s);
  }
  drainMsgs() {
    return this.msgs.splice(0);
  }
}
