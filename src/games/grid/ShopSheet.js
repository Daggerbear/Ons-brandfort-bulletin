// src/games/grid/ShopSheet.js
"use client";
import { useState } from "react";
import { ITEMS, CRAFT, canBuy, affords, buy, craft } from "./shop";
import { BUILD, spare } from "./build";
import { ICONS } from "./townfolk";
import { sheet, btn } from "./FarmSheets";

export function ShopSheet({ lang, s, store, close, save, bump }) {
  const af = lang === "af";
  const [tab, setTab] = useState("yard");
  const [busy, setBusy] = useState(false);
  const done = () => { save(); bump(); };

  const row = (key, name, cost, note, ok, label, onClick) => (
    <div key={key} className="mb-2 flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-bold text-white">{name} <span className="text-xs font-normal text-neutral-500">{note}</span></p>
        <p className="text-xs text-cyan-200">{Object.entries(cost).map(([k, n]) => `${ICONS[k]} ${n}`).join("  ")}</p>
      </div>
      <button type="button" disabled={!ok || busy} onClick={onClick} className={btn(ok)}>{label}</button>
    </div>
  );

  return (
    <div className={sheet}>
      <p className="text-base font-black text-orange-300">🛠️ {af ? "Werkswinkel" : "Workshop"}</p>
      <p className="mb-2 text-xs text-neutral-400">
        {Object.entries(ICONS).map(([k, i]) => `${i} ${s.bag[k] || 0}`).join("   ")}
      </p>
      <div className="mb-3 flex gap-2">
        {[["yard", af ? "Vir die werf" : "For the yard"], ["house", af ? "Vir die huis" : "For the house"]].map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)}
            className={`flex-1 rounded-xl border py-2 text-xs font-bold text-white ${tab === id ? "border-orange-400 bg-orange-400/20" : "border-white/15"}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === "yard"
        ? CRAFT.map((c) => {
            const item = BUILD.find((b) => b.id === c.id);
            return row(c.id, item[af ? "af" : "en"], c.cost, `×${spare(s, c.id)}`, affords(s, c), af ? "Maak" : "Make", async () => {
              setBusy(true);
              await craft(store, c);
              setBusy(false);
              done();
            });
          })
        : ITEMS.map((i) => row(i.id, i[af ? "af" : "en"], i.cost, "", canBuy(s, i), s.owned[i.id] ? "✅" : af ? "Maak" : "Make", () => { buy(s, i); done(); }))}
      <p className="mt-2 text-xs text-neutral-500">
        {tab === "yard" ? (af ? "Sit dit neer met Bou in jou werf." : "Place these with Build in your yard.") : (af ? "Verskyn vanself in jou huis." : "These appear in your house.")}
      </p>
      <button type="button" onClick={close} className="mt-2 w-full py-2 text-sm text-neutral-400">{af ? "Klaar" : "Done"}</button>
    </div>
  );
}
