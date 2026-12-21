// src/games/grid/TownfolkSheet.js
"use client";
import { FOLK, ICONS, today } from "./townfolk";
import { sheet, btn } from "./FarmSheets";

export function TownfolkSheet({ lang, s, dlg, close, save, bump }) {
  const f = FOLK.find((p) => p.id === dlg.id);
  if (!f) return null;
  const af = lang === "af";
  const friend = s.friends[f.id] || { hearts: 0, day: 0 };
  const done = friend.day === today(s);
  const [item, n] = f.want[friend.hearts % f.want.length];
  const have = s.bag[item] || 0;

  const give = () => {
    s.bag[item] = have - n;
    s.friends[f.id] = { hearts: friend.hearts + 1, day: today(s) };
    save();
    bump();
  };

  return (
    <div className={sheet}>
      <p className="mb-2 text-base font-black text-fuchsia-300">
        {f.name} <span className="text-sm">{"❤️".repeat(Math.min(friend.hearts, 10))}</span>
      </p>
      <p className="min-h-[56px] text-base leading-snug text-white">{f.story[af ? "af" : "en"][Math.min(friend.hearts, 3)]}</p>
      <p className="mt-2 text-sm font-bold text-cyan-200">
        {done ? (af ? "Dankie! Kom weer môre." : "Thanks! Come back tomorrow.") : `${af ? "Soek" : "Needs"}: ${n} ${ICONS[item]} (${af ? "jy het" : "you have"} ${have})`}
      </p>
      {!done && (
        <button type="button" onClick={give} disabled={have < n} className={`${btn()} mt-3 w-full disabled:opacity-40`}>
          {af ? "Gee" : "Give"}
        </button>
      )}
      <button type="button" onClick={close} className="mt-2 w-full py-2 text-sm text-neutral-400">
        {af ? "Totsiens" : "Bye"}
      </button>
    </div>
  );
}
