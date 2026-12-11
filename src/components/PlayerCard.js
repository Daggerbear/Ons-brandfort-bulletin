// src/components/PlayerCard.js
// The Hunter card at the top of Glitch Cafe: today's missions and the way into the Grid.
// Avatar, level, XP and BB now live in the Glitch Cafe HUD (CafeShell), so they are not repeated here.
"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useHunter } from "@/lib/useHunter";
import { HUNTERS_ENABLED } from "@/lib/features";

const text = {
  af: {
    level: "VLAK",
    xpTo: "XP tot vlak",
    today: "VANDAG SE MISSIES",
    allDone: "Alles klaar vir vandag! 🎉",
    questsLink: "Alles",
    grid: "MAAK DIE GRID OOP",
    gridSub: "Loop deur die dorp, boer en bou Brandfort",
    joinTitle: "Word 'n Hunter",
    joinBody: "Speel, verdien XP en Bulletin Bucks, en klim vlakke.",
    signIn: "Teken in met Google",
    wait: "Wag...",
    become: "Word 'n Hunter",
    hello: "Hallo",
  },
  en: {
    level: "LEVEL",
    xpTo: "XP to level",
    today: "TODAY'S MISSIONS",
    allDone: "All done for today! 🎉",
    questsLink: "All",
    grid: "OPEN THE GRID",
    gridSub: "Walk the town, farm and build Brandfort",
    joinTitle: "Become a Hunter",
    joinBody: "Play, earn XP and Bulletin Bucks, and level up.",
    signIn: "Sign in with Google",
    wait: "Please wait...",
    become: "Become a Hunter",
    hello: "Hello",
  },
};

const ICONS = { checkin: "📍", play: "🕹️", listen: "📻", explore: "🧭", learn: "🧠", social: "💬", help: "🤝", challenge: "🔥", weekly: "⭐" };

function pctOf(q) {
  if (q.o_done) return 100;
  return Math.min(100, Math.round(((q.o_seconds || 0) / (q.o_target || 1)) * 100));
}

// A small ring that fills as a mission progresses
function Ring({ pct, done, icon }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative flex h-11 w-11 flex-shrink-0 items-center justify-center">
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
        <circle
          cx="20" cy="20" r={r} fill="none" strokeWidth="3" strokeLinecap="round"
          stroke={done ? "#4ade80" : "#22d3ee"}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          style={{ transition: "stroke-dashoffset .6s ease", filter: `drop-shadow(0 0 3px ${done ? "#4ade80" : "#22d3ee"})` }}
        />
      </svg>
      <span className="text-base">{done ? "✅" : icon}</span>
    </span>
  );
}

export default function PlayerCard({ lang = "af" }) {
  const t = text[lang] || text.af;
  const { user, loading, busy, signInWithGoogle } = useAuth();
  const { hunter, loading: hunterLoading } = useHunter();
  const isHunter = HUNTERS_ENABLED && !!hunter;
  const userId = user?.id;

  const [quests, setQuests] = useState(null);

  const load = useCallback(async () => {
    const q = await supabase.rpc("my_quests");
    if (!q.error) setQuests(q.data || []);
  }, []);

  useEffect(() => {
    if (!userId || !isHunter) return;
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60000);
    return () => clearInterval(id);
  }, [userId, isHunter, load]);

  const shell = "relative mb-5 overflow-hidden rounded-3xl border border-cyan-400/30 bg-gradient-to-br from-[#150a2e] via-[#0d0a24] to-[#06101f] p-4 shadow-[0_0_30px_rgba(34,211,238,0.12)]";

  if (loading || (user && HUNTERS_ENABLED && hunterLoading)) {
    return <div className="mb-5 h-32 animate-pulse rounded-3xl bg-white/5" />;
  }

  // not signed in, or signed in but not a Hunter yet
  if (!user || !isHunter) {
    return (
      <section className={shell}>
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-600/40 to-cyan-500/40 text-4xl" style={{ animation: "gc-float 3s ease-in-out infinite" }}>
            🎯
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-black text-white">{t.joinTitle}</p>
            <p className="mt-0.5 text-xs leading-snug text-neutral-300">{t.joinBody}</p>
          </div>
        </div>
        {!user ? (
          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={busy}
            className="mt-3 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3 text-sm font-black text-black shadow-[0_0_20px_rgba(34,211,238,0.4)] transition active:scale-[0.98] disabled:opacity-50"
          >
            {busy ? t.wait : t.signIn}
          </button>
        ) : HUNTERS_ENABLED ? (
          <Link href="/games/hunter" className="mt-3 block w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3 text-center text-sm font-black text-black shadow-[0_0_20px_rgba(34,211,238,0.4)] transition active:scale-[0.98]">
            {t.become}
          </Link>
        ) : null}
      </section>
    );
  }

  const daily = (quests || []).filter((q) => q.o_period === "daily");
  const doneCount = daily.filter((q) => q.o_done).length;
  const open = daily.filter((q) => !q.o_done).slice(0, 4);
  const label = (q) => (lang === "af" ? q.o_title_af : q.o_title_en) || q.o_title_en || q.o_quest_id;

  return (
    <section className={shell}>
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-fuchsia-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-cyan-400/15 blur-3xl" />

      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold tracking-[0.2em] text-cyan-300">
            {t.today} <span className="tabular-nums text-white">{quests ? `${doneCount}/${daily.length}` : ""}</span>
          </p>
          <Link href="/games/hunter" className="text-[11px] font-semibold text-fuchsia-300">
            {t.questsLink} ›
          </Link>
        </div>
        {quests && daily.length > 0 && open.length === 0 ? (
          <p className="mt-2 rounded-xl border border-green-400/30 bg-green-400/10 px-3 py-2 text-xs font-semibold text-green-300">{t.allDone}</p>
        ) : (
          <div className="scrollbar-hide -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
            {(quests === null ? [null, null, null] : open).map((q, idx) =>
              q ? (
                <Link key={q.o_quest_id} href="/games/hunter" className="flex w-44 flex-shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-black/30 p-2 transition active:scale-[0.97]">
                  <Ring pct={pctOf(q)} done={q.o_done} icon={ICONS[q.o_category] || "⭐"} />
                  <span className="min-w-0">
                    <span className="line-clamp-2 block text-[11px] font-semibold leading-tight text-neutral-100">{label(q)}</span>
                    <span className="mt-0.5 block text-[10px] font-bold text-cyan-300">+{q.o_loot_amount > 0 ? `${q.o_loot_amount} BB` : `${q.o_xp} XP`}</span>
                  </span>
                </Link>
              ) : (
                <div key={idx} className="h-[60px] w-44 flex-shrink-0 animate-pulse rounded-xl bg-white/5" />
              )
            )}
          </div>
        )}
      </div>

      <Link
        href="/games/grid"
        className="relative mt-3 flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-3 text-black shadow-[0_0_26px_rgba(34,211,238,0.45)] transition active:scale-[0.98]"
      >
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-black/80 text-xl shadow-[0_0_12px_rgba(0,0,0,.4)]">🌐</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-black tracking-[0.12em]">{t.grid}</span>
          <span className="block text-[11px] font-semibold opacity-75">{t.gridSub}</span>
        </span>
        <span className="text-2xl font-black">›</span>
      </Link>
    </section>
  );
}
