// src/components/AppShell.js
"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import Avatar from "@/components/Avatar";
import QuickSheet from "@/components/QuickSheet";
import ClaimSheet from "@/components/ClaimSheet";
import { useLang } from "@/components/LangProvider";

const COMMUNITY_PREFIXES = [
  "/feed",
  "/community",
  "/classifieds",
  "/housing",
  "/groups",
  "/jobs",
  "/events",
  "/list-your-event",
];
const BUSINESS_PREFIXES = [
  "/business",
  "/besighede",
  "/vind",
  "/list-your-business",
];

const TABS = {
  community: { href: "/", icon: "🏘️", label: { af: "Gemeenskap", en: "Community" }, match: (p) => p === "/" || COMMUNITY_PREFIXES.some((x) => p.startsWith(x)) },
  business: { href: "/business", icon: "🏪", label: { af: "Besigheid", en: "Business" }, match: (p) => BUSINESS_PREFIXES.some((x) => p.startsWith(x)) },
  cafe: { href: "/games", icon: "🕹️", label: { af: "Glitch Cafe", en: "Glitch Cafe" }, match: (p) => p.startsWith("/games") },
  me: { href: "/profile", icon: "👤", label: { af: "Profiel", en: "Profile" }, signedOutLabel: { af: "Teken in", en: "Sign in" }, match: (p) => p.startsWith("/profile") },
};

const CREATE_COMMUNITY = [
  { icon: "💬", af: "Deel iets", en: "Share something", hintAf: "Vra, nuus, dankie", hintEn: "Ask, news, thanks", href: "/?post=1" },
  { icon: "🛒", af: "Verkoop iets", en: "Sell something", hintAf: "Foto, prys, klaar", hintEn: "Photo, price, done", href: "/create/sell" },
  { icon: "🏠", af: "Huis of kamer", en: "House or room", hintAf: "Te huur of te koop", hintEn: "To rent or for sale", href: "/create/housing" },
  { icon: "💼", af: "Werk", en: "Work", hintAf: "Werkers aanstel of werk soek", hintEn: "Hiring or job seeking", href: "/create/job" },
  { icon: "📅", af: "Gebeurtenis", en: "Event", hintAf: "Laat die dorp weet", hintEn: "Tell the town", href: "/create/event" },
  { icon: "🔍", af: "Verloor of gevind", en: "Lost or found", hintAf: "Help mekaar", hintEn: "Help each other", href: "/create/share?cat=lost" },
  { icon: "👥", af: "WhatsApp-groep", en: "WhatsApp group", hintAf: "Plaas jou groep", hintEn: "Add your group", href: "/create/group" },
];

const FEATURED_MSG = {
  af: "Hi Jaco, ek stel belang om my besigheid op die Bulletin uit te lig.",
  en: "Hi Jaco, I'm interested in getting my business featured on the Bulletin.",
};

const CREATE_BUSINESS = [
  { icon: "📢", af: "Plaas 'n opdatering", en: "Post an update", hintAf: "Spesiale aanbiedings, nuwe voorraad", hintEn: "Special, new stock", href: "/create/update" },
  { icon: "🏪", af: "Registreer my besigheid", en: "List my business", hintAf: "Gratis, die hele dorp sien jou", hintEn: "Free, everyone sees you", href: "/create/business" },
  { icon: "💼", af: "Ek soek werkers", en: "I'm hiring", hintAf: "Plaas 'n vakature", hintEn: "Post a vacancy", href: "/create/job?type=job" },
];

// The last box on the business sheet changes: Claim before they own one, Dashboard after
const CLAIM_ITEM = { icon: "🔑", af: "Maak aanspraak op my besigheid", en: "Claim my business", hintAf: "Soek joune, stuur 'n aanvraag", hintEn: "Find yours, send a request", action: "claim" };
const DASH_ITEM = { icon: "📊", af: "My paneel", en: "My dashboard", hintAf: "Bestuur jou besigheid", hintEn: "Manage your business", href: "/my-business" };

const text = {
  af: { sos: "Nood", toggle: "EN", createTitle: "Wat wil jy plaas?", businessTitle: "Wat wil jy doen?", createAria: "Plaas iets" },
  en: { sos: "SOS", toggle: "AF", createTitle: "What do you want to post?", businessTitle: "What do you want to do?", createAria: "Post something" },
};

function CreateSheet({ open, onClose, lang, business }) {
  const t = text[lang];
  const pathname = usePathname();
  const { user } = useAuth();
  const [owns, setOwns] = useState(false);
  const items = business ? [...CREATE_BUSINESS, owns ? DASH_ITEM : CLAIM_ITEM] : CREATE_COMMUNITY;

  // does this account already own a business? Check when the sheet opens
  useEffect(() => {
    if (!open || !business || !user?.id) {
      if (!user?.id) setOwns(false);
      return;
    }
    let alive = true;
    supabase
      .from("businesses")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .then(({ count }) => alive && setOwns((count ?? 0) > 0));
    return () => {
      alive = false;
    };
  }, [open, business, user?.id]);

  useEffect(() => { onClose(); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
  }, [open]);

  return (
    <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div onClick={onClose} className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`} />
      <div role="dialog" aria-modal="true" aria-label={t.createAria} className={`absolute inset-x-0 bottom-0 mx-auto max-w-2xl rounded-t-3xl border border-b-0 border-neutral-800 bg-neutral-950 px-5 pt-3 transition-transform duration-300 ease-out ${open ? "translate-y-0" : "translate-y-full"}`} style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-neutral-700" />
        <h2 className="mb-4 text-center text-lg font-bold text-white">{business ? t.businessTitle : t.createTitle}</h2>
        <div className="grid grid-cols-2 gap-3">
          {items.map((item, i) => {
            const href = typeof item.href === "function" ? item.href(lang) : item.href;
            const wide = items.length % 2 === 1 && i === items.length - 1;
            const className = `flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 px-3 py-3.5 transition hover:border-orange-500 active:scale-[0.98] ${wide ? "col-span-2" : ""}`;
            const content = (
              <>
                <span className="text-3xl">{item.icon}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold leading-tight text-white">{item[lang]}</span>
                  <span className="block text-[11px] leading-tight text-neutral-400">{lang === "af" ? item.hintAf : item.hintEn}</span>
                </span>
              </>
            );
            if (item.action === "claim") {
              return (
                <button key={item.en} type="button" onClick={() => { onClose(); window.dispatchEvent(new CustomEvent("open-claim")); }} className={`${className} text-left`}>{content}</button>
              );
            }
            return item.external ? (
              <a key={item.en} href={href} target="_blank" rel="noopener noreferrer" onClick={onClose} className={className}>{content}</a>
            ) : (
              <Link key={item.en} href={href} onClick={onClose} className={className}>{content}</Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TabLink({ tab, active, lang, user }) {
  const isMe = tab === TABS.me;
  const label = isMe && !user ? tab.signedOutLabel[lang] : tab.label[lang];
  return (
    <Link href={tab.href} aria-current={active ? "page" : undefined} className="relative flex flex-col items-center justify-center gap-0.5 group">
      {active && <span className="absolute top-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]" />}
      {isMe && user ? (
        <span className={`flex h-[26px] w-[26px] items-center justify-center overflow-hidden rounded-full ring-2 transition-all duration-300 ${active ? "ring-orange-500 scale-105" : "ring-transparent opacity-60 group-hover:opacity-100"}`}>
          <Avatar user={user} size={26} />
        </span>
      ) : (
        <span className={`text-xl transition-all duration-300 ${active ? "scale-110 drop-shadow-[0_0_5px_rgba(249,115,22,0.5)]" : "opacity-60 group-hover:opacity-100 group-hover:-translate-y-0.5"}`}>{tab.icon}</span>
      )}
      <span className={`text-[10px] font-medium transition-colors duration-300 ${active ? "text-orange-400" : "text-neutral-500 group-hover:text-neutral-300"}`}>{label}</span>
    </Link>
  );
}

// Top bar for every game that is not full screen (chess, sudoku, snake...): one clear way back to Glitch Cafe
function GameBar() {
  return (
    <header
      className="fixed inset-x-0 top-0 z-40 h-14 border-b backdrop-blur-xl"
      style={{ background: "linear-gradient(180deg, rgba(11,6,20,.96), rgba(11,6,20,.82))", borderColor: "rgba(168,85,247,.35)", boxShadow: "0 4px 24px rgba(0,0,0,.45)" }}
    >
      <div className="mx-auto flex h-full max-w-2xl items-center justify-between px-3">
        <Link
          href="/games"
          className="flex items-center gap-2 rounded-full border border-fuchsia-400/40 bg-fuchsia-500/10 px-3.5 py-1.5 text-sm font-bold text-fuchsia-200 transition active:scale-95"
        >
          <span className="text-base leading-none">‹</span>
          <span>🕹️ Glitch Cafe</span>
        </Link>
        <button
          type="button"
          aria-label="Radio"
          onClick={() => window.dispatchEvent(new CustomEvent("toggle-radio"))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-orange-500/40 bg-orange-500/10 text-base transition active:scale-90"
        >
          📻
        </button>
      </div>
    </header>
  );
}

function Shell({ children }) {
  const pathname = usePathname() || "/";
  const { lang, toggleLang } = useLang();
  const { user } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);

  useEffect(() => {
    const open = () => setClaimOpen(true);
    window.addEventListener("open-claim", open);
    return () => window.removeEventListener("open-claim", open);
  }, []);

  // the "More" button in the Quick post box opens the full list
  useEffect(() => {
    const open = () => {
      setQuickOpen(false);
      setCreateOpen(true);
    };
    window.addEventListener("open-create-sheet", open);
    return () => window.removeEventListener("open-create-sheet", open);
  }, []);
  const t = text[lang];

  // /grid is a full-screen game: no top bar and no bottom tabs, it brings its own back button
  const bare =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/grid") ||
    GAME_SCREENS.includes(pathname) ||
    pathname.startsWith("/games/battleship/") ||
    CAFE_SCREENS.includes(pathname);
  if (bare) return children;

  const inGame = /^\/games\/.+/.test(pathname);
  const hideTabs = inGame || pathname.startsWith("/create");
  const showTabs = !hideTabs;
  const onBusiness = TABS.business.match(pathname);

  return (
    <>
      {inGame ? <GameBar /> : (
      <header className="fixed inset-x-0 top-0 z-40 h-14 border-b border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-2xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 transition hover:opacity-80">
            <Image src="/logo.png" alt="" width={28} height={28} priority className="drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
            <span className="text-sm font-black leading-none tracking-tight text-white">
              Ons Brandfort <span className="text-orange-500 drop-shadow-[0_0_5px_rgba(249,115,22,0.5)]">Bulletin</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            
            {/* PROPER RADIO BUTTON - Triggers the player to open */}
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('toggle-radio'))}
              className="flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-400 transition hover:bg-orange-500/20 hover:border-orange-500/60 shadow-[0_0_10px_rgba(249,115,22,0.1)]"
            >
              <span>📻</span>
              <span className="hidden sm:inline">Radio</span>
            </button>

            <Link href="/emergency" className="flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-bold text-red-300 transition hover:bg-red-500/20 hover:border-red-500/60">
              <span>🚨</span>
              <span>{t.sos}</span>
            </Link>
            <button type="button" onClick={toggleLang} className="rounded-full border border-neutral-700 bg-neutral-900/50 px-2.5 py-1 text-xs font-semibold text-neutral-200 transition hover:border-orange-500 hover:text-orange-400">
              {t.toggle}
            </button>
          </div>
        </div>
      </header>
      )}

      <div
        className="flex flex-1 flex-col bg-carbon relative"
        style={{
          paddingTop: "3.5rem",
          paddingBottom: showTabs ? "calc(9rem + min(env(safe-area-inset-bottom, 0px), 12px))" : 0,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/20 to-black/60 pointer-events-none" />
        <div className="relative z-10 w-full h-full">
           {children}
        </div>
      </div>

      {showTabs && (
        <>
          <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-black/60 backdrop-blur-xl shadow-[0_-10px_30px_rgba(0,0,0,0.5)]" style={{ paddingBottom: "min(env(safe-area-inset-bottom, 0px), 12px)" }}>
            <div className="mx-auto grid h-16 max-w-2xl grid-cols-5">
              <TabLink tab={TABS.community} active={TABS.community.match(pathname)} lang={lang} user={user} />
              <TabLink tab={TABS.business} active={onBusiness} lang={lang} user={user} />
              <button type="button" onClick={() => (onBusiness ? setCreateOpen(true) : setQuickOpen(true))} aria-label={t.createAria} className="relative flex items-center justify-center group">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-orange-600 text-2xl font-light leading-none text-black shadow-[0_0_18px_rgba(249,115,22,0.55)] transition-all duration-300 group-active:scale-95 group-hover:shadow-[0_0_26px_rgba(249,115,22,0.8)]">+</span>
              </button>
              <TabLink tab={TABS.cafe} active={TABS.cafe.match(pathname)} lang={lang} user={user} />
              <TabLink tab={TABS.me} active={TABS.me.match(pathname)} lang={lang} user={user} />
            </div>
          </nav>
          {claimOpen && <ClaimSheet onClose={() => setClaimOpen(false)} />}
          {quickOpen && <QuickSheet onClose={() => setQuickOpen(false)} />}
          <CreateSheet open={createOpen} onClose={() => setCreateOpen(false)} lang={lang} business={onBusiness} />
        </>
      )}
    </>
  );
}

// games that open as a full-screen game of their own (no top bar, no tabs)
const GAME_SCREENS = ["/games/battleship", "/games/brick-breaker", "/games/merge-rush", "/games/idle-empire", "/games/grid", "/games/glitch-guard", "/games/snake", "/games/block-rush", "/games/whack-a-mole", "/games/sudoku", "/games/riddle-rush"];

// Glitch Cafe hub pages: CafeShell (in src/app/games/layout.js) gives them their own HUD and tab bar
const CAFE_SCREENS = ["/games", "/games/me", "/games/shop", "/games/leaderboard", "/games/hunter"];

export default function AppShell({ children }) {
  return <Shell>{children}</Shell>;
}