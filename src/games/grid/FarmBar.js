// src/games/grid/FarmBar.js
"use client";
import "./ui.css";
import { useState } from "react";
import { aim, canPlace } from "./build";
import { CROPS2, act, fieldKey, nextAction } from "./farm";
import { seasonOf } from "./seasons";
import { nowOf, fmtTime } from "./engine";
import { btn } from "./FarmSheets";

export function FarmBar({ lang, s, store, save, bump, onClose }) {
  const af = lang === "af";
  const [pick, setPick] = useState("carrot");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [c, r] = aim(s);
  const key = fieldKey(c, r);
  const action = nextAction(s, key);
  const shown = CROPS2.filter((x) => (x.season < 0 || x.season === seasonOf(s)) && (!x.parents || s.hybrids?.includes(x.id)));
  const crop = shown.find((x) => x.id === pick) || shown[0];
  const blocked = action === "hoe" && !canPlace(s);
  const poor = action === "plant" && s.coins < crop.price;

  const label = {
    hoe: af ? "⛏️ Spit" : "⛏️ Hoe",
    plant: `${crop.icon} ${af ? "Plant" : "Plant"} · 🪙 ${crop.price}`,
    water: af ? "💧 Gee water" : "💧 Water",
    harvest: af ? "🧺 Oes" : "🧺 Harvest",
    wait: `⏳ ${fmtTime(((s.fields?.[key]?.r || 0) - nowOf(s)) / 1000)}`,
  }[action];

  const go = async (what) => {
    setBusy(true);
    const res = await act(store, c, r, what, crop.id);
    setNote(res.error || (res.found ? `✨ ${af ? "Nuwe saad ontdek" : "New seed discovered"}: ${CROPS2.find((x) => x.id === res.found)[af ? "af" : "en"]}!` : ""));
    setBusy(false);
    save();
    bump();
  };

  return (
    <div className="absolute inset-x-0 bottom-0 z-30 pxp pb-1">
      {note && <p className="mb-1 text-center text-xs font-bold text-fuchsia-300">{note}</p>}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {shown.map((x) => (
          <button key={x.id} type="button" onClick={() => setPick(x.id)}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold text-white ${x.id === crop.id ? "border-green-400 bg-green-400/20" : "border-white/15"}`}>
            {x.icon} {af ? x.af : x.en}
            <span className="block text-[10px] text-neutral-400">{x.price}→{x.sell} · {x.mins < 60 ? `${x.mins}m` : `${x.mins / 60}h`}</span>
          </button>
        ))}
      </div>
      {!store.api ? (
        <p className="py-2 text-center text-sm text-neutral-300">{af ? "Teken in om te boer." : "Sign in to farm."}</p>
      ) : (
        <div className="flex gap-2">
          <button type="button" disabled={busy || blocked || poor || action === "wait"} onClick={() => go(action)}
            className={`${btn(!blocked && !poor && action !== "wait")} flex-1`}>{label}</button>
          {action === "plant" && <button type="button" disabled={busy} onClick={() => go("fill")} className="px-2 text-sm text-neutral-400">{af ? "Maak toe" : "Fill in"}</button>}
          <button type="button" onClick={onClose} className="px-3 text-sm text-neutral-400">✕</button>
        </div>
      )}
    </div>
  );
}
