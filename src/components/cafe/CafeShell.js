// src/components/cafe/CafeShell.js
// Glitch Cafe as its own app: game HUD on top, game tab bar at the bottom, a splash on first open.
// Wraps the hub-level pages only (/games, /games/me, /games/shop, /games/leaderboard).
"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Press_Start_2P } from "next/font/google";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import Avatar from "@/components/Avatar";
import { useLang } from "@/components/LangProvider";
import { levelFromXp } from "@/lib/xp";
import { useCosmetics } from "@/lib/useCosmetics";
import AvatarFrame from "@/components/cosmetics/AvatarFrame";
import { useHunter } from "@/lib/useHunter";
import { HUNTERS_ENABLED } from "@/lib/features";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

// Shared by the HUD and the Me tab so the numbers are loaded once per screen change
const EMPTY = { xp: 0, bb: null, profile: null, ready: false, isHunter: false, gamerName: "", streak: null, best: null, tick: 0 };
const StatsContext = createContext(EMPTY);
export const useCafeStats = () => useContext(StatsContext);

// small buzz on tap, like a real app (ignored where the phone does not allow it)
export const tap = () => {
  try {
    if (navigator.vibrate) navigator.vibrate(8);
  } catch {}
};

const TOP = "calc(3.25rem + env(safe-area-inset-top, 0px))";
const BOTTOM = "calc(4rem + env(safe-area-inset-bottom, 0px))";

const TABS = [
  { href: "/games", icon: "🕹️", label: { af: "Speel", en: "Play" } },
  { href: "/games/grid", icon: "🌐", label: { af: "Grid", en: "Grid" } },
  { href: "/games/shop", icon: "🛍️", label: { af: "Winkel", en: "Shop" } },
  { href: "/games/leaderboard", icon: "🏆", label: { af: "Ranglys", en: "Ranks" } },
  { href: "/games/me", icon: "me", label: { af: "Speler", en: "Player" } },
];

const text = {
  af: { exit: "Terug na die Bulletin", radio: "Radio", play: "Speel", signIn: "Teken in", enter: "BEGIN", unlocked: "Prestasie ontsluit", streakSub: "Hou aan!", day: "dag", days: "dae op 'n ry" },
  en: { exit: "Back to the Bulletin", radio: "Radio", play: "Play", signIn: "Sign in", enter: "ENTER", unlocked: "Achievement unlocked", streakSub: "Keep it going!", day: "day streak", days: "day streak" },
};

const CSS = `
@keyframes cafe-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.cafe-page { animation: cafe-in .22s ease-out; }
@keyframes cafe-load { from { width: 0; } to { width: 100%; } }
@keyframes cafe-glitch {
  0%, 85%, 100% { text-shadow: 3px 0 #f0abfc, -3px 0 #22d3ee, 0 4px 0 #000; transform: translate(0); }
  88% { text-shadow: -5px 0 #f0abfc, 5px 0 #22d3ee, 0 4px 0 #000; transform: translate(2px, -1px); }
  92% { text-shadow: 6px 0 #f0abfc, -6px 0 #22d3ee, 0 4px 0 #000; transform: translate(-3px, 1px); }
}
.cafe-glitch { animation: cafe-glitch 1.2s steps(1) infinite; }
@keyframes cafe-pulse { 0%, 100% { transform: scale(1); box-shadow: 0 0 18px rgba(34,211,238,.4); } 50% { transform: scale(1.06); box-shadow: 0 0 34px rgba(34,211,238,.8); } }
.cafe-enter { animation: cafe-pulse 1.3s ease-in-out infinite; }
@keyframes cafe-toast { 0% { opacity: 0; transform: translate(-50%, -14px) scale(.96); } 12%, 88% { opacity: 1; transform: translate(-50%, 0) scale(1); } 100% { opacity: 0; transform: translate(-50%, -10px) scale(.98); } }
.cafe-toast { animation: cafe-toast 3.4s ease both; }
@media (prefers-reduced-motion: reduce) { .cafe-page, .cafe-glitch, .cafe-toast, .cafe-enter { animation: none !important; } }
`;

function Hud({ t }) {
  const { user } = useAuth();
  const { xp, bb, profile, gamerName } = useCafeStats();
  const { equipped } = useCosmetics();

  const meta = user?.user_metadata || {};
  const photo = meta.avatar_url || meta.picture || "";
  const name = gamerName || profile?.display_name || meta.given_name || meta.full_name || meta.name || "";
  const { level, progress } = levelFromXp(xp);
  const pct = Math.max(4, Math.round(progress * 100));

  return (
    <header
      className="fixed inset-x-0 top-0 z-40 border-b backdrop-blur-xl"
      style={{
        height: TOP,
        paddingTop: "env(safe-area-inset-top, 0px)",
        background: "linear-gradient(180deg, rgba(11,6,20,.96), rgba(11,6,20,.82))",
        borderColor: "rgba(168,85,247,.35)",
        boxShadow: "0 4px 24px rgba(0,0,0,.45)",
      }}
    >
      <div className="mx-auto flex h-[3.25rem] max-w-md items-center gap-2.5 px-3">
        <Link
          href="/"
          aria-label={t.exit}
          onClick={tap}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-base transition active:scale-90"
        >
          🏘️
        </Link>

        {user ? (
          <Link href="/games/me" onClick={tap} className="flex min-w-0 flex-1 items-center gap-2.5 active:opacity-80">
            <span className="relative flex-shrink-0">
              <AvatarFrame size={38} photo={photo} name={name} frame={equipped.frame?.data} avatar={equipped.avatar?.data} effect={equipped.effect?.data} />
              <span
                className={`${pixel.className} absolute -bottom-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-md border border-cyan-300 bg-[#0b0614] px-1 text-[8px] text-cyan-200`}
                style={{ boxShadow: "0 0 8px rgba(34,211,238,.7)" }}
              >
                {level}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-extrabold leading-tight">{name}</span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/15">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${pct}%`, background: "linear-gradient(90deg,#22d3ee,#a855f7,#ec4899)", boxShadow: "0 0 8px #22d3ee", transition: "width .8s ease" }}
                />
              </span>
            </span>
          </Link>
        ) : (
          <Link href="/games" className={`${pixel.className} flex-1 text-[10px] text-cyan-300`}>
            ▶ {t.play}
          </Link>
        )}

        {user && (
          <span className="flex flex-shrink-0 items-center gap-1 rounded-full border border-yellow-300/50 bg-yellow-300/10 px-2.5 py-1 text-xs font-black tabular-nums text-yellow-300" style={{ boxShadow: "0 0 10px rgba(253,224,71,.2)" }}>
            🪙 {bb ?? "–"}
          </span>
        )}

        <button
          type="button"
          aria-label={t.radio}
          onClick={() => {
            tap();
            window.dispatchEvent(new CustomEvent("toggle-radio"));
          }}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-orange-500/40 bg-orange-500/10 text-base transition active:scale-90"
        >
          📻
        </button>
      </div>
    </header>
  );
}

function TabBar({ L, pathname, user }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl"
      style={{
        background: "linear-gradient(0deg, rgba(11,6,20,.98), rgba(11,6,20,.88))",
        borderColor: "rgba(168,85,247,.35)",
        boxShadow: "0 -8px 28px rgba(0,0,0,.55)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5">
        {TABS.map((tab) => {
          const active = tab.href === "/games" ? pathname === "/games" : pathname.startsWith(tab.href) || (tab.href === "/games/me" && pathname === "/games/hunter");
          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={tap}
              aria-current={active ? "page" : undefined}
              className="relative flex flex-col items-center justify-center gap-0.5 transition active:scale-90"
            >
              {active && (
                <span
                  className="absolute top-0 h-[3px] w-9 rounded-full"
                  style={{ background: "linear-gradient(90deg,#22d3ee,#e879f9)", boxShadow: "0 0 10px #22d3ee" }}
                />
              )}
              {tab.icon === "me" && user ? (
                <span className={`flex h-[26px] w-[26px] items-center justify-center overflow-hidden rounded-full ring-2 transition ${active ? "scale-110 ring-cyan-300" : "opacity-60 ring-transparent"}`}>
                  <Avatar user={user} size={26} />
                </span>
              ) : (
                <span
                  className="text-xl transition"
                  style={{ opacity: active ? 1 : 0.55, transform: active ? "scale(1.15)" : "none", filter: active ? "drop-shadow(0 0 6px rgba(34,211,238,.8))" : "none" }}
                >
                  {tab.icon === "me" ? "👤" : tab.icon}
                </span>
              )}
              <span className={`${pixel.className} text-[7px] ${active ? "text-cyan-300" : "text-neutral-500"}`}>{tab.label[L].toUpperCase()}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function CafeShell({ children }) {
  const pathname = usePathname() || "/games";
  const { user } = useAuth();
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const t = text[L];
  const { hunter } = useHunter();
  const userId = user?.id;

  const [stats, setStats] = useState({ xp: 0, bb: null, profile: null, ready: false });
  const [splash, setSplash] = useState("gone"); // loading | ready | fade | gone
  const splashStarted = useRef(false);
  const [streak, setStreak] = useState({ current: null, best: null });
  const [tick, setTick] = useState(0); // goes up after each check-in so the Player page reloads its trophies
  const [queue, setQueue] = useState([]); // pop-ups waiting to show: streak, unlocked achievements
  const checkedFor = useRef(null);
  const [rk, setRk] = useState(0); // bumped by the shop so the HUD shows a new frame or the new BB straight away

  useEffect(() => {
    const bump = () => setRk((n) => n + 1);
    window.addEventListener("cafe-refresh", bump);
    return () => window.removeEventListener("cafe-refresh", bump);
  }, []);

  // XP, BB and name: loaded again on every tab change so numbers stay fresh after a game or a purchase
  useEffect(() => {
    if (!userId) {
      setStats({ xp: 0, bb: null, profile: null, ready: true });
      return;
    }
    let active = true;
    Promise.all([
      supabase.from("profiles").select("display_name, bio, favourite_game").eq("id", userId).maybeSingle(),
      supabase.rpc("my_total_xp"),
      supabase.from("hunter_inventory").select("item, qty"),
    ]).then(([p, x, inv]) => {
      if (!active) return;
      setStats({
        xp: x.error ? 0 : Number(x.data) || 0,
        bb: inv.error ? null : (inv.data || []).find((r) => r.item === "bb")?.qty ?? 0,
        profile: p.data || null,
        ready: true,
      });
    });
    return () => {
      active = false;
    };
  }, [userId, pathname, rk]);

  // Daily check-in: keeps the streak and unlocks achievements (safe to repeat, counts once a day)
  useEffect(() => {
    if (!userId || checkedFor.current === userId) return;
    checkedFor.current = userId;
    (async () => {
      const { data, error } = await supabase.rpc("cafe_checkin");
      if (error || !data) return; // the SQL may not be installed yet: stay quiet
      setStreak({ current: data.streak ?? null, best: data.best ?? null });
      const items = [];
      if (data.new_day && data.streak > 0) {
        items.push({ icon: "🔥", title: `${data.streak} ${data.streak === 1 ? t.day : t.days}`, sub: t.streakSub });
      }
      const keys = Array.isArray(data.unlocked) ? data.unlocked : [];
      if (keys.length) {
        const { data: defs } = await supabase.from("achievement_defs").select("key, icon, name_af, name_en").in("key", keys);
        (defs || []).forEach((d) => items.push({ icon: d.icon, title: t.unlocked, sub: L === "af" ? d.name_af : d.name_en }));
      }
      if (items.length) {
        tap();
        setQueue((q) => [...q, ...items]);
      }
      setTick((n) => n + 1);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // show the pop-ups one at a time
  useEffect(() => {
    if (!queue.length) return;
    const id = setTimeout(() => setQueue((q) => q.slice(1)), 3400);
    return () => clearTimeout(id);
  }, [queue]);

  // Splash screen once per visit: it loads, then waits for a tap on ENTER (that tap also lets the phone play sounds).
  // No cleanup on purpose: in dev, React runs effects twice and a cleanup here would cancel the timer for good.
  useEffect(() => {
    if (splashStarted.current) return;
    splashStarted.current = true;
    let seen = false;
    try {
      seen = sessionStorage.getItem("gc_splash") === "1";
    } catch {}
    if (seen) return;
    setSplash("loading");
    setTimeout(() => setSplash("ready"), 1300);
  }, []);

  const enterCafe = () => {
    tap();
    try {
      sessionStorage.setItem("gc_splash", "1");
    } catch {}
    setSplash("fade");
    setTimeout(() => setSplash("gone"), 350);
  };

  const ctx = { ...stats, isHunter: HUNTERS_ENABLED && !!hunter, gamerName: hunter?.gamer_name || "", streak: streak.current, best: streak.best, tick };
  const toast = queue[0];

  return (
    <StatsContext.Provider value={ctx}>
      <style>{CSS}</style>
      <div className="min-h-screen bg-[#0b0614] text-white" style={{ paddingTop: TOP, paddingBottom: BOTTOM }}>
        <Hud key={`hud-${pathname}-${rk}`} t={t} />
        <div key={pathname} className="cafe-page">
          {children}
        </div>
        <TabBar L={L} pathname={pathname} user={user} />
      </div>

      {toast && (
        <div
          key={`${queue.length}-${toast.sub}`}
          className="cafe-toast pointer-events-none fixed left-1/2 z-[65] flex w-[calc(100%-2rem)] max-w-sm items-center gap-3 rounded-2xl border px-4 py-3"
          style={{
            top: "calc(3.25rem + env(safe-area-inset-top, 0px) + 10px)",
            background: "linear-gradient(135deg, #1b0b3a, #0b0614)",
            borderColor: "rgba(34,211,238,.6)",
            boxShadow: "0 0 24px rgba(34,211,238,.35), 0 8px 24px rgba(0,0,0,.6)",
          }}
        >
          <span className="text-3xl">{toast.icon}</span>
          <span className="min-w-0">
            <span className={`${pixel.className} block text-[8px] leading-snug text-cyan-300`}>{toast.title}</span>
            <span className="mt-1 block truncate text-sm font-extrabold">{toast.sub}</span>
          </span>
        </div>
      )}

      {splash !== "gone" && (
        <div
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#0b0614] transition-opacity duration-300"
          style={{ opacity: splash === "fade" ? 0 : 1, pointerEvents: splash === "ready" ? "auto" : "none" }}
        >
          <h1 className={`${pixel.className} cafe-glitch text-center text-3xl leading-snug text-white`}>
            GLITCH
            <br />
            CAFE
          </h1>
          {splash === "loading" ? (
            <div className="mt-8 h-1.5 w-40 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full" style={{ background: "linear-gradient(90deg,#22d3ee,#e879f9)", animation: "cafe-load 1.3s ease-out forwards", boxShadow: "0 0 10px #22d3ee" }} />
            </div>
          ) : (
            <button
              type="button"
              onClick={enterCafe}
              className={`${pixel.className} cafe-enter mt-8 rounded-2xl border-2 border-cyan-300 bg-cyan-300/10 px-8 py-4 text-sm text-cyan-200 transition active:scale-95`}
              style={{ boxShadow: "0 0 24px rgba(34,211,238,.5)" }}
            >
              ▶ {t.enter}
            </button>
          )}
        </div>
      )}
    </StatsContext.Provider>
  );
}
