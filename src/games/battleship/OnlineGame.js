// src/games/battleship/OnlineGame.js
// One online match: waiting room until an opponent joins, then the full-screen game.
"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PhaserGame from "../core/PhaserGame";
import { useLang } from "@/components/LangProvider";
import { useAuth } from "@/components/AuthProvider";
import { getStoredPlayer } from "@/lib/playerAuth";
import { net, loadGame, watchGame, errKey } from "./net";
import { OSTR, errText } from "./onlineStrings";
import { makeOnlineScene } from "./OnlineScene";

const LOBBY = "/games/battleship/online";
const box = "fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#04111f] px-6 text-center text-white";
const btn = "w-full max-w-xs rounded-2xl border-2 px-4 py-4 text-base font-black active:translate-y-px";

export default function OnlineGame({ code }) {
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const O = OSTR[L];
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const [view, setView] = useState({ kind: "loading" });
  const [copied, setCopied] = useState(false);
  const stopRef = useRef(null);

  useEffect(() => {
    if (!userId) return;
    let dead = false;

    const enter = async (st) => {
      if (dead) return;
      if (st.game.status === "waiting") {
        setView({ kind: "waiting", game: st.game });
        stopRef.current = watchGame(st.game.id, async () => {
          const s = await loadGame(code);
          if (!s || dead || s.game.status === "waiting") return;
          if (stopRef.current) stopRef.current();
          stopRef.current = null;
          enter(s);
        });
        return;
      }
      let fleet = null;
      try {
        fleet = await net.myFleet(code);
      } catch {}
      if (dead) return;
      const seat = st.game.p1 === userId ? 1 : 2;
      const oppName = (seat === 1 ? st.game.p2_name : st.game.p1_name) || "?";
      setView({ kind: "play", init: { game: st.game, shots: st.shots, fleet }, seat, oppName });
    };

    (async () => {
      try {
        let st = await loadGame(code);
        if (!st) {
          // not your room yet: if somebody sent you this link, try to join it
          const name = getStoredPlayer()?.name || "";
          await net.join(code, name);
          st = await loadGame(code);
        }
        if (!st) return setView({ kind: "error", text: O.missing });
        await enter(st);
      } catch (e) {
        if (!dead) setView({ kind: "error", text: errText(L, errKey(e)) });
      }
    })();

    return () => {
      dead = true;
      if (stopRef.current) stopRef.current();
      stopRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, code]);

  const leave = () => router.push(LOBBY);

  const cancel = async () => {
    try {
      await net.forfeit(code);
    } catch {}
    leave();
  };

  if (view.kind === "play") {
    return (
      <main className="fixed inset-0 z-[70] bg-black">
        <PhaserGame
          background="#04111f"
          scenes={(Phaser) =>
            makeOnlineScene(Phaser, { lang, code, seat: view.seat, oppName: view.oppName, init: view.init, onLeave: leave })
          }
        />
      </main>
    );
  }

  if (view.kind === "waiting") {
    const link = typeof window !== "undefined" ? `${window.location.origin}/games/battleship/${view.game.code}` : "";
    const msg = `${O.shareText.replace("{code}", view.game.code)} ${link}`;
    return (
      <main className={box}>
        <p className="text-xs font-bold tracking-[0.3em] text-cyan-300">{O.roomCode}</p>
        <p className="mt-2 font-mono text-6xl font-black tracking-[0.2em] text-yellow-300">{view.game.code}</p>
        <p className="mt-6 text-lg font-bold text-cyan-100">{O.waitFriend}</p>
        <p className="mt-2 max-w-xs text-sm text-slate-400">{O.waitFriendNote}</p>
        <div className="mt-8 flex w-full flex-col items-center gap-3">
          <button
            type="button"
            className={`${btn} border-green-400 bg-green-500/20 text-green-300`}
            onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank")}
          >
            {O.share}
          </button>
          <button
            type="button"
            className={`${btn} border-cyan-400 bg-cyan-500/10 text-cyan-200`}
            onClick={() => {
              navigator.clipboard?.writeText(view.game.code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
          >
            {copied ? O.copied : O.copy}
          </button>
          <button type="button" className={`${btn} border-slate-600 text-slate-300`} onClick={cancel}>
            {O.cancel}
          </button>
        </div>
      </main>
    );
  }

  if (view.kind === "error") {
    return (
      <main className={box}>
        <p className="max-w-xs text-lg font-bold text-red-300">{view.text}</p>
        <button type="button" className={`${btn} mt-6 border-cyan-400 text-cyan-200`} onClick={leave}>
          {O.toLobby}
        </button>
      </main>
    );
  }

  return (
    <main className={box}>
      <p className="text-slate-400">{O.loading}</p>
    </main>
  );
}
