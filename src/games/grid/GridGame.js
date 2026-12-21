// src/games/grid/GridGame.js
"use client";
import "./ui.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PhaserGame from "../core/PhaserGame";
import { makeSfx, readSoundPref, saveSoundPref } from "../core/sfx";
import { useLang } from "@/components/LangProvider";
import { useAuth } from "@/components/AuthProvider";
import { useHunter } from "@/lib/useHunter";
import { HUNTERS_ENABLED } from "@/lib/features";
import { SeedSheet, MarketSheet, sheet, btn } from "./FarmSheets";
import { TownfolkSheet } from "./TownfolkSheet";
import { PlaceSheet } from "./PlaceSheets";
import { Joystick, BottomNav, InventorySheet, Ico, MineHud } from "./Hud";
import { unstuck } from "./unstuck";
import { areaOf } from "./data";
import { FarmBar } from "./FarmBar";
import { BuildBar } from "./BuildBar";
import { MineSheet } from "./MineSheet";
import { ShopSheet } from "./ShopSheet";
import { TownHallSheet } from "./TownSheets";
import { supabase } from "@/lib/supabase";
import { makeGridTitle } from "./title";
import { makeGridScene } from "./GridScene";
import { CROPS, cropOf, SPOTS } from "./data";
import { Store, loadState, saveState, fmt, fmtTime, hourOf, nowOf, sunlight, clockText, plotInfo, readyPlots } from "./engine";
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
  const [building, setBuilding] = useState(false);
  const [farming, setFarming] = useState(false);
  const [stuckAsk, setStuckAsk] = useState(false);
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

  const bump = () => setRev((r) => r + 1);
  const hour = hourOf(nowOf(s));
  const night = sunlight(hour) < 0.35;
  const near = store.near;
  const dlg = store.dialog;
  const close = () => {
    store.dialog = null;
    save();
    setRev((r) => r + 1);
  };
  const canBuild = building && areaOf(s.x).id === "yard";
  store.building = canBuild;
  const inYard = areaOf(s.x).id === "yard";
  const canFarm = farming && inYard;
  store.farming = canFarm;
  const pickTab = (id) => {
    if (id !== "build") store.dialog = { kind: id };
    else if (areaOf(s.x).id === "yard") setBuilding(true);
    else {
      // building only works in your own yard: say so
      store.dialog = { kind: "nobuild" };
    }
    bump();
  };
  const nearLabel = () => {
    if (!near) return null;
    if (near.kind === "plot") {
      const info = plotInfo(s, near.plot);
      if (info.empty) return { text: `🌱 ${T.plantTitle}`, ok: true };
      if (info.ripe) return { text: `✨ ${T.ready}`, ok: true };
      return { text: `⏳ ${fmtTime(info.left)}`, ok: false };
    }
    return { text: `${T.actions[near.kind]} · ${near.kind === "npc" ? T.names.lientjie : near.label || T.names[near.name || near.id]}`, ok: true };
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
          className="pointer-events-auto flex h-10 w-10 items-center justify-center pxpill"
        >
          <Ico n="back" size={22} />
        </button>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {!userId && (
            <button type="button" onClick={signInWithGoogle} className="pointer-events-auto pxpill flex h-10 items-center px-3 text-xs font-bold">
              {T.signIn}
            </button>
          )}
          {userId && store.synced && <span className="pxpill flex h-10 items-center"><Ico n="cloud" size={20} /></span>}
          {isHunter && (
            <span className="pxpill flex h-10 items-center gap-1.5 text-sm font-black tabular-nums text-cyan-200">
              <Ico n="icon_bb" folder="/games/grid/" size={20} /> {bb ?? 0}
            </span>
          )}
          <span className="pxpill flex h-10 items-center gap-1.5 text-sm font-black tabular-nums text-yellow-300">
            <Ico n="icon_coin" folder="/games/grid/" size={20} /> {fmt(s.coins)}
          </span>
          <span className="pxpill flex h-10 items-center gap-1.5 text-sm font-bold tabular-nums">
            <Ico n={night ? "moon" : "sun"} size={20} /> {clockText(hour)}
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
            className="pointer-events-auto flex h-10 w-10 items-center justify-center pxpill"
          >
            <Ico n={sfx.isOn() ? "sound_on" : "sound_off"} size={22} />
          </button>
        </div>
      </div>

      {/* ready plots + the unstuck button */}
      {readyPlots(s) > 0 && (
        <div className="pointer-events-none absolute left-3 top-[66px] z-20 pxpill flex h-9 items-center gap-1.5 text-xs font-black text-green-300">
          <Ico n="seeds" size={18} /> {readyPlots(s)}
        </div>
      )}
      {!dlg && (
        <button
          type="button"
          onClick={() => {
            if (!stuckAsk) {
              setStuckAsk(true);
              setTimeout(() => setStuckAsk(false), 3000);
              return;
            }
            unstuck(store);
            setStuckAsk(false);
            toast(lang === "af" ? "Jy is op 'n veilige plek" : "Moved you to a safe spot");
            bump();
          }}
          className="absolute right-3 top-[66px] z-20 pxpill flex h-9 items-center gap-1.5 text-[11px] font-black"
        >
          <Ico n="unstuck" size={18} /> {stuckAsk ? (lang === "af" ? "Tik weer" : "Tap again") : lang === "af" ? "Vas?" : "Stuck?"}
        </button>
      )}

      {/* mine energy, loot and food */}
      {!dlg && store.run && <MineHud store={store} lang={lang} bump={bump} />}

      {/* toasts */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[160px] z-20 flex flex-col items-center gap-1.5">
        {toasts.map((t) => (
          <div key={t.id} className="pxpill flex h-9 items-center px-3 text-xs font-bold">
            {t.text}
          </div>
        ))}
      </div>

      {/* the button that appears next to a place */}
      {label && (
        <div className="absolute inset-x-0 bottom-[96px] z-20 flex justify-end px-4">
          <button
            type="button"
            disabled={!label.ok}
            onClick={() => {
              store.activate(near);
              sfx.pop(4);
              setRev((r) => r + 1);
            }}
            className={`pxb text-base font-black active:translate-y-px ${label.ok ? "" : "pxb-off"}`}
          >
            {label.text}
          </button>
        </div>
      )}

      {/* ---------- sheets ---------- */}
      {dlg?.kind === "seed" && <SeedSheet {...{ T, s, store, dlg, close, save, bump }} />}

      {dlg?.kind === "market" && <MarketSheet {...{ T, s, store, sfx, close, save, bump, tab, setTab, toast }} />}

      {dlg?.kind === "folk" && <TownfolkSheet {...{ lang, s, dlg, close, save, bump }} />}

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

      {dlg?.kind === "bed" && (
        <div className={sheet}>
          <p className="mb-2 text-base font-black text-fuchsia-300">🛏️ {T.names.bed}</p>
          <p className="text-sm text-neutral-300">{T.bedText}</p>
          <p className="mt-2 text-sm font-bold text-cyan-200">🌱 {s.planted} · 🧺 {s.harvested} · 🪙 {fmt(s.earned)}</p>
          <button type="button" onClick={close} className={`${btn()} mt-4 w-full`}>{T.done}</button>
        </div>
      )}

      {["cafe", "missions", "notices"].includes(dlg?.kind) && <PlaceSheet {...{ lang, s, dlg, close, save }} />}

      {!dlg && <Joystick store={store} raised={canBuild || canFarm} />}
      {!dlg && inYard && !canBuild && !canFarm && (
        <button type="button" onClick={() => setFarming(true)} className={`${btn()} absolute bottom-40 right-4 z-20`}>
          🌱 {lang === "af" ? "Boer" : "Farm"}
        </button>
      )}
      {!dlg && canFarm && !canBuild && <FarmBar {...{ lang, s, store, save, bump }} onClose={() => setFarming(false)} />}
      {!dlg && !canBuild && !canFarm && <BottomNav lang={lang} onPick={pickTab} s={s} />}
      {!dlg && canBuild && <BuildBar {...{ lang, s, store, save, bump }} onClose={() => setBuilding(false)} />}
      {["bag", "collection", "found"].includes(dlg?.kind) && <InventorySheet {...{ lang, s, dlg, close, store, bump }} />}

      {dlg?.kind === "nobuild" && (
        <div className={sheet}>
          <p className="text-sm text-white">{lang === "af" ? "Gaan na jou werf om te bou." : "Go to your yard to build."}</p>
          <button type="button" onClick={close} className={`${btn()} mt-3 w-full`}>OK</button>
        </div>
      )}

      {["mine", "mineend"].includes(dlg?.kind) && <MineSheet {...{ lang, s, store, dlg, close, save, bump }} />}

      {dlg?.kind === "shop" && <ShopSheet {...{ lang, s, store, close, save, bump }} />}

      {dlg?.kind === "radio" && (
        <div className={sheet}>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-base font-black text-cyan-300">
              📻 {T[`${dlg.kind}Title`] || T.names[dlg.kind]}
            </p>
            <button type="button" onClick={close} className="text-sm text-neutral-400">✕</button>
          </div>
          <p className="text-sm leading-snug text-neutral-300">{T[`${dlg.kind}Text`]}</p>
          <div className="mt-4 flex flex-col gap-2">
            {dlg.kind === "radio" && <p className="text-xs font-bold text-fuchsia-300">✨ {T.soon}</p>}
          </div>
        </div>
      )}
    </main>
  );
}
