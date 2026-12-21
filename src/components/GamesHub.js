// src/components/GamesHub.js
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Press_Start_2P } from "next/font/google";
import SafeImage from "@/components/SafeImage";
import GamesCarousel from "@/components/GamesCarousel";
import PlayerCard from "@/components/PlayerCard";
import { useLang } from "@/components/LangProvider";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const games = [
  { name: "Battleship", icon: "🚢", desc: { en: "Real-time vs a friend.", af: "Regstreeks teen 'n vriend." }, href: "/games/battleship", color: "cyan", group: "duel", badge: { en: "2P", af: "2 SP" } },
  { name: "Chess", icon: "♟️", desc: { en: "Classic 1v1, real-time.", af: "Klassieke 1v1, regstreeks." }, href: "/games/chess", color: "green", group: "duel", badge: { en: "2P", af: "2 SP" } },
  { name: "Checkers", icon: "🔴", desc: { en: "Classic 1v1, real-time.", af: "Klassieke 1v1, regstreeks." }, href: "/games/checkers", color: "red", group: "duel", badge: { en: "2P", af: "2 SP" } },
  { name: "Sudoku", icon: "🔢", desc: { en: "3 difficulty levels.", af: "3 moeilikheidsvlakke." }, href: "/games/sudoku", color: "purple", group: "puzzle" },
  { name: "Riddle Rush", icon: "🧩", desc: { en: "Daily riddle, 3 tries.", af: "Daaglikse raaisel, 3 pogings." }, href: "/games/riddle-rush", color: "pink", group: "puzzle", badge: { en: "DAILY", af: "DAAGLIKS" } },
  { name: "Merge Rush", icon: "👑", desc: { en: "Drop, merge and climb to the crown.", af: "Los val, smelt saam en klim tot by die kroon." }, href: "/games/merge-rush", color: "cyan", group: "puzzle" },
  { name: "Glitch Guard", icon: "🛡️", desc: { en: "Tower defence. Hold the line for months.", af: "Torinkverdediging. Hou die linie vir maande." }, href: "/games/glitch-guard", color: "cyan", group: "puzzle", badge: { en: "NEW", af: "NUUT" } },
  { name: "Block Rush", icon: "🧱", desc: { en: "Falling block puzzle.", af: "Val-blok-raaisel." }, href: "/games/block-rush", color: "cyan", group: "arcade" },
  { name: "Whack-a-Mole", icon: "🔨", desc: { en: "Tap the mole, beat the clock.", af: "Tik die mol, klop die horlosie." }, href: "/games/whack-a-mole", color: "purple", group: "arcade" },
  { name: "Snake", icon: "🐍", desc: { en: "Classic snake, swipe controls.", af: "Klassieke slang, beheer met swiep." }, href: "/games/snake", color: "green", group: "arcade" },
  { name: "Brick Breaker", icon: "💥", desc: { en: "Drag paddle, break bricks.", af: "Sleep die peddel, breek die stene." }, href: "/games/brick-breaker", color: "pink", group: "arcade" },
  { name: "Idle Empire", icon: "🏜️", desc: { en: "Rebuild the Ashlands, even while away.", af: "Bou die Asvlakte op, selfs as jy weg is." }, href: "/games/idle-empire", color: "amber", group: "collect", badge: { en: "NEW", af: "NUUT" } },
  { name: "Hue Hoard", icon: "🎨", desc: { en: "Mix colours, fill your gallery.", af: "Meng kleure, vul jou galery." }, href: "/games/hue-hoard", color: "pink", group: "collect", badge: { en: "NEW", af: "NUUT" } },
  { name: "Merge & Collect", icon: "✨", desc: { en: "Merge items, complete the book.", af: "Voeg items saam, voltooi die boek." }, href: "/games/merge-collect", color: "cyan", group: "collect", badge: { en: "NEW", af: "NUUT" } },
];

const groups = [
  { key: "duel", icon: "⚔️", title: { en: "VS A FRIEND", af: "TEEN 'N VRIEND" }, sub: { en: "real-time 1v1", af: "regstreeks 1v1" } },
  { key: "puzzle", icon: "🧠", title: { en: "PUZZLES", af: "RAAISELS" }, sub: { en: "take your time", af: "vat jou tyd" } },
  { key: "arcade", icon: "🕹️", title: { en: "ARCADE", af: "ARCADE" }, sub: { en: "quick reflexes", af: "vinnige reflekse" } },
  { key: "collect", icon: "💎", title: { en: "COLLECT", af: "VERSAMEL" }, sub: { en: "one more upgrade", af: "net nog een opgradering" } },
];

// colour = the glow of the card
const palette = {
  cyan: { c: "#22d3ee", rgb: "34,211,238" },
  purple: { c: "#c084fc", rgb: "192,132,252" },
  pink: { c: "#f472b6", rgb: "244,114,182" },
  green: { c: "#4ade80", rgb: "74,222,128" },
  red: { c: "#f87171", rgb: "248,113,113" },
  amber: { c: "#fbbf24", rgb: "251,191,36" },
};

const RECENT_KEY = "gc_recent";

const titleNode = (
  <h1 className={`${pixel.className} gc-glitch text-center text-3xl leading-snug text-white`}>
    GLITCH
    <br />
    CAFE
  </h1>
);

// Sunset over the town: sun, skyline, windmills and a moving grid floor
function Skyline() {
  const towers = [
    [0, 62, 26], [26, 44, 22], [48, 70, 18], [66, 36, 24], [90, 58, 20], [110, 80, 16],
    [250, 76, 18], [268, 50, 24], [292, 66, 20], [312, 40, 26], [338, 60, 22], [360, 74, 20],
  ];
  return (
    <svg viewBox="0 0 380 130" preserveAspectRatio="xMidYMax meet" className="absolute inset-x-0 bottom-0 h-full w-full">
      <defs>
        <linearGradient id="gc-bld" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1252" />
          <stop offset="1" stopColor="#0b0614" />
        </linearGradient>
      </defs>
      {towers.map(([x, h, w], i) => (
        <g key={i}>
          <rect x={x} y={130 - h} width={w} height={h} fill="url(#gc-bld)" />
          <rect x={x} y={130 - h} width={w} height="1.5" fill="#22d3ee" opacity=".7" />
          {Array.from({ length: Math.floor(h / 12) }).map((_, r) => (
            <rect
              key={r}
              x={x + 4 + ((r * 7 + i * 3) % Math.max(4, w - 9))}
              y={130 - h + 8 + r * 11}
              width="3"
              height="3"
              fill={r % 3 === 0 ? "#f472b6" : "#fde68a"}
              style={{ animation: `gc-twinkle ${2 + ((r + i) % 4)}s ease-in-out ${(r * 0.37) % 2}s infinite` }}
            />
          ))}
        </g>
      ))}
      {/* two windmills */}
      {[[160, 96], [214, 104]].map(([x, y], i) => (
        <g key={i}>
          <polygon points={`${x - 5},130 ${x + 5},130 ${x + 3},${y} ${x - 3},${y}`} fill="#1a0b38" stroke="#a855f7" strokeWidth=".8" />
          <g style={{ transformOrigin: `${x}px ${y}px`, animation: `gc-spin ${i ? 7 : 9}s linear infinite` }}>
            {[0, 90, 180, 270].map((a) => (
              <rect key={a} x={x - 1} y={y - 24} width="2" height="24" fill="#f0abfc" transform={`rotate(${a} ${x} ${y})`} opacity=".9" />
            ))}
          </g>
          <circle cx={x} cy={y} r="2.2" fill="#22d3ee" />
        </g>
      ))}
      <rect x="0" y="126" width="380" height="4" fill="#0b0614" />
    </svg>
  );
}

function Hero({ heroUrl, logoUrl, t }) {
  return (
    <header className="relative -mx-5 -mt-8 mb-5 h-[310px] overflow-hidden">
      {heroUrl && <SafeImage src={heroUrl} alt="" fill priority sizes="100vw" className="object-cover opacity-40" />}
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #0b0614 0%, #2a0f4d 38%, #7c1d6f 62%, #f97316 100%)", opacity: heroUrl ? 0.82 : 1 }} />
      {/* stars */}
      {Array.from({ length: 26 }).map((_, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 46}%`, width: i % 4 === 0 ? 3 : 2, height: i % 4 === 0 ? 3 : 2, animation: `gc-twinkle ${2 + (i % 5)}s ease-in-out ${(i % 7) * 0.4}s infinite` }}
        />
      ))}
      {/* striped sun */}
      <div
        className="absolute left-1/2 top-[118px] h-[140px] w-[140px] -translate-x-1/2 rounded-full"
        style={{
          background: "linear-gradient(180deg, #fde047 0%, #fb923c 45%, #ec4899 100%)",
          boxShadow: "0 0 60px rgba(236,72,153,.7)",
          WebkitMaskImage: "repeating-linear-gradient(180deg, #000 0 10px, transparent 10px 13px)",
          maskImage: "repeating-linear-gradient(180deg, #000 0 10px, transparent 10px 13px)",
          WebkitMaskPosition: "0 40%",
          opacity: 0.95,
        }}
      />
      {/* perspective grid floor */}
      <div className="absolute inset-x-0 bottom-0 h-24 overflow-hidden" style={{ perspective: "180px" }}>
        <div
          className="absolute -inset-x-1/2 bottom-0 h-[200%] origin-bottom"
          style={{
            transform: "rotateX(62deg)",
            backgroundImage: "linear-gradient(#22d3ee 1.5px, transparent 1.5px), linear-gradient(90deg, #22d3ee 1.5px, transparent 1.5px)",
            backgroundSize: "44px 44px",
            animation: "gc-grid 1.6s linear infinite",
            opacity: 0.55,
          }}
        />
      </div>
      <Skyline />
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0b0614] to-transparent" />
      {/* title */}
      <div className="absolute inset-x-0 top-8 px-5 text-center">
        {logoUrl ? (
          <SafeImage src={logoUrl} alt="Glitch Cafe" width={300} height={96} priority className="mx-auto max-h-24 w-auto object-contain mix-blend-screen [image-rendering:pixelated]" fallback={titleNode} />
        ) : (
          titleNode
        )}
        <p className={`${pixel.className} mt-3 text-[8px] tracking-wider text-cyan-200`} style={{ textShadow: "0 0 8px rgba(34,211,238,.9)" }}>
          {t.tagline}
        </p>
      </div>
    </header>
  );
}

function GridHero({ t }) {
  return (
    <Link href="/games/grid" className="group relative mb-6 block overflow-hidden rounded-3xl p-[2px] transition active:scale-[0.985]">
      <span className="absolute left-1/2 top-1/2 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2" style={{ background: "conic-gradient(from 0deg, #22d3ee, #a855f7, #ec4899, #22d3ee)", animation: "gc-spin 6s linear infinite" }} />
      <span className="relative block overflow-hidden rounded-[22px] bg-[#070a1c] p-4">
        <span className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(#22d3ee 1px, transparent 1px), linear-gradient(90deg, #22d3ee 1px, transparent 1px)", backgroundSize: "26px 26px", maskImage: "linear-gradient(90deg, transparent, #000)" , WebkitMaskImage: "linear-gradient(90deg, transparent, #000)" }} />
        <span className="relative flex items-center gap-4">
          <svg viewBox="0 0 100 80" className="h-20 w-24 flex-shrink-0" style={{ filter: "drop-shadow(0 0 10px rgba(34,211,238,.8))", animation: "gc-float 3.5s ease-in-out infinite" }}>
            {[[50, 62], [30, 52], [70, 52], [50, 42], [10, 42], [90, 42], [30, 32], [70, 32], [50, 22]].map(([x, y], i) => (
              <polygon key={i} points={`${x},${y - 10} ${x + 20},${y} ${x},${y + 10} ${x - 20},${y}`} fill="none" stroke={i % 3 === 0 ? "#f472b6" : "#22d3ee"} strokeWidth="1.3" opacity={0.5 + (i % 3) * 0.2} />
            ))}
            <g fill="#22d3ee">
              <path d="M50 14 L58 20 L58 34 L50 40 L42 34 L42 20 Z" opacity=".85" />
              <path d="M30 40 L36 44 L36 52 L30 56 L24 52 L24 44 Z" fill="#f472b6" opacity=".85" />
              <path d="M70 40 L76 44 L76 52 L70 56 L64 52 L64 44 Z" fill="#a855f7" opacity=".85" />
            </g>
          </svg>
          <span className="min-w-0 flex-1">
            <span className="block rounded bg-cyan-400/15 px-1.5 py-0.5 text-[9px] font-black tracking-[0.2em] text-cyan-300" style={{ width: "fit-content" }}>
              {t.gridTag}
            </span>
            <span className={`${pixel.className} mt-1.5 block text-[12px] leading-snug text-white`} style={{ textShadow: "0 0 10px rgba(34,211,238,.8)" }}>
              BRANDFORT GRID
            </span>
            <span className="mt-1.5 block text-xs leading-snug text-neutral-300">{t.gridSub}</span>
          </span>
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-fuchsia-500 text-lg font-black text-black shadow-[0_0_18px_rgba(34,211,238,.7)]">▶</span>
        </span>
      </span>
    </Link>
  );
}

export default function GamesHub({ heroUrl, logoUrl }) {
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"));
    } catch {}
  }, []);

  const remember = (href) => {
    try {
      const next = [href, ...recent.filter((h) => h !== href)].slice(0, 4);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {}
  };

  const t = {
    en: { tagline: "LOCAL GAME ROOM", count: (n) => `${n} GAMES • ALWAYS FREE`, soon: "MORE GAMES LOADING...", board: "LEADERBOARD", boardSub: "Who is top of Glitch Cafe this month?", cont: "JUMP BACK IN", gridTag: "THE TOWN GAME", gridSub: "Build Brandfort together. Spend your BB on the town." },
    af: { tagline: "PLAASLIKE SPELETJIEKAMER", count: (n) => `${n} SPELETJIES • ALTYD GRATIS`, soon: "MEER SPELETJIES KOM BINNEKORT...", board: "RANGLYS", boardSub: "Wie is hierdie maand bo in Glitch Cafe?", cont: "SPEEL WEER", gridTag: "DIE DORPSPELETJIE", gridSub: "Bou Brandfort saam. Spandeer jou BB op die dorp." },
  }[L];

  const recentGames = recent.map((h) => games.find((g) => g.href === h)).filter(Boolean);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b0614] text-white">
      <style>{`
        @keyframes gc-spin { to { transform: rotate(360deg); } }
        @keyframes gc-twinkle { 0%,100% { opacity: .25; } 50% { opacity: 1; } }
        @keyframes gc-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes gc-grid { from { background-position: 0 0; } to { background-position: 0 44px; } }
        @keyframes gc-glitch {
          0%, 92%, 100% { text-shadow: 3px 0 #f0abfc, -3px 0 #22d3ee, 0 4px 0 #000; transform: translate(0); }
          94% { text-shadow: -5px 0 #f0abfc, 5px 0 #22d3ee, 0 4px 0 #000; transform: translate(2px, -1px); }
          96% { text-shadow: 6px 0 #f0abfc, -6px 0 #22d3ee, 0 4px 0 #000; transform: translate(-3px, 1px); }
        }
        .gc-glitch { animation: gc-glitch 5s steps(1) infinite; }
        @keyframes gc-sheen { from { transform: translateX(-120%) skewX(-18deg); } to { transform: translateX(260%) skewX(-18deg); } }
        .gc-card::after { content: ""; position: absolute; inset: 0; width: 40%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.14), transparent); transform: translateX(-120%) skewX(-18deg); pointer-events: none; }
        .gc-card:active::after, .gc-card:hover::after { animation: gc-sheen .9s ease; }
        @media (prefers-reduced-motion: reduce) { .gc-glitch, .gc-card::after { animation: none !important; } }
      `}</style>

      {/* faint scanlines */}
      <div className="pointer-events-none fixed inset-0 z-20 opacity-[0.12]" style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.6) 0px, rgba(0,0,0,0.6) 1px, transparent 1px, transparent 3px)" }} />

      <div className="relative z-10 mx-auto max-w-md px-5 pb-28 pt-8">
        <Hero heroUrl={heroUrl} logoUrl={logoUrl} t={t} />

        <PlayerCard lang={L} />

        <GridHero t={t} />

        {recentGames.length > 0 && (
          <section className="mb-6">
            <p className={`${pixel.className} mb-2 text-[9px] text-fuchsia-300`}>▶ {t.cont}</p>
            <div className="scrollbar-hide -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {recentGames.map((g) => {
                const p = palette[g.color];
                return (
                  <Link
                    key={g.href}
                    href={g.href}
                    onClick={() => remember(g.href)}
                    className="flex flex-shrink-0 items-center gap-2 rounded-full border bg-black/50 py-1.5 pl-2 pr-4 transition active:scale-95"
                    style={{ borderColor: `rgba(${p.rgb},.6)`, boxShadow: `0 0 12px rgba(${p.rgb},.25)` }}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full text-lg" style={{ background: `rgba(${p.rgb},.2)` }}>{g.icon}</span>
                    <span className="text-xs font-bold" style={{ color: p.c }}>{g.name}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Leaderboard */}
        <Link
          href="/games/leaderboard"
          className="relative mb-5 flex items-center gap-3 overflow-hidden rounded-2xl border border-yellow-400/50 bg-gradient-to-r from-yellow-500/15 to-[#0b0614] p-3 shadow-[0_0_20px_rgba(251,191,36,0.15)] transition active:scale-[0.98]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-400/15 text-3xl" style={{ animation: "gc-float 3s ease-in-out infinite" }}>🏆</span>
          <span className="min-w-0 flex-1">
            <span className={`${pixel.className} block text-[10px] leading-snug text-yellow-300`}>{t.board}</span>
            <span className="mt-1 block text-[11px] leading-tight text-neutral-400">{t.boardSub}</span>
          </span>
          <span className={`${pixel.className} text-sm text-yellow-300`}>▶</span>
        </Link>

        <GamesCarousel />

        <div className="mt-6 text-center">
          <span className={`${pixel.className} inline-block rounded-md border border-fuchsia-400/60 bg-black/60 px-3 py-2 text-[8px] text-fuchsia-300`} style={{ boxShadow: "0 0 14px rgba(232,121,249,.25)" }}>
            {t.count(games.length)}
          </span>
        </div>

        {/* Grouped games */}
        {groups.map((group) => (
          <section key={group.key} className="mt-8">
            <div className="mb-3 flex items-end justify-between pb-2" style={{ borderBottom: "2px solid transparent", borderImage: "linear-gradient(90deg, #22d3ee, #a855f7, transparent) 1" }}>
              <h2 className={`${pixel.className} text-[11px] leading-tight text-white`}>
                {group.icon} {group.title[L]}
              </h2>
              <p className={`${pixel.className} text-[7px] text-neutral-400`}>{group.sub[L]}</p>
            </div>
            <div className="grid grid-cols-2 gap-3.5">
              {games
                .filter((g) => g.group === group.key)
                .map((game) => {
                  const p = palette[game.color];
                  return (
                    <Link
                      key={game.href}
                      href={game.href}
                      onClick={() => remember(game.href)}
                      className="gc-card group relative flex flex-col items-center gap-2 overflow-hidden rounded-2xl p-3 pb-4 text-center transition-transform active:scale-[0.96] last:odd:col-span-2"
                      style={{
                        border: `1.5px solid rgba(${p.rgb},.65)`,
                        background: `radial-gradient(circle at 50% 0%, rgba(${p.rgb},.28), transparent 62%), linear-gradient(180deg, #14092c, #0b0614)`,
                        boxShadow: `0 0 18px rgba(${p.rgb},.18), inset 0 0 22px rgba(${p.rgb},.08)`,
                      }}
                    >
                      {game.badge && (
                        <span className={`${pixel.className} absolute right-1.5 top-1.5 rounded bg-yellow-300 px-1.5 py-1 text-[7px] text-black`} style={{ boxShadow: "0 0 10px rgba(253,224,71,.6)" }}>
                          {game.badge[L]}
                        </span>
                      )}
                      <span
                        className="mt-1 flex h-14 w-14 items-center justify-center rounded-full text-3xl"
                        style={{ background: `radial-gradient(circle, rgba(${p.rgb},.35), rgba(${p.rgb},.05) 70%)`, boxShadow: `0 0 16px rgba(${p.rgb},.45)` }}
                      >
                        {game.icon}
                      </span>
                      <h3 className={`${pixel.className} text-[9px] leading-snug`} style={{ color: p.c, textShadow: `0 0 8px rgba(${p.rgb},.7)` }}>
                        {game.name.toUpperCase()}
                      </h3>
                      <p className="text-[11px] leading-tight text-neutral-400">{game.desc[L]}</p>
                    </Link>
                  );
                })}
            </div>
          </section>
        ))}

        <div className="mt-10 rounded-2xl border-2 border-dashed border-neutral-700 bg-black/50 p-4 text-center">
          <p className={`${pixel.className} text-[8px] leading-relaxed text-neutral-500`}>{t.soon}</p>
        </div>
      </div>
    </main>
  );
}