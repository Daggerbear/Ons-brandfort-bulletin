// src/app/groups/page.js
"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LangProvider";
import { GROUP_CATS } from "@/lib/createFormsGroups";

const EXPIRE_DAYS = 120; // a group drops off the list this long after its owner last confirmed it
const WARN_DAYS = 90; // owners are nudged to confirm after this long
const DAY = 86400000;

const text = {
  af: {
    title: "WhatsApp-groepe",
    tagline: "Vind die dorp se groepe en sluit aan.",
    add: "Plaas jou groep",
    search: "Soek 'n groep...",
    all: "Alles",
    join: "Sluit aan op WhatsApp",
    admin: "Admin",
    rules: "Reëls",
    report: "Rapporteer",
    reportWhy: "Wat is die probleem?",
    reasons: { dead: "Skakel werk nie", spam: "Strooipos", unsafe: "Onveilig", other: "Iets anders" },
    thanks: "Dankie, ons kyk daarna.",
    reportFail: "Kon nie rapporteer nie. Probeer weer.",
    signInReport: "Teken in om te rapporteer",
    taps: "klikke",
    langs: { af: "Afrikaans", en: "Engels", both: "Albei tale" },
    empty: "Nog geen groepe hier nie. Wees die eerste om joune te plaas!",
    noMatch: "Geen groepe pas by jou soektog nie.",
    loading: "Laai...",
    failed: "Kon nie die groepe laai nie.",
    mine: "My groepe",
    status: { pending: "Wag vir goedkeuring", approved: "Aktief", hidden: "Weggesteek (gerapporteer)", rejected: "Afgekeur" },
    expired: "Verval, bevestig om weer te wys",
    confirm: "Nog aktief ✓",
    confirmNote: "Bevestig dat hierdie groep nog aktief is, anders verdwyn dit binnekort van die lys.",
    remove: "Verwyder",
    removeAsk: "Verwyder hierdie groep van die Bulletin?",
    note: "Groepe word deur plaaslike mense geplaas en deur ons nagegaan. Die Bulletin bestuur nie hierdie groepe nie.",
  },
  en: {
    title: "WhatsApp Groups",
    tagline: "Find the town's groups and join in.",
    add: "Add your group",
    search: "Search for a group...",
    all: "All",
    join: "Join on WhatsApp",
    admin: "Admin",
    rules: "Rules",
    report: "Report",
    reportWhy: "What's the problem?",
    reasons: { dead: "Link doesn't work", spam: "Spam", unsafe: "Unsafe", other: "Something else" },
    thanks: "Thanks, we'll look into it.",
    reportFail: "Couldn't report. Please try again.",
    signInReport: "Sign in to report",
    taps: "taps",
    langs: { af: "Afrikaans", en: "English", both: "Both languages" },
    empty: "No groups here yet. Be the first to add yours!",
    noMatch: "No groups match your search.",
    loading: "Loading...",
    failed: "Couldn't load the groups.",
    mine: "My groups",
    status: { pending: "Waiting for approval", approved: "Live", hidden: "Hidden (reported)", rejected: "Rejected" },
    expired: "Expired, confirm to show it again",
    confirm: "Still active ✓",
    confirmNote: "Confirm this group is still active, or it will drop off the list soon.",
    remove: "Remove",
    removeAsk: "Remove this group from the Bulletin?",
    note: "Groups are added by local people and checked by us. The Bulletin does not run these groups.",
  },
};

const catOf = (value) => GROUP_CATS.find((c) => c.value === value) || GROUP_CATS[GROUP_CATS.length - 1];

export default function GroupsPage() {
  const { lang } = useLang();
  const t = text[lang];
  const { user, signInWithGoogle } = useAuth();

  const [groups, setGroups] = useState(null); // null = loading
  const [failed, setFailed] = useState(false);
  const [mine, setMine] = useState([]);
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [openRules, setOpenRules] = useState(null);
  const [reporting, setReporting] = useState(null);
  const [reportMsg, setReportMsg] = useState({}); // id -> "thanks" | "fail"

  const loadGroups = useCallback(async () => {
    const cutoff = new Date(Date.now() - EXPIRE_DAYS * DAY).toISOString();
    const { data, error } = await supabase
      .from("whatsapp_groups")
      .select("id, name, purpose, category, language, rules, admin_name, invite_url, join_clicks, created_at")
      .eq("status", "approved")
      .gte("confirmed_at", cutoff)
      .order("join_clicks", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) {
      setFailed(true);
      setGroups([]);
      return;
    }
    setFailed(false);
    setGroups(data || []);
  }, []);

  const userId = user?.id;
  const loadMine = useCallback(async () => {
    if (!userId) {
      setMine([]);
      return;
    }
    const { data } = await supabase
      .from("whatsapp_groups")
      .select("id, name, status, confirmed_at, join_clicks, report_count")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });
    setMine(data || []);
  }, [userId]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);
  useEffect(() => {
    loadMine();
  }, [loadMine]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (groups || []).filter((g) => {
      if (cat !== "all" && g.category !== cat) return false;
      if (!needle) return true;
      return `${g.name} ${g.purpose}`.toLowerCase().includes(needle);
    });
  }, [groups, cat, q]);

  const tapJoin = (g) => {
    // fire and forget, the link itself opens in a new tab
    supabase.rpc("group_click", { p_id: g.id }).then(() => {});
  };

  const sendReport = async (g, reason) => {
    const { error } = await supabase.rpc("group_report", { p_id: g.id, p_reason: reason });
    setReportMsg((m) => ({ ...m, [g.id]: error ? "fail" : "thanks" }));
    setReporting(null);
  };

  const confirmActive = async (g) => {
    await supabase.rpc("group_confirm", { p_id: g.id });
    loadMine();
    loadGroups();
  };

  const removeMine = async (g) => {
    if (!window.confirm(t.removeAsk)) return;
    await supabase.from("whatsapp_groups").delete().eq("id", g.id);
    loadMine();
    loadGroups();
  };

  const ageDays = (iso) => (Date.now() - new Date(iso).getTime()) / DAY;

  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <header
        className="border-b border-emerald-900/60 px-6 pb-8 pt-8 text-center"
        style={{ background: "radial-gradient(circle at 30% 20%, #064e3b, #022c22 70%)" }}
      >
        <div className="mb-2 text-5xl">👥</div>
        <h1 className="text-4xl font-black tracking-tight text-emerald-400">{t.title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-300">{t.tagline}</p>
        <Link
          href="/create/group"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-emerald-400"
        >
          ＋ {t.add}
        </Link>
      </header>

      <div className="mx-auto max-w-2xl px-4 pb-10">
        {mine.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-400">{t.mine}</h2>
            <div className="space-y-2">
              {mine.map((g) => {
                const age = ageDays(g.confirmed_at);
                const expired = g.status === "approved" && age > EXPIRE_DAYS;
                const nudge = g.status === "approved" && age > WARN_DAYS;
                return (
                  <div key={g.id} className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="min-w-0 flex-1 truncate text-sm font-semibold">{g.name}</p>
                      <span className="flex-shrink-0 rounded-full bg-neutral-800 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-300">
                        {expired ? t.expired : t.status[g.status] || g.status}
                      </span>
                    </div>
                    {nudge && <p className="mt-1.5 text-xs text-amber-300">{t.confirmNote}</p>}
                    <div className="mt-2 flex gap-2">
                      {(nudge || expired) && (
                        <button
                          type="button"
                          onClick={() => confirmActive(g)}
                          className="rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-bold text-black"
                        >
                          {t.confirm}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeMine(g)}
                        className="rounded-full border border-neutral-700 px-3 py-1.5 text-xs text-neutral-300 hover:border-red-500"
                      >
                        {t.remove}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className="sticky top-14 z-20 -mx-4 mt-5 border-b border-neutral-900 bg-neutral-950/95 px-4 pb-3 pt-3 backdrop-blur">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value.slice(0, 60))}
            placeholder={t.search}
            className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-base text-white placeholder-neutral-500 outline-none focus:border-emerald-500"
          />
          <div className="scrollbar-hide -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
            {[{ value: "all", icon: "", af: t.all, en: t.all }, ...GROUP_CATS].map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCat(c.value)}
                aria-pressed={cat === c.value}
                className={`flex-shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  cat === c.value
                    ? "border-emerald-400 bg-emerald-500 text-black"
                    : "border-neutral-700 bg-neutral-900 text-neutral-300 hover:border-emerald-500"
                }`}
              >
                {c.icon && <span className="mr-1">{c.icon}</span>}
                {c[lang]}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {groups === null && <p className="py-10 text-center text-sm text-neutral-500">{t.loading}</p>}
          {failed && <p role="alert" className="py-10 text-center text-sm text-red-300">{t.failed}</p>}
          {groups !== null && !failed && groups.length === 0 && (
            <p className="py-10 text-center text-sm text-neutral-400">{t.empty}</p>
          )}
          {groups !== null && groups.length > 0 && shown.length === 0 && (
            <p className="py-10 text-center text-sm text-neutral-400">{t.noMatch}</p>
          )}

          {shown.map((g) => {
            const c = catOf(g.category);
            return (
              <article key={g.id} className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-2xl">
                    {c.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-black leading-tight text-white">{g.name}</h3>
                    <p className="mt-0.5 text-[11px] font-semibold text-emerald-400">
                      {c[lang]} · {t.langs[g.language] || g.language}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-neutral-200">{g.purpose}</p>

                <p className="mt-2 text-xs text-neutral-500">
                  {t.admin}: {g.admin_name}
                  {g.join_clicks > 0 && <span> · 👆 {g.join_clicks} {t.taps}</span>}
                </p>

                {g.rules && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => setOpenRules(openRules === g.id ? null : g.id)}
                      className="text-xs font-semibold text-emerald-400"
                    >
                      {openRules === g.id ? "▾" : "▸"} {t.rules}
                    </button>
                    {openRules === g.id && (
                      <p className="mt-1.5 whitespace-pre-line rounded-lg bg-neutral-950 px-3 py-2 text-xs text-neutral-300">
                        {g.rules}
                      </p>
                    )}
                  </div>
                )}

                <a
                  href={g.invite_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => tapJoin(g)}
                  className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-green-500 py-3.5 text-sm font-black text-black transition hover:bg-green-400 active:scale-[0.98]"
                >
                  💬 {t.join}
                </a>

                <div className="mt-2 text-right">
                  {reportMsg[g.id] ? (
                    <span className={`text-xs ${reportMsg[g.id] === "thanks" ? "text-emerald-400" : "text-red-300"}`}>
                      {reportMsg[g.id] === "thanks" ? t.thanks : t.reportFail}
                    </span>
                  ) : reporting === g.id ? (
                    <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-left">
                      <p className="mb-2 text-xs text-neutral-400">{t.reportWhy}</p>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(t.reasons).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => sendReport(g, key)}
                            className="rounded-full border border-neutral-700 px-3 py-1.5 text-xs text-neutral-200 hover:border-red-500"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : user ? (
                    <button type="button" onClick={() => setReporting(g.id)} className="text-xs text-neutral-500 hover:text-red-300">
                      ⚑ {t.report}
                    </button>
                  ) : (
                    <button type="button" onClick={signInWithGoogle} className="text-xs text-neutral-500 hover:text-emerald-400">
                      ⚑ {t.signInReport}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-[11px] leading-relaxed text-neutral-600">{t.note}</p>
      </div>
    </main>
  );
}
