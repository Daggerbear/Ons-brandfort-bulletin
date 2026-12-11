// src/components/cafe/PlayerProfile.js
// The "Profile" tab inside Glitch Cafe: your player card, level, stats, shortcuts and settings.
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Press_Start_2P } from "next/font/google";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LangProvider";
import { levelFromXp } from "@/lib/xp";
import { useCosmetics, FALLBACK } from "@/lib/useCosmetics";
import AvatarFrame from "@/components/cosmetics/AvatarFrame";
import { useCafeStats, tap } from "@/components/cafe/CafeShell";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const GAME_NAMES = {
  battleship: "Battleship",
  chess: "Chess",
  checkers: "Checkers",
  sudoku: "Sudoku",
  "riddle-rush": "Riddle Rush",
  "block-rush": "Block Rush",
  "whack-a-mole": "Whack-a-Mole",
  snake: "Snake",
  "brick-breaker": "Brick Breaker",
  "merge-rush": "Merge Rush",
};

const text = {
  af: {
    level: "VLAK",
    totalXp: "TOTALE XP",
    bb: "BB",
    toNext: "XP tot vlak",
    favourite: "Gunsteling",
    customise: "Pasmaak",
    customiseSub: "Rame, temas en titels",
    grid: "Die Grid",
    gridSub: "Bou Brandfort saam",
    hunter: "Hunter",
    hunterSub: "Sendings en beloning",
    hunterJoin: "Word 'n Hunter",
    ranks: "Ranglys",
    ranksSub: "Wie is bo hierdie maand?",
    streak: "VLAMMETJIE",
    streakDays: "dae op 'n ry",
    streakDay: "dag",
    streakSub: "Hou aan, kom more terug!",
    best: "Beste",
    trophies: "PRESTASIES",
    locked: "Nog gesluit",
    settings: "INSTELLINGS",
    language: "Taal",
    languageValue: "Afrikaans",
    bulletin: "Wysig profiel",
    bulletinSub: "Naam, bio en WhatsApp",
    signOut: "Teken uit",
    wait: "Wag...",
    noName: "Speler",
  },
  en: {
    level: "LEVEL",
    totalXp: "TOTAL XP",
    bb: "BB",
    toNext: "XP to level",
    favourite: "Favourite",
    customise: "Customise",
    customiseSub: "Frames, themes and titles",
    grid: "The Grid",
    gridSub: "Build Brandfort together",
    hunter: "Hunter",
    hunterSub: "Missions and rewards",
    hunterJoin: "Become a Hunter",
    ranks: "Leaderboard",
    ranksSub: "Who is top this month?",
    streak: "YOUR STREAK",
    streakDays: "days in a row",
    streakDay: "day",
    streakSub: "Keep it going, come back tomorrow!",
    best: "Best",
    trophies: "ACHIEVEMENTS",
    locked: "Still locked",
    settings: "SETTINGS",
    language: "Language",
    languageValue: "English",
    bulletin: "Edit profile",
    bulletinSub: "Name, bio and WhatsApp",
    signOut: "Sign out",
    wait: "Please wait...",
    noName: "Player",
  },
};

function LevelBadge({ level, accent }) {
  return (
    <svg viewBox="0 0 220 100" width="220" height="100" style={{ filter: `drop-shadow(0 0 14px ${accent}99)` }} aria-hidden="true">
      <defs>
        <linearGradient id="cafe-wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={accent} />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <g fill="url(#cafe-wing)" opacity=".9">
        <path d="M90 46 L10 16 L32 44 L4 52 L36 64 L20 84 L90 66 Z" />
        <path d="M130 46 L210 16 L188 44 L216 52 L184 64 L200 84 L130 66 Z" />
      </g>
      <polygon points="110,4 142,22 142,62 110,80 78,62 78,22" fill="#0b0614" stroke={accent} strokeWidth="3" />
      <text x="110" y="34" textAnchor="middle" fontSize="9" fontWeight="800" letterSpacing="2" fill={accent}>LV</text>
      <text x="110" y="64" textAnchor="middle" fontSize="30" fontWeight="900" fill="#fff">{level}</text>
    </svg>
  );
}

function Medal({ icon, got, accent, selected, onClick, label }) {
  const hex = "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)";
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className="flex flex-col items-center gap-1.5 transition active:scale-95">
      <span
        className="relative block"
        style={{ width: 62, height: 70, clipPath: hex, background: got ? `linear-gradient(160deg, ${accent}, #a855f7)` : "#334155", filter: got ? `drop-shadow(0 0 8px ${accent})` : "none", outline: selected ? "2px solid #fff" : "none" }}
      >
        <span className="absolute flex items-center justify-center text-2xl" style={{ inset: 2, clipPath: hex, background: "#0b0614", opacity: got ? 1 : 0.7 }}>
          {got ? icon : "🔒"}
        </span>
      </span>
      <span className="line-clamp-2 text-center text-[10px] font-bold leading-tight" style={{ color: got ? "#fff" : "#64748b" }}>{label}</span>
    </button>
  );
}

function Tile({ href, icon, label, sub, color }) {
  return (
    <Link
      href={href}
      onClick={tap}
      className="flex flex-col gap-1 rounded-2xl p-3.5 transition active:scale-[0.97]"
      style={{
        border: `1.5px solid ${color}88`,
        background: `radial-gradient(circle at 20% 0%, ${color}33, transparent 65%), linear-gradient(180deg, #14092c, #0b0614)`,
        boxShadow: `0 0 16px ${color}22`,
      }}
    >
      <span className="text-2xl">{icon}</span>
      <span className="text-sm font-extrabold leading-tight" style={{ color }}>{label}</span>
      <span className="text-[11px] leading-tight text-neutral-400">{sub}</span>
    </Link>
  );
}

function Row({ icon, label, sub, value, onClick, href, danger, disabled }) {
  const cls = `flex w-full items-center gap-3 px-4 py-3.5 text-left transition active:bg-white/5 ${danger ? "text-red-300" : "text-white"}`;
  const body = (
    <>
      <span className="text-xl">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold leading-tight">{label}</span>
        {sub && <span className="block text-[11px] leading-tight text-neutral-400">{sub}</span>}
      </span>
      {value && <span className="text-xs font-bold text-cyan-300">{value}</span>}
      <span className="text-neutral-600">›</span>
    </>
  );
  return href ? (
    <Link href={href} onClick={tap} className={cls}>{body}</Link>
  ) : (
    <button type="button" onClick={() => { tap(); onClick && onClick(); }} disabled={disabled} className={`${cls} disabled:opacity-50`}>{body}</button>
  );
}

export default function PlayerProfile() {
  const { user, signOut, busy } = useAuth();
  const { lang, toggleLang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const t = text[L];
  const { xp, bb, profile, isHunter, gamerName, streak, best, tick } = useCafeStats();
  const { equipped } = useCosmetics();

  const meta = user?.user_metadata || {};
  const photo = meta.avatar_url || meta.picture || "";
  const name = gamerName || profile?.display_name || meta.given_name || meta.full_name || meta.name || t.noName;
  const th = { ...FALLBACK.theme, ...(equipped.theme?.data || {}) };
  const { level, into, span, progress } = levelFromXp(xp);
  const pct = Math.max(3, Math.round(progress * 100));

  const titleItem = equipped.title;
  const titleText = titleItem ? (L === "af" ? titleItem.name_af : titleItem.name_en) : "";
  const badge = equipped.badge?.data?.emoji;
  const fav = profile?.favourite_game;
  const favName = fav ? GAME_NAMES[fav] || fav : "";

  // achievements: the list, plus which ones this player has unlocked
  const [defs, setDefs] = useState(null);
  const [mine, setMine] = useState(() => new Set());
  const [sel, setSel] = useState(null);
  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      supabase.from("achievement_defs").select("*").order("sort"),
      supabase.from("user_achievements").select("key"),
    ]).then(([d, m]) => {
      if (!active) return;
      setDefs(d.error ? [] : d.data || []);
      setMine(new Set((m.data || []).map((r) => r.key)));
    });
    return () => {
      active = false;
    };
  }, [user?.id, tick]);
  const selDef = (defs || []).find((d) => d.key === sel);
  const gotCount = (defs || []).filter((d) => mine.has(d.key)).length;

  const stat = { flex: 1, borderRadius: 14, border: "1px solid rgba(255,255,255,.14)", background: "rgba(0,0,0,.35)", padding: "10px 6px", textAlign: "center" };

  return (
    <main className="mx-auto max-w-md px-4 pb-28 pt-4">
      {/* player card */}
      <section
        className="relative overflow-hidden rounded-3xl px-4 pb-5 pt-7 text-center"
        style={{
          border: `1px solid ${th.accent}66`,
          background: `linear-gradient(160deg, ${th.from}, ${th.via} 55%, ${th.to})`,
          boxShadow: `0 0 30px ${th.accent}33`,
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: 0.18,
            backgroundImage: `linear-gradient(${th.accent} 1px, transparent 1px), linear-gradient(90deg, ${th.accent} 1px, transparent 1px)`,
            backgroundSize: "28px 28px",
            maskImage: "linear-gradient(180deg, #000, transparent 85%)",
            WebkitMaskImage: "linear-gradient(180deg, #000, transparent 85%)",
          }}
        />
        <div className="relative">
          <div className="flex justify-center" style={{ paddingTop: equipped.frame?.data?.crown ? 14 : 0 }}>
            <AvatarFrame size={124} photo={photo} name={name} frame={equipped.frame?.data} avatar={equipped.avatar?.data} effect={equipped.effect?.data} />
          </div>
          <h1 className="mt-3 text-2xl font-black leading-tight">
            {name} {badge && <span>{badge}</span>}
          </h1>
          {titleText && <p className="mt-1 text-sm font-bold tracking-wide" style={{ color: th.accent }}>{titleText}</p>}
          {profile?.bio && <p className="mx-auto mt-2 max-w-xs text-[13px] leading-snug text-white/75">{profile.bio}</p>}
          {favName && <p className="mt-2 text-[11px] text-white/60">🎮 {t.favourite}: {favName}</p>}
        </div>
      </section>

      {/* level */}
      <section className="mt-4 rounded-3xl border border-white/10 bg-black/30 px-4 pb-4 pt-3 text-center">
        <div className="flex justify-center"><LevelBadge level={level} accent={th.accent} /></div>
        <div className="mt-1 h-3 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${th.accent}, #a855f7, #ec4899)`, boxShadow: `0 0 12px ${th.accent}`, transition: "width .8s ease" }} />
        </div>
        <p className="mt-1.5 text-[11px] text-white/60">{into} / {span} {t.toNext} {level + 1}</p>
        <div className="mt-3 flex gap-2">
          <div style={stat}>
            <div className={`${pixel.className} text-[7px]`} style={{ color: th.accent }}>{t.level}</div>
            <div className="mt-1 text-xl font-black">{level}</div>
          </div>
          <div style={stat}>
            <div className={`${pixel.className} text-[7px]`} style={{ color: th.accent }}>{t.totalXp}</div>
            <div className="mt-1 text-xl font-black tabular-nums">{xp}</div>
          </div>
          <div style={stat}>
            <div className={`${pixel.className} text-[7px] text-yellow-300`}>{t.bb}</div>
            <div className="mt-1 text-xl font-black tabular-nums text-yellow-300">{bb ?? "–"}</div>
          </div>
        </div>
      </section>

      {/* streak */}
      {streak != null && (
        <section
          className="mt-4 flex items-center gap-4 rounded-3xl px-5 py-4"
          style={{ border: "1.5px solid rgba(251,146,60,.6)", background: "radial-gradient(circle at 15% 50%, rgba(251,146,60,.35), transparent 60%), linear-gradient(135deg, #2a0f06, #0b0614)", boxShadow: "0 0 22px rgba(251,146,60,.2)" }}
        >
          <span className="text-5xl" style={{ filter: "drop-shadow(0 0 12px rgba(251,146,60,.9))" }}>🔥</span>
          <div className="min-w-0 flex-1">
            <p className={`${pixel.className} text-[8px] text-orange-300`}>{t.streak}</p>
            <p className="mt-1 text-3xl font-black leading-none tabular-nums">
              {streak} <span className="text-sm font-bold text-white/70">{streak === 1 ? t.streakDay : t.streakDays}</span>
            </p>
            <p className="mt-1 text-[11px] text-white/60">{t.streakSub}</p>
          </div>
          {best != null && (
            <div className="text-right">
              <p className="text-[10px] text-white/50">{t.best}</p>
              <p className="text-lg font-black text-orange-300 tabular-nums">{best}</p>
            </div>
          )}
        </section>
      )}

      {/* achievements */}
      {defs && defs.length > 0 && (
        <section className="mt-4 rounded-3xl border border-white/10 bg-black/30 px-4 pb-4 pt-4">
          <div className="flex items-center justify-between">
            <p className={`${pixel.className} text-[9px] text-fuchsia-300`}>{t.trophies}</p>
            <p className="text-xs font-black text-cyan-300 tabular-nums">{gotCount} / {defs.length}</p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full" style={{ width: `${Math.round((gotCount / defs.length) * 100)}%`, background: `linear-gradient(90deg, ${th.accent}, #a855f7)`, transition: "width .8s ease" }} />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4">
            {defs.map((d) => (
              <Medal
                key={d.key}
                icon={d.icon}
                got={mine.has(d.key)}
                accent={th.accent}
                selected={sel === d.key}
                label={L === "af" ? d.name_af : d.name_en}
                onClick={() => {
                  tap();
                  setSel(sel === d.key ? null : d.key);
                }}
              />
            ))}
          </div>
          {selDef && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 text-center">
              <p className="text-sm font-extrabold">{L === "af" ? selDef.name_af : selDef.name_en}</p>
              <p className="mt-0.5 text-xs text-white/70">{L === "af" ? selDef.desc_af : selDef.desc_en}</p>
              {!mine.has(selDef.key) && <p className="mt-1 text-[10px] text-slate-500">{t.locked}</p>}
            </div>
          )}
        </section>
      )}

      {/* shortcuts */}
      <section className="mt-4 grid grid-cols-2 gap-3">
        <Tile href="/games/shop" icon="✨" label={t.customise} sub={t.customiseSub} color={th.accent} />
        <Tile href="/games/grid" icon="🌐" label={t.grid} sub={t.gridSub} color="#22d3ee" />
        <Tile href="/games/hunter" icon="🎯" label={t.hunter} sub={isHunter ? t.hunterSub : t.hunterJoin} color="#f472b6" />
        <Tile href="/games/leaderboard" icon="🏆" label={t.ranks} sub={t.ranksSub} color="#fbbf24" />
      </section>

      {/* settings */}
      <p className={`${pixel.className} mb-2 mt-7 text-[9px] text-fuchsia-300`}>{t.settings}</p>
      <section className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-black/30">
        <Row icon="🌍" label={t.language} value={t.languageValue} onClick={toggleLang} />
        <Row icon="✏️" label={t.bulletin} sub={t.bulletinSub} href="/profile" />
        <Row icon="🚪" label={busy ? t.wait : t.signOut} onClick={signOut} disabled={busy} danger />
      </section>
    </main>
  );
}
