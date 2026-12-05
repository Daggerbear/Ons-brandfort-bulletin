// src/games/idle-empire/Panel.js
"use client";
import { useState, useEffect, useRef } from "react";
import { BUILDINGS, SECTORS, TECHS, AWARDS, PERKS, RES, RES_ICON, CREW_CAP, CHARGE_SECONDS, CREW_BONUS, HQ_BONUS } from "./data";
import {
  fmt, fmtTime, derive, levelCost, maxLevels, canPay, buyLevels, isAvailable, setCrew, crewFree, crewTotal, milestoneMult, nextMilestone,
  tapGearCost, buyTapGear, chargeCost, startCharge, labLevels, labSlots, researchTime, researching, startResearch,
  canUnlock, unlockSector, dailyInfo, claimDaily, relicsGain, prestige, buyPerk, perk, awardCount,
} from "./engine";

const ICONS = { hq: "🏠", farm: "🌾", well: "💧", mill: "🪵", scrap: "🔩", gen: "⚡", barracks: "⛺", lab: "🧪", tower: "🗼" };
const card = "rounded-xl border border-neutral-800 bg-neutral-900 p-3";
const btn = (ok) =>
  `flex-shrink-0 rounded-lg px-3 py-2 text-xs font-black transition active:scale-95 ${ok ? "bg-orange-500 text-black" : "bg-neutral-800 text-neutral-500"}`;

// a row of price chips. Red when you cannot afford that part yet.
function Cost({ c, s }) {
  return (
    <span className="flex flex-wrap justify-end gap-x-2 gap-y-0.5 text-[11px] font-bold leading-tight">
      {RES.filter((r) => c[r]).map((r) => (
        <span key={r} className={s.res[r] >= c[r] ? "text-white" : "text-red-400"}>
          {RES_ICON[r]} {fmt(c[r])}
        </span>
      ))}
    </span>
  );
}

// store: the game store, T: text, L: "en" or "af", sfx: sounds, onSave(): save the game
export default function Panel({ store, T, L, sfx, onSave }) {
  const s = store.s;
  const d = derive(s);
  const k = s.cur;
  const [tab, setTab] = useState(0);
  const [mode, setMode] = useState(1); // 1, 10, 100 or "max"
  const [ask, setAsk] = useState(false);
  const [reward, setReward] = useState(null);
  const rows = useRef({});
  const lastSel = useRef(0);

  // a building was tapped in the scene: show it here
  useEffect(() => {
    if (store.sel.t !== lastSel.current && store.sel.i != null) {
      lastSel.current = store.sel.t;
      setTab(0);
      setTimeout(() => rows.current[store.sel.i] && rows.current[store.sel.i].scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
    }
  });

  const act = (fn) => {
    const out = fn();
    if (out) {
      sfx.pop(6);
      if (navigator.vibrate) navigator.vibrate(8);
      onSave();
    }
    return out;
  };

  const now = Date.now();
  const daily = dailyInfo(s, now);
  const gain = relicsGain(s);
  const nextSector = s.unlocked < SECTORS.length ? s.unlocked : null;
  const labBusy = s.research.length;
  const techAffordable = TECHS.some((t) => !s.techs[t.id] && !researching(s, t.id) && labLevels(s) >= t.lab && canPay(s, t.cost));
  const dots = [daily.ready, labBusy < labSlots(s) && techAffordable, nextSector != null && canUnlock(s, nextSector), gain >= 1, false];
  const cCost = chargeCost(s);
  const gear = tapGearCost(s);
  const free = crewFree(s);

  const desc = (b, lv) => {
    if (b.res) {
      const nm = nextMilestone(lv);
      return `${fmt(d.per[k][b.id], true)}/s ${RES_ICON[b.res]}${nm ? ` · ${T.nextAt.replace("{n}", nm)}` : ""}${milestoneMult(lv) > 1 ? ` · ×${milestoneMult(lv)}` : ""}`;
    }
    if (b.key === "hq") return T.perkHq.replace("{p}", Math.round(HQ_BONUS * 100));
    if (b.key === "barracks") return T.perkBarracks;
    if (b.key === "lab") return T.perkLab;
    return T.perkTower;
  };

  return (
    <div className="px-3 pb-6 pt-2">
      <div className="sticky top-0 z-10 -mx-3 mb-3 flex gap-1 bg-neutral-950/95 px-3 pb-2 pt-1 backdrop-blur">
        {T.tabs.map((name, i) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(i)}
            aria-pressed={tab === i}
            className={`relative flex-1 truncate rounded-lg px-0.5 py-2 text-[10.5px] font-bold ${tab === i ? "bg-orange-500 text-black" : "bg-neutral-900 text-neutral-300"}`}
          >
            {name}
            {dots[i] && tab !== i && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />}
          </button>
        ))}
      </div>

      {tab === 0 && (
        <div className="space-y-2">
          {reward && (
            <div className="rounded-xl border border-green-500/50 bg-green-500/10 p-3">
              <p className="text-sm font-black text-green-300">{T.dailyTitle} · {T.dailyDay.replace("{n}", reward.day)}</p>
              <p className="mt-1 text-[11px] text-neutral-300">{T.dailyGot}</p>
              <p className="mt-1 text-xs font-bold text-white">
                {RES.map((r) => `${RES_ICON[r]} ${fmt(reward.got[r])}`).join("  ")}
              </p>
              {reward.bonus > 0 && <p className="mt-1 text-[11px] font-bold text-amber-300">{T.dailyPoint}</p>}
              <button type="button" onClick={() => setReward(null)} className="mt-2 w-full rounded-lg bg-neutral-800 py-1.5 text-xs font-bold text-neutral-200">
                OK
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!daily.ready}
              onClick={() => {
                const r = claimDaily(s);
                if (r) {
                  setReward(r);
                  sfx.win();
                  onSave();
                }
              }}
              className={`rounded-xl border p-2.5 text-left ${daily.ready ? "border-green-400 bg-green-500/15" : "border-neutral-800 bg-neutral-900 opacity-70"}`}
            >
              <p className="text-sm font-black">🎁 {T.dailyBtn}</p>
              <p className="text-[11px] text-neutral-300">{daily.ready ? T.dailyDay.replace("{n}", daily.next) : T.dailyIn.replace("{t}", fmtTime(daily.msLeft / 1000))}</p>
            </button>
            <button
              type="button"
              disabled={s.fx.charge > 0 || s.res.power < cCost}
              onClick={() => act(() => startCharge(s))}
              className={`rounded-xl border p-2.5 text-left ${s.fx.charge > 0 ? "border-cyan-400 bg-cyan-500/15" : s.res.power >= cCost ? "border-cyan-500/60 bg-cyan-500/10" : "border-neutral-800 bg-neutral-900 opacity-70"}`}
            >
              <p className="text-sm font-black">⚡ {s.fx.charge > 0 ? `${T.chargeOn} ${Math.ceil(s.fx.charge)}s` : T.chargeBtn}</p>
              <p className="text-[11px] text-neutral-300">
                {T.chargeDesc.replace("{s}", CHARGE_SECONDS)} · ⚡ {fmt(cCost)}
              </p>
            </button>
          </div>

          <div className={`${card} flex items-center gap-3`}>
            <span className="text-2xl">🧭</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{T.gearName}</p>
              <p className="text-[11px] text-neutral-400">{T.gearDesc.replace("{n}", s.tapLvl)}</p>
            </div>
            <button type="button" disabled={!canPay(s, gear)} onClick={() => act(() => buyTapGear(s))} className={btn(canPay(s, gear))}>
              <Cost c={gear} s={s} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-1 gap-2">
              {[1, 10, 100, "max"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={`flex-1 rounded-full border py-1.5 text-xs font-bold ${mode === m ? "border-orange-400 bg-orange-400/20 text-orange-300" : "border-neutral-700 text-neutral-400"}`}
                >
                  {m === "max" ? T.max : `×${m}`}
                </button>
              ))}
            </div>
            <p className="flex-shrink-0 text-[11px] text-neutral-400">
              👥 {free}/{crewTotal(s)}
            </p>
          </div>

          {BUILDINGS.map((b) => {
            const i = b.id;
            const lv = s.sec[k].lv[i];
            const open = isAvailable(s, k, i);
            const sel = store.sel.i === i;
            if (!open)
              return (
                <div key={i} className={`${card} flex items-center gap-3 opacity-50`}>
                  <span className="text-3xl grayscale">{ICONS[b.key]}</span>
                  <span className="text-sm text-neutral-400">
                    🔒 {b.name[L]} · {T.needHq.replace("{n}", b.hq)}
                  </span>
                </div>
              );
            const n = mode === "max" ? Math.max(1, maxLevels(s, k, i, d)) : mode;
            const cost = levelCost(s, k, i, n, d);
            const can = canPay(s, cost);
            const crew = s.sec[k].crew[i];
            return (
              <div key={i} ref={(el) => (rows.current[i] = el)} className={`${card} ${sel ? "border-orange-400" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{ICONS[b.key]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">
                      {b.name[L]} <span className="text-orange-300">{lv > 0 ? `${T.lvl} ${lv}` : ""}</span>
                    </p>
                    <p className="truncate text-[11px] text-neutral-400">{desc(b, lv)}</p>
                  </div>
                  <button type="button" disabled={!can} onClick={() => act(() => buyLevels(s, k, i, mode) > 0)} className={`${btn(can)} max-w-[44%]`}>
                    {lv > 0 ? T.levelUp : T.build}
                    {n > 1 ? ` ×${n}` : ""}
                    <br />
                    <Cost c={cost} s={s} />
                  </button>
                </div>
                {b.res && lv > 0 && (
                  <div className="mt-2 flex items-center gap-2 border-t border-neutral-800 pt-2">
                    <span className="text-[11px] text-neutral-400">
                      👥 {T.crew} +{Math.round((CREW_BONUS + d.tech.crew) * 100)}%
                    </span>
                    <div className="ml-auto flex items-center gap-2">
                      <button type="button" disabled={crew < 1} onClick={() => act(() => setCrew(s, k, i, -1))} className="h-7 w-7 rounded-md bg-neutral-800 text-sm font-black text-white disabled:opacity-30">
                        −
                      </button>
                      <span className="w-10 text-center text-xs font-bold">
                        {crew}/{CREW_CAP}
                      </span>
                      <button type="button" disabled={free < 1 || crew >= CREW_CAP} onClick={() => act(() => setCrew(s, k, i, 1))} className="h-7 w-7 rounded-md bg-orange-500 text-sm font-black text-black disabled:opacity-30">
                        +
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <p className="px-1 text-[11px] leading-snug text-neutral-500">{T.crewInfo.replace("{p}", Math.round((CREW_BONUS + d.tech.crew) * 100))}</p>
        </div>
      )}

      {tab === 1 && (
        <div className="space-y-2">
          <div className={`${card} flex items-center justify-between`}>
            <p className="text-sm font-bold">🧪 {T.labSlots}</p>
            <p className="text-sm font-black text-orange-300">
              {labBusy}/{labSlots(s)}
            </p>
          </div>
          {TECHS.map((t) => {
            const [name, text] = T.techs[t.id];
            const done = s.techs[t.id];
            const run = researching(s, t.id);
            const locked = labLevels(s) < t.lab;
            const secs = researchTime(s, t);
            const can = !done && !run && !locked && labBusy < labSlots(s) && canPay(s, t.cost);
            const left = run ? (run.end - now) / 1000 : 0;
            return (
              <div key={t.id} className={`${card} ${done ? "opacity-60" : ""}`}>
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">
                      {done ? "✓ " : locked ? "🔒 " : ""}
                      {name}
                    </p>
                    <p className="text-[11px] leading-snug text-neutral-400">{locked ? T.needLab.replace("{n}", t.lab) : text}</p>
                  </div>
                  {done ? (
                    <span className="text-[11px] font-bold text-green-400">{T.techDone}</span>
                  ) : run ? (
                    <span className="text-xs font-black text-cyan-300">{fmtTime(left)}</span>
                  ) : (
                    !locked && (
                      <button type="button" disabled={!can} onClick={() => act(() => startResearch(s, t.id))} className={`${btn(can)} max-w-[46%]`}>
                        ⏱ {fmtTime(secs)}
                        <br />
                        <Cost c={t.cost} s={s} />
                      </button>
                    )
                  )}
                </div>
                {run && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-800">
                    <div className="h-full rounded-full bg-cyan-400" style={{ width: `${Math.min(100, (1 - left / secs) * 100)}%` }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 2 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-orange-300">{T.mapH}</h3>
          {SECTORS.map((sec, i) => {
            const open = i < s.unlocked;
            const here = i === k;
            const isNext = i === s.unlocked;
            const need = i > 0 ? sec.needHq : 0;
            const ok = isNext && canUnlock(s, i);
            return (
              <div key={i} className={`${card} ${here ? "border-orange-400" : ""} ${!open && !isNext ? "opacity-40" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{open ? ["🏜️", "🏭", "🏔️", "🌋"][i] : "🔒"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{sec.name[L]}</p>
                    <p className="text-[11px] text-neutral-400">{open ? (here ? T.sectorHere : `${T.lvl} ${s.sec[i].lv[0]} HQ`) : isNext ? T.sectorNeed.replace("{n}", need).replace("{name}", SECTORS[i - 1].name[L]) : T.soon}</p>
                  </div>
                  {open && !here && (
                    <button
                      type="button"
                      onClick={() => {
                        s.cur = i;
                        store.sel = { i: null, t: Date.now() };
                        sfx.pop(6);
                        onSave();
                      }}
                      className={btn(true)}
                    >
                      {T.sectorGo}
                    </button>
                  )}
                  {isNext && (
                    <button type="button" disabled={!ok} onClick={() => act(() => unlockSector(s, i))} className={btn(ok)}>
                      {T.sectorUnlock}
                    </button>
                  )}
                </div>
                {isNext && (
                  <div className="mt-2 flex items-center justify-between border-t border-neutral-800 pt-2">
                    <span className="text-[11px] text-neutral-400">{T.sectorCost}</span>
                    <Cost c={sec.unlock} s={s} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 3 && (
        <div className="space-y-4">
          <div className={card}>
            <div className="flex items-center justify-between">
              <p className="text-lg font-black text-orange-300">💎 {s.stars}</p>
              <p className="text-xs text-neutral-400">
                ×{d.relic.toFixed(1)} · {T.points}: <span className="font-bold text-white">{s.points}</span>
              </p>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-neutral-400">{T.relocateInfo}</p>
            {!ask ? (
              <>
                <p className="mt-3 text-xs text-neutral-300">{gain >= 1 ? T.relocateGain.replace("{n}", gain) : T.relocateNeed}</p>
                <button
                  type="button"
                  disabled={gain < 1}
                  onClick={() => setAsk(true)}
                  className={`mt-2 w-full rounded-lg py-2.5 text-sm font-black ${gain >= 1 ? "bg-orange-500 text-black" : "bg-neutral-800 text-neutral-500"}`}
                >
                  {T.relocateBtn}
                </button>
              </>
            ) : (
              <div className="mt-3 rounded-lg border border-orange-400/40 bg-orange-400/10 p-3">
                <p className="text-sm font-bold">{T.relocateAsk.replace("{n}", gain)}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      prestige(s);
                      store.sel = { i: null, t: Date.now() };
                      setAsk(false);
                      sfx.win();
                      onSave();
                    }}
                    className="flex-1 rounded-lg bg-orange-500 py-2 text-sm font-black text-black"
                  >
                    {T.yes}
                  </button>
                  <button type="button" onClick={() => setAsk(false)} className="flex-1 rounded-lg bg-neutral-800 py-2 text-sm font-bold text-neutral-300">
                    {T.no}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-orange-300">{T.perksH}</h3>
            <div className="space-y-2">
              {PERKS.map((p) => {
                const lv = perk(s, p.id);
                const maxed = lv >= p.max;
                const price = p.cost[lv];
                const can = !maxed && s.points >= price;
                return (
                  <div key={p.id} className={`${card} flex items-center gap-3`}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">
                        {T.perks[p.id][0]}{" "}
                        <span className="text-[11px] text-orange-300">
                          {"●".repeat(lv)}
                          {"○".repeat(p.max - lv)}
                        </span>
                      </p>
                      <p className="text-[11px] leading-snug text-neutral-400">{T.perks[p.id][1]}</p>
                    </div>
                    {maxed ? (
                      <span className="text-[11px] font-bold text-green-400">{T.maxed}</span>
                    ) : (
                      <button type="button" disabled={!can} onClick={() => act(() => buyPerk(s, p.id))} className={btn(can)}>
                        💎 {price}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 4 && (
        <div>
          <p className="mb-1 text-sm font-bold text-orange-300">
            {T.awardsH}: {awardCount(s)}/{AWARDS.length}
          </p>
          <p className="mb-3 text-[11px] text-neutral-400">{T.awardsInfo}</p>
          <div className="space-y-2">
            {AWARDS.map((a) => {
              const done = s.awards[a.id];
              const [name, text] = T.awards[a.id];
              return (
                <div key={a.id} className={`${card} flex items-center gap-3 ${done ? "" : "opacity-50"}`}>
                  <span className="text-2xl">{done ? "🏆" : "🔒"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{name}</p>
                    <p className="text-[11px] text-neutral-400">{text}</p>
                  </div>
                  {done && <span className="text-[11px] font-bold text-green-400">+2%</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}