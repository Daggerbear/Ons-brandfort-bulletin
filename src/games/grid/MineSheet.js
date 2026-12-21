// src/games/grid/MineSheet.js
"use client";
import { LOOT, PICKS, startRun } from "./mine";
import { sheet, btn } from "./FarmSheets";

export function MineSheet({ lang, s, store, dlg, close, save, bump }) {
  const af = lang === "af";
  const pick = s.pick || 1;
  const cost = PICKS[pick];
  const can = cost && Object.entries(cost).every(([k, n]) => (s.bag[k] || 0) >= n);
  const floors = [1];
  for (let f = 5; f <= (s.deepest || 0); f += 5) floors.push(f);
  const upgrade = () => {
    Object.entries(cost).forEach(([k, n]) => (s.bag[k] -= n));
    s.pick = pick + 1;
    save();
    bump();
  };

  if (dlg.kind === "mineend")
    return (
      <div className={`${sheet} text-center`}>
        <p className="text-base font-bold text-white">{af ? "Jy's pootuit! Jy het helfte van jou buit gered." : "You ran out of energy! You saved half your loot."}</p>
        <button type="button" onClick={close} className={`${btn()} mt-3 w-full`}>OK</button>
      </div>
    );

  return (
    <div className={sheet}>
      <p className="text-base font-black text-amber-300">⛏️ {af ? "Die Myn" : "The Mine"}</p>
      <p className="my-1 text-sm text-neutral-300">{af ? "Diepste vloer" : "Deepest floor"}: {s.deepest || 1} · {af ? "Pik" : "Pickaxe"} {pick}/3</p>
      <p className="mb-2 text-xs text-neutral-400">{Object.entries(LOOT).map(([k, i]) => `${i} ${s.bag[k] || 0}`).join("   ")}</p>
      <div className="flex flex-wrap gap-2">
        {floors.map((f) => (
          <button key={f} type="button" onClick={() => { startRun(store, f); close(); }} className={`${btn()} flex-1`}>
            {af ? "Gaan af" : "Go down"} · {f}
          </button>
        ))}
      </div>
      {cost && (
        <button type="button" disabled={!can} onClick={upgrade} className={`${btn(can)} mt-2 w-full`}>
          {af ? "Beter pik" : "Better pickaxe"} · {Object.entries(cost).map(([k, n]) => `${LOOT[k]} ${n}`).join("  ")}
        </button>
      )}
      <button type="button" onClick={close} className="mt-2 w-full py-2 text-sm text-neutral-400">{af ? "Nie nou nie" : "Not now"}</button>
    </div>
  );
}
