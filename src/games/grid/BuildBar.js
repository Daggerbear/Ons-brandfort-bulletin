// src/games/grid/BuildBar.js
"use client";
import "./ui.css";
import { useState } from "react";
import { BUILD, aim, buyItem, canPlace, placedAt, spare } from "./build";
import { btn } from "./FarmSheets";

export function BuildBar({ lang, s, store, save, bump, onClose }) {
  const af = lang === "af";
  const [pick, setPick] = useState("fence");
  const [busy, setBusy] = useState(false);
  const done = () => { save(); bump(); };

  const item = BUILD.find((i) => i.id === pick);
  const here = placedAt(s);
  const place = () => {
    const [c, r] = aim(s);
    s.layout = [...(s.layout || []), [pick, c, r]];
    done();
  };
  const remove = () => {
    s.layout = s.layout.filter((_, i) => i !== here);
    done();
  };
  const buy = async () => {
    setBusy(true);
    await buyItem(store, pick);
    setBusy(false);
    done();
  };

  return (
    <div className="absolute inset-x-0 bottom-0 z-30 pxp pb-1">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {BUILD.filter((i) => !i.rare || s.inv?.[i.id]).map((i) => (
          <button key={i.id} type="button" onClick={() => setPick(i.id)}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold text-white ${i.id === pick ? "border-cyan-400 bg-cyan-400/20" : "border-white/15"}`}>
            {af ? i.af : i.en}
            <span className="block text-[10px] text-neutral-400">🪙 {i.price} · ×{spare(s, i.id)}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" disabled={busy || s.coins < item.price} onClick={buy} className={`${btn(s.coins >= item.price)} flex-1`}>{af ? "Koop" : "Buy"}</button>
        {here >= 0 ? (
          <button type="button" onClick={remove} className={`${btn()} flex-1`}>{af ? "Tel op" : "Pick up"}</button>
        ) : (
          <button type="button" disabled={spare(s, pick) < 1 || !canPlace(s)} onClick={place} className={`${btn(spare(s, pick) > 0 && canPlace(s))} flex-1`}>{af ? "Sit neer" : "Place"}</button>
        )}
        <button type="button" onClick={onClose} className="px-3 text-sm text-neutral-400">✕</button>
      </div>
    </div>
  );
}
