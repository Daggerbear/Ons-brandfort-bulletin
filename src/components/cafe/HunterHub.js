// src/components/cafe/HunterHub.js
// The Hunter page inside Glitch Cafe: your gamer name, the way into the Grid, and your missions.
"use client";
import Link from "next/link";
import { Press_Start_2P } from "next/font/google";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LangProvider";
import { useHunter } from "@/lib/useHunter";
import { HUNTERS_ENABLED } from "@/lib/features";
import { suggestedNameFrom } from "@/lib/useSuggestedName";
import HunterSignup from "@/components/HunterSignup";
import MissionBoard from "@/components/cafe/MissionBoard";
import { tap } from "@/components/cafe/CafeShell";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const text = {
  af: {
    title: "HUNTER",
    signInTitle: "Teken in om 'n Hunter te word",
    signInNote: "Jy kan die Bulletin steeds sonder 'n rekening gebruik.",
    signIn: "Teken in met Google",
    wait: "Wag...",
    soon: "Die Hunter-stelsel kom binnekort.",
    pitchTitle: "Verken. Neem deel. Verdien.",
    pitch:
      "Voltooi daaglikse en weeklikse missies, verdien XP en Bulletin Bucks (BB), en klim vlakke. Dis 'n manier om meer van Brandfort se gemeenskap te ontdek.",
    gamer: "Speelnaam",
    openGrid: "Maak die Grid oop",
    gridSub: "Loop deur die dorp en boer",
  },
  en: {
    title: "HUNTER",
    signInTitle: "Sign in to become a Hunter",
    signInNote: "You can still use the Bulletin without an account.",
    signIn: "Sign in with Google",
    wait: "Please wait...",
    soon: "The Hunter system is coming soon.",
    pitchTitle: "Explore. Participate. Earn.",
    pitch:
      "Complete daily and weekly missions, earn XP and Bulletin Bucks (BB), and level up. It's a way to discover more of Brandfort's community.",
    gamer: "Gamer name",
    openGrid: "Open the Grid",
    gridSub: "Walk the town and farm",
  },
};

export default function HunterHub() {
  const { user, loading, busy, signInWithGoogle } = useAuth();
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const t = text[L];
  const { hunter, loading: hunterLoading, refresh } = useHunter();
  const isHunter = HUNTERS_ENABLED && !!hunter;

  const card = { borderRadius: 20, border: "1px solid rgba(34,211,238,.3)", background: "linear-gradient(160deg, #0b1830, #0b0618 70%)", padding: 20 };

  return (
    <main className="mx-auto max-w-md px-4 pb-28 pt-4">
      {loading || (user && hunterLoading) ? (
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-3xl bg-white/5" />
          <div className="h-40 animate-pulse rounded-3xl bg-white/5" />
        </div>
      ) : !user ? (
        <div style={{ ...card, textAlign: "center" }}>
          <p className="text-lg font-black">{t.signInTitle}</p>
          <p className="mt-2 text-sm text-neutral-400">{t.signInNote}</p>
          <button type="button" onClick={signInWithGoogle} disabled={busy} className="mt-5 rounded-full bg-cyan-400 px-6 py-2.5 font-bold text-black disabled:opacity-50">
            {busy ? t.wait : t.signIn}
          </button>
        </div>
      ) : !HUNTERS_ENABLED ? (
        <p className="mt-6 text-center text-sm text-neutral-400">{t.soon}</p>
      ) : isHunter ? (
        <>
          <div style={{ ...card, textAlign: "center", boxShadow: "0 0 26px rgba(34,211,238,.15)" }}>
            <p className="text-4xl">🎯</p>
            <p className={`${pixel.className} mt-3 text-sm text-cyan-300`}>{t.title}</p>
            <p className="mt-3 text-base font-black">{hunter.gamer_name}</p>
            <p className="mt-1 text-[11px] text-neutral-400">{t.gamer}</p>
          </div>

          <Link
            href="/games/grid"
            onClick={tap}
            className="mt-4 flex items-center gap-4 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-4 text-black shadow-[0_0_28px_rgba(34,211,238,0.45)] transition active:scale-[0.98]"
          >
            <span className="text-3xl">🌐</span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-black tracking-[0.15em]">BRANDFORT GRID</span>
              <span className="block text-xs font-semibold opacity-80">
                {t.openGrid} · {t.gridSub}
              </span>
            </span>
            <span className="text-2xl font-black">›</span>
          </Link>

          <MissionBoard />
        </>
      ) : (
        <>
          <div style={card}>
            <p className="text-lg font-black">{t.pitchTitle}</p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-300">{t.pitch}</p>
          </div>
          <HunterSignup lang={lang} defaultName={suggestedNameFrom(user)} onJoined={refresh} />
        </>
      )}
    </main>
  );
}
