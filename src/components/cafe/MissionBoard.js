// src/components/cafe/MissionBoard.js
// Daily and weekly Hunter missions, in the Glitch Cafe look. Same data as QuestList (my_quests, hunter_inventory).
"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Press_Start_2P } from "next/font/google";
import { supabase } from "@/lib/supabase";
import { useLang } from "@/components/LangProvider";
import { tap } from "@/components/cafe/CafeShell";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const text = {
  af: {
    daily: "DAAGLIKSE MISSIES",
    weekly: "WEEKLIKSE MISSIES",
    dailyNote: "Herstel middernag (SA tyd)",
    weeklyNote: "Herstel Maandag",
    bonus: "Voltooi al die daaglikse missies vir 'n bonus: +15 BB",
    bonusDone: "Bonus gekry: +15 BB",
    wallet: "BULLETIN BUCKS",
    walletNote: "Verdien BB met missies en spandeer dit in die Glitch Cafe-winkel.",
    shop: "Maak die winkel oop",
    none: "Geen missies nou nie. Kyk gou weer.",
    done: "KLAAR",
  },
  en: {
    daily: "DAILY MISSIONS",
    weekly: "WEEKLY MISSIONS",
    dailyNote: "Resets at midnight (SA time)",
    weeklyNote: "Resets on Monday",
    bonus: "Clear all daily missions for a bonus: +15 BB",
    bonusDone: "Bonus earned: +15 BB",
    wallet: "BULLETIN BUCKS",
    walletNote: "Earn BB with missions and spend it in the Glitch Cafe shop.",
    shop: "Open the shop",
    none: "No missions right now. Check back soon.",
    done: "DONE",
  },
};

const ICONS = {
  checkin: "📍",
  play: "🕹️",
  listen: "📻",
  explore: "🧭",
  learn: "🧠",
  social: "💬",
  help: "🤝",
  challenge: "🔥",
  weekly: "⭐",
};

function progressOf(q) {
  const count = q.o_unit === "count";
  const target = count ? q.o_target : Math.max(1, Math.round(q.o_target / 60));
  const current = count ? q.o_seconds : Math.floor(q.o_seconds / 60);
  const shown = q.o_done ? target : Math.min(current, target);
  const pct = q.o_done ? 100 : Math.min(100, Math.round((q.o_seconds / q.o_target) * 100));
  return { shown, target, pct, suffix: count ? "" : " min" };
}

function Mission({ q, L, t }) {
  const p = progressOf(q);
  const label = (L === "af" ? q.o_title_af : q.o_title_en) || q.o_title_en || q.o_quest_id;
  return (
    <div
      className="rounded-2xl p-3"
      style={{
        border: q.o_done ? "1.5px solid rgba(74,222,128,.55)" : "1px solid rgba(34,211,238,.28)",
        background: q.o_done ? "linear-gradient(135deg, rgba(34,197,94,.16), rgba(11,6,24,.9))" : "linear-gradient(135deg, rgba(34,211,238,.08), rgba(11,6,24,.9))",
        boxShadow: q.o_done ? "0 0 16px rgba(74,222,128,.15)" : "none",
      }}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl" style={{ opacity: q.o_done ? 0.7 : 1 }}>{ICONS[q.o_category] || "⭐"}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-snug">{label}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/50">
            <div
              className="h-full rounded-full"
              style={{ width: `${p.pct}%`, background: q.o_done ? "#4ade80" : "linear-gradient(90deg,#22d3ee,#a855f7)", transition: "width .6s ease" }}
            />
          </div>
          <p className="mt-1 text-[10px] tabular-nums text-neutral-400">
            {p.shown} / {p.target}
            {p.suffix}
          </p>
        </div>
        <div className="flex flex-shrink-0 flex-col items-end gap-1">
          {q.o_done && <span className={`${pixel.className} text-[7px] text-green-300`}>✓ {t.done}</span>}
          {q.o_xp > 0 && <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-[10px] font-black text-cyan-300">{q.o_xp} XP</span>}
          {q.o_loot_amount > 0 && <span className="rounded-full bg-yellow-300/15 px-2 py-0.5 text-[10px] font-black text-yellow-300">{q.o_loot_amount} BB</span>}
        </div>
      </div>
    </div>
  );
}

export default function MissionBoard() {
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const t = text[L];
  const [rows, setRows] = useState(null);
  const [bb, setBb] = useState(0);

  const load = useCallback(async () => {
    const [q, i] = await Promise.all([supabase.rpc("my_quests"), supabase.from("hunter_inventory").select("item, qty")]);
    setRows(q.error ? [] : q.data || []);
    if (!i.error) setBb((i.data || []).find((r) => r.item === "bb")?.qty ?? 0);
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  if (!rows) return <div className="mt-5 h-40 animate-pulse rounded-2xl bg-white/5" />;
  if (rows.length === 0) return <p className="mt-5 text-center text-sm text-neutral-400">{t.none}</p>;

  const groups = [
    { key: "daily", title: t.daily, note: t.dailyNote },
    { key: "weekly", title: t.weekly, note: t.weeklyNote },
  ];

  return (
    <div>
      {groups.map((g) => {
        const list = rows.filter((r) => r.o_period === g.key);
        if (list.length === 0) return null;
        const doneCount = list.filter((r) => r.o_done).length;
        const all = doneCount === list.length;
        return (
          <section key={g.key} className="mt-6">
            <div className="flex items-end justify-between gap-2">
              <p className={`${pixel.className} text-[9px] leading-relaxed text-cyan-300`}>
                {g.title} <span className="text-white">{doneCount}/{list.length}</span>
              </p>
              <p className="text-right text-[10px] text-neutral-500">{g.note}</p>
            </div>
            <div className="mt-2 space-y-2.5">
              {list.map((q) => (
                <Mission key={q.o_quest_id} q={q} L={L} t={t} />
              ))}
            </div>
            {g.key === "daily" && (
              <div
                className="mt-3 rounded-xl px-3 py-2 text-[11px] font-bold"
                style={{
                  border: all ? "1.5px solid rgba(253,224,71,.7)" : "1px solid rgba(253,224,71,.3)",
                  background: all ? "rgba(253,224,71,.16)" : "rgba(253,224,71,.06)",
                  color: "#fde68a",
                }}
              >
                🎁 {all ? t.bonusDone : t.bonus}
              </div>
            )}
          </section>
        );
      })}

      <div className="mt-6 rounded-2xl border border-yellow-300/40 bg-yellow-300/5 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className={`${pixel.className} text-[9px] text-yellow-300`}>{t.wallet}</p>
          <p className="text-2xl font-black tabular-nums text-yellow-300">🪙 {bb}</p>
        </div>
        <p className="mt-1 text-[11px] text-neutral-400">{t.walletNote}</p>
        <Link href="/games/shop" onClick={tap} className="mt-3 block rounded-xl border border-yellow-300/50 bg-yellow-300/10 py-2.5 text-center text-sm font-black text-yellow-200 transition active:scale-[0.98]">
          🛍️ {t.shop}
        </Link>
      </div>
    </div>
  );
}
