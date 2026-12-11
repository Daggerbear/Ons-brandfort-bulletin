// src/games/grid/TownSheets.js
// The Town Hall inside the game. (Funding town projects with BB was removed: the Town Hall now points to your Hunter missions.)
"use client";
import { useEffect } from "react";
import { questEvent } from "@/lib/questEvent";

const sheet = "absolute inset-x-0 bottom-0 z-30 max-h-[78%] overflow-y-auto rounded-t-3xl border-t border-cyan-400/40 bg-[#0b0618]/95 p-4 pb-6 shadow-[0_-10px_40px_rgba(34,211,238,0.15)] backdrop-blur";
const btn = (ok = true) =>
  `rounded-xl px-4 py-2.5 text-sm font-black transition active:scale-95 ${ok ? "bg-gradient-to-r from-cyan-400 to-blue-500 text-black" : "bg-neutral-800 text-neutral-500"}`;

export function TownHallSheet({ T, onClose, onMissions }) {
  useEffect(() => {
    questEvent("town_visit");
  }, []);

  return (
    <div className={sheet}>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-base font-black text-cyan-300">🏛️ {T.townhallTitle}</p>
        <button type="button" onClick={onClose} className="text-sm text-neutral-400">✕</button>
      </div>
      <p className="text-sm leading-snug text-neutral-300">{T.townhallText}</p>
      <div className="mt-4 flex flex-col gap-2">
        <button type="button" onClick={onMissions} className={btn()}>🎯 {T.townhallMissions}</button>
      </div>
    </div>
  );
}
