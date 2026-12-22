// src/games/battleship/OnlineLobby.js
// The online menu: quick match, private room, join with a code, resume a match.
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { useAuth } from "@/components/AuthProvider";
import { getStoredPlayer } from "@/lib/playerAuth";
import GameSponsorBanner from "@/components/GameSponsorBanner";
import { net, errKey } from "./net";
import { OSTR, errText } from "./onlineStrings";

const big = "w-full rounded-2xl border-2 px-5 py-4 text-left active:translate-y-px disabled:opacity-40";

export default function OnlineLobby() {
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const O = OSTR[L];
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const [resume, setResume] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const name = () => getStoredPlayer()?.name || "";
  const go = (g) => router.push(`/games/battleship/${g.code}`);

  useEffect(() => {
    if (!userId) return;
    net.active().then(setResume).catch(() => {});
  }, [userId]);

  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      go(await fn());
    } catch (e) {
      const k = errKey(e);
      setError(errText(L, k));
      if (k === "in_game") net.active().then(setResume).catch(() => {});
      setBusy(false);
    }
  };

  return (
    <main className="fixed inset-0 z-[70] overflow-y-auto bg-[#04111f] px-6 pb-10 pt-[max(env(safe-area-inset-top),20px)] text-white">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
        <button type="button" onClick={() => router.push("/games/battleship")} className="self-start text-sm font-bold text-slate-400">
          ‹ {O.back}
        </button>
        <h1 className="mt-2 text-center text-4xl font-black tracking-wide text-cyan-300">🚢 {O.title}</h1>
        <p className="mb-3 text-center text-sm text-slate-400">{O.sub}</p>

        {resume && (
          <button type="button" onClick={() => go(resume)} className={`${big} border-yellow-300 bg-yellow-400/15`}>
            <span className="block text-lg font-black text-yellow-200">{O.resume}</span>
            <span className="block text-xs text-slate-300">{O.resumeNote}</span>
          </button>
        )}

        <button type="button" disabled={busy} onClick={() => run(() => net.find(name()))} className={`${big} border-green-400 bg-green-500/15`}>
          <span className="block text-lg font-black text-green-300">{busy ? O.working : O.quick}</span>
          <span className="block text-xs text-slate-300">{O.quickNote}</span>
        </button>

        <button type="button" disabled={busy} onClick={() => run(() => net.create(name(), false))} className={`${big} border-cyan-400 bg-cyan-500/10`}>
          <span className="block text-lg font-black text-cyan-200">{O.create}</span>
          <span className="block text-xs text-slate-300">{O.createNote}</span>
        </button>

        <div className="rounded-2xl border-2 border-purple-400/60 bg-purple-500/10 p-4">
          <p className="mb-2 text-sm font-bold text-purple-200">{O.joinTitle}</p>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5))}
              placeholder={O.codeHolder}
              autoCapitalize="characters"
              className="min-w-0 flex-1 rounded-xl border border-slate-600 bg-black/40 px-3 py-3 text-center font-mono text-xl font-black tracking-[0.25em] text-white outline-none focus:border-purple-300"
            />
            <button
              type="button"
              disabled={busy || code.length < 5}
              onClick={() => run(() => net.join(code, name()))}
              className="rounded-xl border-2 border-purple-300 px-4 text-sm font-black text-purple-200 disabled:opacity-40"
            >
              {O.join}
            </button>
          </div>
        </div>

        {error && <p className="rounded-xl border border-red-400/50 bg-red-950/50 px-3 py-2 text-center text-sm text-red-300">{error}</p>}

        <div className="mt-2 flex justify-center">
          <div style={{ transform: "scale(0.7)", transformOrigin: "top center" }}>
            <GameSponsorBanner gameSlug="battleship" />
          </div>
        </div>
      </div>
    </main>
  );
}
