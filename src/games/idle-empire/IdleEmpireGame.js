// src/games/idle-empire/IdleEmpireGame.js
"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PhaserGame from "../core/PhaserGame";
import { makeSfx, readSoundPref, saveSoundPref } from "../core/sfx";
import { useLang } from "@/components/LangProvider";
import { makeIdleTitle } from "./title";
import { makeTownScene, TOWN_W, TOWN_H } from "./TownScene";
import Panel from "./Panel";
import { RANKS, RES, RES_ICON, SECTORS, rankOf } from "./data";
import { Store, loadState, saveState, applyOffline, fmt, derive } from "./engine";
import { STR } from "./strings";

export default function IdleEmpireGame() {
  const { lang } = useLang();
  const router = useRouter();
  const [playing, setPlaying] = useState(false);
  const L = lang === "af" ? "af" : "en";

  if (!playing) {
    return (
      <main className="fixed inset-0 z-[70] bg-black">
        <PhaserGame
          scenes={(Phaser) => makeIdleTitle(Phaser, { lang, onBack: () => router.push("/games"), onPlay: () => setPlaying(true) })}
          background="#1a0f0a"
        />
      </main>
    );
  }
  return <Play lang={lang} L={L} onExit={() => setPlaying(false)} />;
}

// the game itself: supplies on top, the camp in the middle, the panel underneath
function Play({ lang, L, onExit }) {
  const T = STR[L];
  const [, setRev] = useState(0);
  const [toasts, setToasts] = useState([]);
  const made = useRef(null);
  if (!made.current) {
    const store = new Store(loadState());
    made.current = { store, welcome: applyOffline(store.s), sfx: makeSfx(readSoundPref("ieSound")) };
  }
  const { store, sfx } = made.current;
  const [welcome, setWelcome] = useState(made.current.welcome);

  const save = () => saveState(store.s);

  useEffect(() => {
    let last = performance.now();
    let n = 0;
    const loop = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      if (dt > 3) {
        // the phone was asleep or the tab was hidden: count it as time away
        store.s.lastSeen = Date.now() - dt * 1000;
        const off = applyOffline(store.s);
        if (off) setWelcome(off);
      } else {
        store.tick(dt);
      }
      store.drainMsgs().forEach((m) => {
        let text = null;
        if (m.type === "award") text = T.toastAward.replace("{name}", T.awards[m.id][0]);
        if (m.type === "rank") text = T.toastRank.replace("{name}", RANKS[m.rank].name[L]);
        if (m.type === "tech") text = T.toastTech.replace("{name}", T.techs[m.id][0]);
        if (m.type === "raidWin") text = `⚔️ ${T.raidWin}`;
        if (m.type === "raidLose") text = `⚠️ ${T.raidLose.replace("{p}", Math.round(m.frac * 100))}`;
        if (text) {
          sfx.power();
          const id = Math.random();
          setToasts((t) => [...t.slice(-2), { id, text }]);
          setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
        }
      });
      n += 1;
      if (n % 3 === 0) setRev((r) => r + 1); // redraw the panel about 3 times a second
      if (n % 50 === 0) save();
    }, 100);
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

  const s = store.s;
  const d = derive(s);
  const rk = rankOf(s.totalEarned);
  const cur = RANKS[rk];
  const nxt = RANKS[rk + 1];
  const pct = nxt ? Math.min(100, ((s.totalEarned - cur.at) / (nxt.at - cur.at)) * 100) : 100;
  const away = welcome ? Math.floor(welcome.elapsed / 60) : 0;

  return (
    <main className="fixed inset-0 z-[70] flex flex-col bg-neutral-950 text-white">
      <header className="border-b border-neutral-800 bg-neutral-950 px-2 pb-1.5 pt-[max(env(safe-area-inset-top),8px)]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={T.back}
            onClick={() => {
              save();
              onExit();
            }}
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-neutral-700 text-base text-neutral-300"
          >
            ←
          </button>
          <div className="flex min-w-0 flex-1 gap-1">
            {RES.map((r) => (
              <div key={r} className="min-w-0 flex-1 rounded-lg border border-neutral-800 bg-neutral-900 px-1 py-1 text-center">
                <p className="truncate text-[12px] font-black leading-tight tabular-nums">
                  {RES_ICON[r]} {fmt(s.res[r])}
                </p>
                <p className="truncate text-[9px] leading-tight text-neutral-400 tabular-nums">+{fmt(d.rates[r], true)}/s</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            aria-label="sound"
            onClick={() => {
              const on = !sfx.isOn();
              sfx.setEnabled(on);
              saveSoundPref("ieSound", on);
              setRev((r) => r + 1);
            }}
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-neutral-700 text-base"
          >
            {sfx.isOn() ? "🔊" : "🔇"}
          </button>
        </div>
        <div className="mt-1.5 flex items-center gap-2 px-1">
          <span className="text-[10px] font-bold text-neutral-300">
            {cur.name[L]}
            {s.stars > 0 ? ` · 💎 ${s.stars}` : ""}
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-800">
            <div className="h-full rounded-full bg-orange-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </header>

      <div className="relative w-full flex-shrink-0" style={{ aspectRatio: `${TOWN_W} / ${TOWN_H}`, maxHeight: "47%" }}>
        <PhaserGame scenes={(Phaser) => makeTownScene(Phaser, { store, sfx, lang })} width={TOWN_W} height={TOWN_H} background="#c9a265" />
        <div className="absolute left-2 top-2 flex gap-1">
          {SECTORS.map((sec, i) => {
            const open = i < s.unlocked;
            if (!open && i !== s.unlocked) return null;
            return (
              <button
                key={sec.id}
                type="button"
                disabled={!open}
                aria-label={sec.name[L]}
                onClick={() => {
                  s.cur = i;
                  store.sel = { i: null, t: Date.now() };
                  sfx.pop(6);
                  save();
                  setRev((r) => r + 1);
                }}
                className={`h-8 min-w-8 rounded-lg border px-2 text-xs font-black backdrop-blur ${
                  s.cur === i ? "border-orange-400 bg-orange-500 text-black" : open ? "border-neutral-500 bg-black/55 text-white" : "border-neutral-700 bg-black/40 text-neutral-500"
                }`}
              >
                {open ? i + 1 : "🔒"}
              </button>
            );
          })}
          <span className="ml-1 self-center rounded-md bg-black/55 px-2 py-1 text-[10px] font-bold text-neutral-100">{SECTORS[s.cur].name[L]}</span>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center gap-1">
          {toasts.map((t) => (
            <div key={t.id} className="rounded-full border border-orange-400/60 bg-black/85 px-4 py-1.5 text-xs font-bold text-orange-200">
              {t.text}
            </div>
          ))}
        </div>
      </div>

      <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-neutral-950">
        <Panel store={store} T={T} L={L} sfx={sfx} onSave={save} />
      </section>

      {welcome && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 px-6">
          <div className="w-full max-w-xs rounded-2xl border border-orange-400/50 bg-neutral-900 p-5 text-center">
            <p className="text-xl font-black text-orange-300">{T.welcome}</p>
            <p className="mt-2 text-xs text-neutral-400">
              {T.away} {Math.floor(away / 60)}
              {T.hours} {away % 60}
              {T.mins}
            </p>
            <p className="mt-3 text-xs text-neutral-300">{T.earned}</p>
            <div className="mt-2 space-y-1">
              {RES.filter((r) => welcome.gains[r] > 0).map((r) => (
                <p key={r} className="text-lg font-black text-orange-300">
                  {RES_ICON[r]} +{fmt(welcome.gains[r])}
                </p>
              ))}
            </div>
            <button type="button" onClick={() => setWelcome(null)} className="mt-4 w-full rounded-xl bg-orange-500 py-3 text-sm font-black text-black">
              {T.collect}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
