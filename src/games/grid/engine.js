// src/games/grid/engine.js
// The rules of Brandfort Grid. No Phaser and no React in here, so it can be tested on its own.
import { CROPS, cropOf, DAY_SECONDS, START_COINS, START_POS, PLOT_POS } from "./data";

import { KINDS } from "./clearing";
import { mineHit } from "./mine";

export const SAVE_KEY = "brandfort_grid_v1";

export function fmt(n) {
  if (n < 1000) return String(Math.floor(n));
  if (n < 1e6) return (n / 1000).toFixed(1) + "K";
  return (n / 1e6).toFixed(2) + "M";
}
export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
}

export function freshState() {
  return {
    v: 2,
    bag: {}, // wood, stone and fibre from clearing
    hits: {},
    cleared: {},
    owned: {}, // things bought from the shop
    friends: {}, // hearts with the townsfolk
    coins: START_COINS,
    seeds: { tomato: 3 },
    crops: {},
    plots: PLOT_POS.map(() => null), // null or { crop, at }
    x: START_POS[0],
    y: START_POS[1],
    met: {}, // people you have spoken to
    planted: 0, harvested: 0, sold: 0, earned: 0,
    lastSeen: Date.now(),
  };
}

export function loadState() {
  const s = freshState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      Object.assign(s, p);
      if (!p.v && s.x >= 3100) [s.x, s.y] = [5240, 640]; // the house moved
      s.v = 2;
      if (s.x > 2630 && s.x < 2970 && s.y > 185 && s.y < 530) [s.x, s.y] = [2800, 560]; // the greenhouse was built here
      s.seeds = p.seeds || {};
      s.crops = p.crops || {};
      s.met = p.met || {};
      s.plots = PLOT_POS.map((_, i) => (p.plots && p.plots[i]) || null);
    }
    s.skew = 0;
  } catch {}
  return s;
}

export function saveState(s) {
  s.lastSeen = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {}
}

// ---------- time ----------
// 0 to 24. The world clock follows the real clock, so everyone sees the same time.
export function hourOf(now = Date.now()) {
  const frac = ((now / 1000 + DAY_SECONDS * 0.3) % DAY_SECONDS) / DAY_SECONDS;
  return frac * 24;
}
// how bright it is: 0 is the middle of the night, 1 is full daylight
export function sunlight(hour) {
  if (hour < 5 || hour >= 21) return 0;
  if (hour < 7) return (hour - 5) / 2;
  if (hour < 18) return 1;
  return 1 - (hour - 18) / 3;
}
export function clockText(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// ---------- farming ----------
// the farm clock follows the server's, so a wrong phone clock cannot speed up crops
export const nowOf = (s) => Date.now() + (s.skew || 0);

export function plotInfo(s, i, now = nowOf(s)) {
  const p = s.plots[i];
  if (!p) return { empty: true, stage: -1, left: 0, progress: 0 };
  const c = cropOf(p.crop);
  const total = c.grow * 1000;
  const progress = Math.min(1, (now - p.at) / total);
  const stage = progress >= 1 ? 3 : progress >= 0.6 ? 2 : progress >= 0.15 ? 1 : 0;
  return { empty: false, crop: p.crop, stage, ripe: progress >= 1, progress, left: Math.max(0, (total - (now - p.at)) / 1000) };
}

export function plant(s, i, cropId, now = nowOf(s)) {
  if (s.plots[i] || !(s.seeds[cropId] > 0)) return false;
  s.seeds[cropId] -= 1;
  s.plots[i] = { crop: cropId, at: now };
  s.planted += 1;
  return true;
}

export function harvest(s, i, now = nowOf(s)) {
  const info = plotInfo(s, i, now);
  if (info.empty || !info.ripe) return null;
  s.crops[info.crop] = (s.crops[info.crop] || 0) + 1;
  s.plots[i] = null;
  s.harvested += 1;
  return info.crop;
}

export function buySeed(s, cropId, n = 1) {
  const c = cropOf(cropId);
  const cost = c.seed * n;
  if (!c || s.coins < cost) return false;
  s.coins -= cost;
  s.seeds[cropId] = (s.seeds[cropId] || 0) + n;
  return true;
}

export function sellCrop(s, cropId, n = Infinity) {
  const have = s.crops[cropId] || 0;
  const qty = Math.min(have, n);
  if (qty < 1) return 0;
  const gain = qty * cropOf(cropId).sell;
  s.crops[cropId] -= qty;
  s.coins += gain;
  s.sold += qty;
  s.earned += gain;
  return gain;
}
export const sellAll = (s) => CROPS.reduce((sum, c) => sum + sellCrop(s, c.id), 0);
export const cropsHeld = (s) => CROPS.reduce((n, c) => n + (s.crops[c.id] || 0), 0);
export const readyPlots = (s, now = nowOf(s)) => s.plots.filter((_, i) => plotInfo(s, i, now).ripe).length;

// ---------- the store the screen talks to ----------
// When you are signed in, `api` is set and every farm action is also sent to the server,
// which checks it and answers with the true farm. Guests play the same game on this phone only.
export class Store {
  constructor(state) {
    this.s = state;
    this.near = null; // the place you are standing next to
    this.dialog = null; // what the screen is showing: { kind, ... }
    this.toasts = []; // short messages for the React side
    this.flash = []; // floating text for the world: { x, y, text, color }
    this.sfx = []; // sound names to play
    this.api = null;
    this.queue = Promise.resolve(); // server calls run one after another so answers never arrive out of order
    this.synced = false;
  }
  say(text) {
    this.toasts.push(text);
  }
  float(x, y, text, color = "#fde68a") {
    this.flash.push({ x, y, text, color });
  }

  // ----- server -----
  setApi(api) {
    this.api = api;
    this.synced = !!api;
  }
  // the server's farm is the truth: copy it over ours
  applyFarm(f) {
    if (!f) return;
    const s = this.s;
    s.coins = f.coins;
    s.seeds = f.seeds || {};
    s.crops = f.crops || {};
    s.plots = PLOT_POS.map((_, i) => (f.plots && f.plots[i] && typeof f.plots[i] === "object" ? f.plots[i] : null));
    s.planted = f.planted || 0;
    s.harvested = f.harvested || 0;
    s.sold = f.sold || 0;
    s.earned = f.earned || 0;
    if (f.now) s.skew = f.now - Date.now();
  }
  // run a server call after the ones before it; if anything goes wrong, ask the server what is true
  remote(fn) {
    if (!this.api) return;
    this.queue = this.queue
      .then(fn)
      .then((f) => {
        if (f && typeof f === "object") this.applyFarm(f);
        this.synced = true;
      })
      .catch(() => {
        this.synced = false;
        return this.api
          .get()
          .then((f) => {
            this.applyFarm(f);
            this.synced = true;
          })
          .catch(() => {});
      });
  }

  // ----- actions -----
  // called when you reach a place or press its button
  activate(spot, now = nowOf(this.s)) {
    if (!spot || this.dialog) return;
    if (spot.kind === "plot") {
      const info = plotInfo(this.s, spot.plot, now);
      if (info.empty) this.dialog = { kind: "seed", plot: spot.plot };
      else if (info.ripe) {
        const crop = harvest(this.s, spot.plot, now);
        const c = cropOf(crop);
        this.float(spot.cx, spot.cy - 40, `+1 ${c.icon}`);
        this.sfx.push("win");
        this.toasts.push({ harvest: crop });
        this.remote(() => this.api.harvest(spot.plot));
      } else this.toasts.push({ growing: info.left });
      return;
    }
    if (["ore", "bug", "ladder"].includes(spot.kind)) {
      mineHit(this, spot);
      this.near = null;
      return;
    }
    if (spot.kind === "clear") {
      const k = KINDS[spot.type];
      if (this.s.cleared[spot.key]) return;
      this.s.hits[spot.key] = (this.s.hits[spot.key] || 0) + 1;
      this.sfx.push("pop");
      if (this.s.hits[spot.key] >= k.hits) {
        this.s.cleared[spot.key] = 1;
        delete this.s.hits[spot.key];
        this.s.bag[k.item] = (this.s.bag[k.item] || 0) + k.n;
        this.float(spot.cx, spot.cy - 40, `+${k.n} ${{ wood: "🪵", stone: "🪨", fibre: "🌿" }[k.item]}`);
        this.near = null;
      }
      return;
    }
    if (spot.kind === "door") {
      [this.s.x, this.s.y] = spot.to;
      this.sfx.push("pop");
      if (spot.visit && this.api) this.remote(() => this.api.visit(spot.visit).then(() => null));
      return;
    }
    if (spot.kind === "npc") {
      this.s.met[spot.id] = (this.s.met[spot.id] || 0) + 1;
      this.dialog = { kind: "npc", id: spot.id, line: 0, first: this.s.met[spot.id] === 1 };
      return;
    }
    if (["townhall", "market", "arcade"].includes(spot.kind) && this.api) this.remote(() => this.api.visit(spot.kind).then(() => null));
    this.dialog = { kind: spot.kind, id: spot.id };
  }
  doPlant(plotIndex, cropId, now = nowOf(this.s)) {
    if (!plant(this.s, plotIndex, cropId, now)) return false;
    const [px, py] = PLOT_POS[plotIndex];
    this.float(px, py - 30, "🌱", "#bbf7d0");
    this.sfx.push("pop");
    this.dialog = null;
    this.remote(() => this.api.plant(plotIndex, cropId));
    return true;
  }
  buy(cropId) {
    if (!buySeed(this.s, cropId, 1)) return false;
    this.remote(() => this.api.buy(cropId, 1));
    return true;
  }
  sell(cropId) {
    const gain = sellCrop(this.s, cropId);
    if (gain) this.remote(() => this.api.sell(cropId));
    return gain;
  }
  sellEverything() {
    const owned = CROPS.filter((c) => (this.s.crops[c.id] || 0) > 0).map((c) => c.id);
    const gain = sellAll(this.s);
    owned.forEach((id) => this.remote(() => this.api.sell(id)));
    return gain;
  }
}
