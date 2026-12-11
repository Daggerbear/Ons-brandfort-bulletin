// src/games/grid/GridGame.js
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PhaserGame from "../core/PhaserGame";
import { makeSfx, readSoundPref, saveSoundPref } from "../core/sfx";
import { useLang } from "@/components/LangProvider";
import { useAuth } from "@/components/AuthProvider";
import { useHunter } from "@/lib/useHunter";
import { HUNTERS_ENABLED } from "@/lib/features";
import { TownHallSheet } from "./TownSheets";
import { supabase } from "@/lib/supabase";
import { makeGridTitle } from "./title";
import { makeGridScene } from "./GridScene";
import { CROPS, cropOf, SPOTS } from "./data";
import { Store, loadState, saveState, fmt, fmtTime, hourOf, nowOf, sunlight, clockText, plotInfo, cropsHeld, readyPlots } from "./engine";
import { STR } from "./strings";

export default function GridGame() {
  const { lang } = useLang();
  const router = useRouter();
  const [playing, setPlaying] = useState(false);
  if (!playing) {
    return (
      <main className="fixed inset-0 z-[70] bg-black">
        <PhaserGame
          scenes={(Phaser) => makeGridTitle(Phaser, { lang, onBack: () => router.push("/games"), onPlay: () => setPlaying(true) })}
          background="#0b0614"
        />
      </main>
    );
  }
  return <Play lang={lang} L={lang === "af" ? "af" : "en"} onExit={() => setPlaying(false)} />;
}

const sheet = "absolute inset-x-0 bottom-0 z-30 rounded-t-3xl border-t border-cyan-400/40 bg-[#0b0618]/95 p-4 pb-6 shadow-[0_-10px_40px_rgba(34,211,238,0.15)] backdrop-blur";
const btn = (ok = true) =>
  `rounded-xl px-4 py-2.5 text-sm font-black transition active:scale-95 ${ok ? "bg-gradient-to-r from-cyan-400 to-blue-500 text-black" : "bg-neutral-800 text-neutral-500"}`;

// the farm functions on the server (SQL pieces 18 and 19)
const call = async (fn, args) => {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data;
};
const farmApi = {
  get: (imp = null) => call("grid_farm_get", { p_import: imp }),
  plant: (plot, crop) => call("grid_plant", { p_plot: plot, p_crop: crop }),
  harvest: (plot) => call("grid_harvest", { p_plot: plot }),
  buy: (crop, n = 1) => call("grid_buy", { p_crop: crop, p_n: n }),
  sell: (crop) => call("grid_sell", { p_crop: crop, p_n: null }),
  visit: (place) => call("grid_visit", { p_place: place }),
};

function Play({ lang, L, onExit }) {
  const T = STR[L];
  const router = useRouter();
  const { user, signInWithGoogle } = useAuth();
  const { hunter } = useHunter();
  const isHunter = HUNTERS_ENABLED && !!hunter;
  const [bb, setBb] = useState(null);
  const [, setRev] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [tab, setTab] = useState("buy");
  const made = useRef(null);
  if (!made.current) made.current = { store: new Store(loadState()), sfx: makeSfx(readSoundPref("gridSound")) };
  const { store, sfx } = made.current;
  const s = store.s;

  const toast = (text) => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  };
  const save = () => saveState(store.s);
  const userId = user?.id;

  // your BB, refreshed every 20 seconds
  const loadBB = useCallback(async () => {
    if (userId) {
      const inv = await supabase.from("hunter_inventory").select("item, qty");
      if (!inv.error) setBb((inv.data || []).find((r) => r.item === "bb")?.qty ?? 0);
    } else setBb(null);
  }, [userId]);

  useEffect(() => {
    loadBB();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") loadBB();
    }, 20000);
    return () => clearInterval(id);
  }, [loadBB]);

  // signed in: load the farm from the server (a guest farm on this phone is carried over once)
  useEffect(() => {
    if (!userId) return;
    let dead = false;
    (async () => {
      try {
        const local = store.s;
        const f = await farmApi.get({ coins: local.coins, seeds: local.seeds, crops: local.crops, plots: local.plots });
        if (dead) return;
        store.applyFarm(f);
        store.setApi(farmApi);
        toast(T.saved);
        save();
      } catch {
        store.setApi(null);
      }
    })();
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    let n = 0;
    const loop = setInterval(() => {
      store.toasts.splice(0).forEach((m) => {
        if (typeof m === "string") return toast(m);
        if (m.harvest) toast(T.harvested.replace("{name}", `${cropOf(m.harvest).icon} ${T.crops[m.harvest]}`));
        if (m.growing != null) toast(T.growing.replace("{t}", fmtTime(m.growing)));
      });
      n += 1;
      setRev((r) => r + 1);
      if (n % 40 === 0) save();
    }, 250);
    const onHide = () => save();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      clearInterval(loop);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      save();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hour = hourOf(nowOf(s));
  const night = sunlight(hour) < 0.35;
  const near = store.near;
  const dlg = store.dialog;
  const close = () => {
    store.dialog = null;
    save();
    setRev((r) => r + 1);
  };
  const nearLabel = () => {
    if (!near) return null;
    if (near.kind === "plot") {
      const info = plotInfo(s, near.plot);
      if (info.empty) return { text: `🌱 ${T.plantTitle}`, ok: true };
      if (info.ripe) return { text: `✨ ${T.ready}`, ok: true };
      return { text: `⏳ ${fmtTime(info.left)}`, ok: false };
    }
    return { text: `${T.actions[near.kind]} · ${near.kind === "npc" ? T.names.lientjie : T.names[near.kind]}`, ok: true };
  };
  const label = !dlg ? nearLabel() : null;

  const npcLines = dlg?.kind === "npc" ? (dlg.first ? T.lientjie : T.lientjieAgain) : [];

  return (
    <main className="fixed inset-0 z-[70] bg-black text-white">
      <PhaserGame scenes={(Phaser) => makeGridScene(Phaser, { store, sfx, lang })} background="#0b1230" />

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 pt-[max(env(safe-area-inset-top),12px)]">
        <button
          type="button"
          aria-label={T.back}
          onClick={() => {
            save();
            onExit();
          }}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-cyan-400/40 bg-black/60 text-lg backdrop-blur"
        >
          ←
        </button>
        <div className="flex items-center gap-2">
          {!userId && (
            <button type="button" onClick={signInWithGoogle} className="pointer-events-auto rounded-full border border-cyan-400/50 bg-black/60 px-3 py-1.5 text-xs font-bold text-cyan-200 backdrop-blur">
              📱 {T.signIn}
            </button>
          )}
          {userId && store.synced && <span className="rounded-full border border-green-400/40 bg-black/60 px-2 py-1.5 text-xs backdrop-blur">☁️</span>}
          {isHunter && <span className="rounded-full border border-cyan-400/50 bg-black/60 px-3 py-1.5 text-sm font-black tabular-nums text-cyan-200 backdrop-blur">💠 {bb ?? 0}</span>}
          <span className="rounded-full border border-yellow-400/50 bg-black/60 px-3 py-1.5 text-sm font-black tabular-nums text-yellow-300 backdrop-blur">🪙 {fmt(s.coins)}</span>
          <span className="rounded-full border border-fuchsia-400/40 bg-black/60 px-3 py-1.5 text-sm font-bold tabular-nums text-fuchsia-200 backdrop-blur">
            {night ? "🌙" : "☀️"} {clockText(hour)}
          </span>
          <button
            type="button"
            aria-label="sound"
            onClick={() => {
              const on = !sfx.isOn();
              sfx.setEnabled(on);
              saveSoundPref("gridSound", on);
              setRev((r) => r + 1);
            }}
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-cyan-400/40 bg-black/60 text-base backdrop-blur"
          >
            {sfx.isOn() ? "🔊" : "🔇"}
          </button>
        </div>
      </div>

      {/* what you are carrying */}
      <div className="pointer-events-none absolute inset-x-0 top-[68px] z-20 flex flex-wrap justify-center gap-1.5 px-3">
        {CROPS.filter((c) => (s.seeds[c.id] || 0) > 0 || (s.crops[c.id] || 0) > 0).map((c) => (
          <span key={c.id} className="rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-bold tabular-nums backdrop-blur">
            {c.icon} {s.crops[c.id] || 0}
            <span className="text-neutral-400"> · 🌰 {s.seeds[c.id] || 0}</span>
          </span>
        ))}
        {readyPlots(s) > 0 && <span className="rounded-full border border-green-400/60 bg-green-500/20 px-2.5 py-1 text-[11px] font-black text-green-300 backdrop-blur">✨ {readyPlots(s)}</span>}
      </div>

      {/* toasts */}
      <div className="pointer-events-none absolute inset-x-0 top-[104px] z-20 flex flex-col items-center gap-1.5">
        {toasts.map((t) => (
          <div key={t.id} className="rounded-full border border-cyan-300/50 bg-black/80 px-4 py-1.5 text-xs font-bold text-cyan-100">
            {t.text}
          </div>
        ))}
      </div>

      {/* the button that appears next to a place */}
      {label && (
        <div className="absolute inset-x-0 bottom-[max(env(safe-area-inset-bottom),22px)] z-20 flex justify-center px-6">
          <button
            type="button"
            disabled={!label.ok}
            onClick={() => {
              store.activate(near);
              sfx.pop(4);
              setRev((r) => r + 1);
            }}
            className={`rounded-2xl px-6 py-3.5 text-sm font-black shadow-[0_0_24px_rgba(34,211,238,0.5)] transition active:scale-95 ${label.ok ? "bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-black" : "bg-black/70 text-neutral-300"}`}
          >
            {label.text}
          </button>
        </div>
      )}

      {/* ---------- sheets ---------- */}
      {dlg?.kind === "seed" && (
        <div className={sheet}>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-base font-black text-cyan-300">🌱 {T.plantTitle}</p>
            <button type="button" onClick={close} className="text-sm text-neutral-400">✕</button>
          </div>
          {CROPS.every((c) => !(s.seeds[c.id] > 0)) ? (
            <p className="rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-neutral-300">{T.noSeeds}</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {CROPS.map((c) => {
                const have = s.seeds[c.id] || 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={have < 1}
                    onClick={() => {
                      if (store.doPlant(dlg.plot, c.id)) {
                        save();
                        setRev((r) => r + 1);
                      }
                    }}
                    className={`rounded-2xl border p-3 text-left transition active:scale-95 ${have > 0 ? "border-cyan-400/50 bg-cyan-400/10" : "border-white/10 bg-black/30 opacity-40"}`}
                  >
                    <p className="text-2xl">{c.icon}</p>
                    <p className="text-sm font-bold">{T.crops[c.id]}</p>
                    <p className="text-[11px] text-neutral-400">
                      {have} {T.seedsLeft} · {T.growsIn} {fmtTime(c.grow)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {dlg?.kind === "market" && (
        <div className={sheet}>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-base font-black text-fuchsia-300">🛒 {T.marketTitle} <span className="text-yellow-300">· 🪙 {fmt(s.coins)}</span></p>
            <button type="button" onClick={close} className="text-sm text-neutral-400">✕</button>
          </div>
          <div className="mb-3 flex gap-2">
            {[["buy", T.buy], ["sell", T.sell]].map(([k, name]) => (
              <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex-1 rounded-lg py-2 text-xs font-bold ${tab === k ? "bg-fuchsia-500 text-black" : "bg-neutral-900 text-neutral-300"}`}>
                {name}
              </button>
            ))}
          </div>
          {tab === "buy" ? (
            <div className="space-y-2">
              {CROPS.map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5">
                  <span className="text-2xl">{c.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{T.crops[c.id]}</p>
                    <p className="text-[11px] text-neutral-400">{T.growsIn} {fmtTime(c.grow)} · 🪙 {c.sell} {T.each}</p>
                  </div>
                  <button
                    type="button"
                    disabled={s.coins < c.seed}
                    onClick={() => {
                      if (store.buy(c.id)) {
                        sfx.pop(4);
                        save();
                        setRev((r) => r + 1);
                      } else toast(T.notEnough);
                    }}
                    className={btn(s.coins >= c.seed)}
                  >
                    🪙 {c.seed}
                  </button>
                </div>
              ))}
            </div>
          ) : cropsHeld(s) === 0 ? (
            <p className="rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-neutral-300">{T.nothingToSell}</p>
          ) : (
            <div className="space-y-2">
              {CROPS.filter((c) => (s.crops[c.id] || 0) > 0).map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5">
                  <span className="text-2xl">{c.icon}</span>
                  <p className="min-w-0 flex-1 text-sm font-bold">{T.crops[c.id]} × {s.crops[c.id]}</p>
                  <button
                    type="button"
                    onClick={() => {
                      const gain = store.sell(c.id);
                      if (gain) {
                        sfx.win();
                        toast(T.sold.replace("{n}", gain));
                        save();
                        setRev((r) => r + 1);
                      }
                    }}
                    className={btn()}
                  >
                    🪙 {fmt(s.crops[c.id] * c.sell)}
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const gain = store.sellEverything();
                  if (gain) {
                    sfx.win();
                    toast(T.sold.replace("{n}", gain));
                    save();
                    setRev((r) => r + 1);
                  }
                }}
                className={`${btn()} w-full`}
              >
                {T.sellAll}
              </button>
            </div>
          )}
        </div>
      )}

      {dlg?.kind === "npc" && (
        <div className={sheet}>
          <p className="mb-2 text-sm font-black text-fuchsia-300">💬 {T.names.lientjie}</p>
          <p className="min-h-[56px] text-base leading-snug text-white">{npcLines[Math.min(dlg.line, npcLines.length - 1)]}</p>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (dlg.line < npcLines.length - 1) {
                  store.dialog = { ...dlg, line: dlg.line + 1 };
                  sfx.pop(2);
                } else close();
                setRev((r) => r + 1);
              }}
              className={btn()}
            >
              {dlg.line < npcLines.length - 1 ? T.next : T.done}
            </button>
          </div>
        </div>
      )}

      {dlg?.kind === "townhall" && (
        <TownHallSheet
          T={T}
          onClose={close}
          onMissions={() => {
            save();
            router.push("/games/hunter");
          }}
        />
      )}

      {["arcade", "radio", "house"].includes(dlg?.kind) && (
        <div className={sheet}>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-base font-black text-cyan-300">
              {{ arcade: "🕹️", radio: "📻", house: "🏠" }[dlg.kind]} {T[`${dlg.kind}Title`] || T.names[dlg.kind]}
            </p>
            <button type="button" onClick={close} className="text-sm text-neutral-400">✕</button>
          </div>
          <p className="text-sm leading-snug text-neutral-300">{T[`${dlg.kind}Text`]}</p>
          <div className="mt-4 flex flex-col gap-2">
            {dlg.kind === "arcade" && (
              <button type="button" onClick={() => { save(); router.push("/games"); }} className={btn()}>🕹️ {T.arcadeGo}</button>
            )}
            {(dlg.kind === "house" || dlg.kind === "radio") && <p className="text-xs font-bold text-fuchsia-300">✨ {T.soon}</p>}
          </div>
        </div>
      )}
    </main>
  );
}
