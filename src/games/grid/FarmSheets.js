// src/games/grid/FarmSheets.js
"use client";
import "./ui.css";
import { CROPS } from "./data";
import { fmt, fmtTime, cropsHeld } from "./engine";

export const sheet = "pxp absolute inset-x-0 bottom-0 z-30 max-h-[75%] overflow-y-auto overscroll-contain touch-pan-y pb-2";
export const btn = (ok = true) =>
  `pxb text-sm font-black active:translate-y-px ${ok ? "" : "pxb-off"}`;

export function SeedSheet({ T, s, store, dlg, close, save, bump }) {
  return (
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
                        bump();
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
  );
}

export function MarketSheet({ T, s, store, sfx, close, save, bump, tab, setTab, toast }) {
  return (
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
                        bump();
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
                        bump();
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
                    bump();
                  }
                }}
                className={`${btn()} w-full`}
              >
                {T.sellAll}
              </button>
            </div>
          )}
        </div>
  );
}
