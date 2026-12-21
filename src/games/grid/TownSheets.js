// src/games/grid/TownSheets.js
// The Town Hall inside the game. (Funding town projects with BB was removed: the Town Hall now points to your Hunter missions.)
"use client";
import "./ui.css";
import { useEffect } from "react";
import { questEvent } from "@/lib/questEvent";

const sheet = "pxp absolute inset-x-0 bottom-0 z-30 max-h-[75%] overflow-y-auto overscroll-contain touch-pan-y pb-2";
const btn = (ok = true) =>
  `pxb text-sm font-black active:translate-y-px ${ok ? "" : "pxb-off"}`;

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
