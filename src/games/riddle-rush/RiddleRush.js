// src/games/riddle-rush/RiddleRush.js
// Riddle Rush: menu, today's riddle, the leaderboard and how-to. The server does all the checking.
"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { useAuth } from "@/components/AuthProvider";
import GameSponsorBanner from "@/components/GameSponsorBanner";
import { STR } from "./strings";
import { getToday, sendGuess, getBoard, saMonth, msToNextRiddle, fmtCountdown, errKey } from "./api";

const SHARE_URL = "https://ons-brandfort-bulletin.vercel.app/games/riddle-rush";
const fill = (s, vars) => Object.keys(vars).reduce((a, k) => a.replace(`{${k}}`, vars[k]), s);
const btn = "w-full rounded-2xl border-2 px-5 py-4 text-left font-black active:translate-y-px disabled:opacity-40";
const MEDAL = ["🥇", "🥈", "🥉"];

export default function RiddleRush() {
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const T = STR[L];
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const [view, setView] = useState("menu"); // menu, play, board, help
  const [st, setSt] = useState(null);
  const [board, setBoard] = useState(null);
  const [guess, setGuess] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { text, bad }
  const [shake, setShake] = useState(0);
  const [left, setLeft] = useState(msToNextRiddle());

  const showError = useCallback((e) => setMsg({ text: T.errors[errKey(e)] || T.errors.generic, bad: true }), [T]);

  useEffect(() => {
    if (!userId) return;
    getToday().then(setSt).catch(showError);
  }, [userId, showError]);

  useEffect(() => {
    const t = setInterval(() => {
      const ms = msToNextRiddle();
      setLeft(ms);
      // midnight passed: ask the server for the new riddle
      if (ms > 86390000 && userId) getToday().then(setSt).catch(() => {});
    }, 1000);
    return () => clearInterval(t);
  }, [userId]);

  const openBoard = () => {
    setView("board");
    setBoard(null);
    getBoard(saMonth()).then((rows) => setBoard(rows || [])).catch(() => setBoard([]));
  };

  const submit = async () => {
    if (busy || !st || st.locked) return;
    if (!guess.trim()) return setMsg({ text: T.errors.empty, bad: true });
    setBusy(true);
    setMsg(null);
    try {
      const r = await sendGuess(guess);
      setSt(r);
      setGuess("");
      if (!r.correct && !r.locked) setMsg({ text: T.wrong + (r.hint ? ` ${T.wrongHint}` : ""), bad: true });
      if (!r.correct) setShake((n) => n + 1);
    } catch (e) {
      showError(e);
      getToday().then(setSt).catch(() => {});
    }
    setBusy(false);
  };

  const share = () => {
    const text = `${fill(T.shareText, { n: st.tries, p: st.points })} ${SHARE_URL}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const monthName = new Intl.DateTimeFormat(L === "af" ? "af-ZA" : "en-ZA", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${saMonth()}-01T00:00:00Z`));
  const status = !st ? T.loading : st.none ? T.noRiddle : st.solved ? fill(T.statusSolved, { p: st.points }) : st.locked ? T.statusFailed : T.statusNew;
  const statusColor = !st || st.none ? "text-slate-300" : st.solved ? "text-green-300" : st.locked ? "text-red-300" : "text-pink-200";

  return (
    <main className="fixed inset-0 z-[70] overflow-y-auto bg-[#0b0614] text-white" style={{ backgroundImage: "radial-gradient(circle at 50% 0%, rgba(168,85,247,0.28), transparent 55%), radial-gradient(circle at 90% 100%, rgba(236,72,153,0.18), transparent 50%)" }}>
      <style>{`@keyframes rrshake{0%,100%{transform:translateX(0)}20%{transform:translateX(-10px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(4px)}}@keyframes rrpop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.12)}100%{transform:scale(1);opacity:1}}`}</style>
      <div className="mx-auto flex min-h-full w-full max-w-sm flex-col gap-3 px-6 pb-10 pt-[max(env(safe-area-inset-top),20px)]">
        <button type="button" className="self-start text-sm font-bold text-slate-400" onClick={() => (view === "menu" ? router.push("/games") : setView("menu"))}>
          ‹ {T.back}
        </button>

        {view === "menu" && (
          <>
            <div className="mt-2 text-center">
              <p className="text-6xl">🧩</p>
              <h1 className="mt-1 bg-gradient-to-r from-pink-400 via-fuchsia-400 to-purple-400 bg-clip-text text-5xl font-black tracking-wide text-transparent">{T.title}</h1>
              <p className="mt-2 text-sm text-slate-400">{T.tagline}</p>
            </div>
            <div className="rounded-2xl border-2 border-fuchsia-500/50 bg-fuchsia-500/10 p-4 text-center">
              {st && st.streak > 0 && <p className="mb-1 text-sm font-black text-orange-300">🔥 {fill(T.streak, { n: st.streak })}</p>}
              <p className={`text-lg font-black ${statusColor}`}>{status}</p>
              <p className="mt-2 text-xs uppercase tracking-widest text-slate-400">{T.nextIn}</p>
              <p className="font-mono text-2xl font-black text-cyan-300">{fmtCountdown(left)}</p>
            </div>
            <button type="button" disabled={!st || st.none} onClick={() => { setMsg(null); setView("play"); }} className={`${btn} border-green-400 bg-green-500/15 text-green-300`}>
              {st && st.locked ? T.playDone : T.play}
            </button>
            <button type="button" onClick={openBoard} className={`${btn} border-yellow-300 bg-yellow-400/10 text-yellow-200`}>{T.board}</button>
            <button type="button" onClick={() => setView("help")} className={`${btn} border-purple-400 bg-purple-500/10 text-purple-200`}>{T.howTo}</button>
            <div className="mt-2 flex justify-center">
              <div style={{ transform: "scale(0.7)", transformOrigin: "top center" }}>
                <GameSponsorBanner gameSlug="riddle-rush" />
              </div>
            </div>
          </>
        )}

        {view === "play" && st && !st.none && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{T.triesLeft}</p>
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`h-4 w-4 rounded-full border-2 ${i < 3 - st.tries ? "border-pink-300 bg-pink-400" : "border-slate-600 bg-transparent"}`} />
                ))}
              </div>
            </div>
            <div key={shake} className="rounded-2xl border-2 border-fuchsia-400/70 bg-black/40 p-5 text-xl font-bold leading-snug text-fuchsia-50" style={{ boxShadow: "0 0 28px rgba(217,70,239,0.25)", animation: shake ? "rrshake .4s" : undefined }}>
              {st.text}
            </div>
            {st.hint && !st.solved && <p className="rounded-xl border border-yellow-300/40 bg-yellow-400/10 px-4 py-3 text-sm text-yellow-100">{T.hint}: {st.hint}</p>}

            {!st.locked && (
              <>
                <input
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  placeholder={T.placeholder}
                  maxLength={80}
                  autoFocus
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  className="w-full rounded-2xl border-2 border-slate-600 bg-black/50 px-4 py-4 text-center text-lg font-bold text-white outline-none focus:border-pink-300"
                />
                {msg && <p className={`text-center text-sm font-bold ${msg.bad ? "text-red-300" : "text-green-300"}`}>{msg.text}</p>}
                <button type="button" disabled={busy} onClick={submit} className={`${btn} border-pink-400 bg-pink-500/20 text-center text-pink-100`}>
                  {busy ? T.working : T.submit}
                </button>
                <p className="text-center text-xs text-slate-500">{T.triesNote}</p>
              </>
            )}

            {st.solved && (
              <div className="rounded-2xl border-2 border-green-400 bg-green-500/15 p-5 text-center" style={{ animation: "rrpop .5s" }}>
                <p className="text-4xl">🎉</p>
                <p className="text-3xl font-black text-green-300">{T.solved}</p>
                <p className="mt-1 text-xl font-black text-yellow-200">{fill(T.gain, { p: st.points })}</p>
                <p className="mt-2 text-xs text-slate-400">{T.comeBack}</p>
              </div>
            )}
            {st.locked && !st.solved && (
              <div className="rounded-2xl border-2 border-red-400/70 bg-red-500/10 p-5 text-center" style={{ animation: "rrpop .5s" }}>
                <p className="text-2xl font-black text-red-300">{T.failed}</p>
                <p className="mt-2 text-sm text-slate-300">{T.answerWas}</p>
                <p className="text-xl font-black text-white">{st.answer}</p>
                <p className="mt-2 text-xs text-slate-400">{T.comeBack}</p>
              </div>
            )}
            {st.solved && (
              <button type="button" onClick={share} className={`${btn} border-green-400 bg-green-500/20 text-center text-green-200`}>{T.share}</button>
            )}
            {st.locked && <button type="button" onClick={openBoard} className={`${btn} border-yellow-300 bg-yellow-400/10 text-center text-yellow-200`}>{T.board}</button>}
          </>
        )}

        {view === "board" && (
          <>
            <h2 className="mt-1 text-center text-2xl font-black text-yellow-200">🏆 {fill(T.boardTitle, { month: monthName })}</h2>
            {!board && <p className="text-center text-slate-400">{T.loading}</p>}
            {board && board.length === 0 && <p className="text-center text-slate-400">{T.boardEmpty}</p>}
            {board && board.length > 0 && (
              <div className="flex flex-col gap-2">
                {board.slice(0, 10).map((r) => <Row key={`${r.place}-${r.player}`} r={r} T={T} />)}
                {board.length > 10 && board.slice(10).some((r) => r.is_me) && (
                  <>
                    <p className="text-center text-slate-600">...</p>
                    {board.slice(10).filter((r) => r.is_me).map((r) => <Row key="me" r={r} T={T} />)}
                  </>
                )}
              </div>
            )}
          </>
        )}

        {view === "help" && (
          <>
            <h2 className="mt-1 text-center text-2xl font-black text-purple-200">{T.howToTitle}</h2>
            <div className="flex flex-col gap-3 rounded-2xl border-2 border-purple-400/50 bg-purple-500/10 p-4 text-sm leading-relaxed text-slate-200">
              {T.howToSteps.map((s) => <p key={s}>{s}</p>)}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function Row({ r, T }) {
  const n = Number(r.place);
  return (
    <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${r.is_me ? "border-cyan-300 bg-cyan-400/15" : "border-slate-700 bg-black/30"}`}>
      <span className="w-8 text-center text-lg font-black text-slate-300">{n <= 3 ? MEDAL[n - 1] : n}</span>
      <span className="min-w-0 flex-1 truncate font-bold">{r.player}{r.is_me && <span className="ml-2 text-xs font-black text-cyan-300">{T.you}</span>}</span>
      <span className="text-right">
        <span className="block text-lg font-black text-yellow-200">{r.points}</span>
        <span className="block text-[10px] text-slate-500">{T.pts} · {fill(T.solvedN, { n: r.solved })}</span>
      </span>
    </div>
  );
}
