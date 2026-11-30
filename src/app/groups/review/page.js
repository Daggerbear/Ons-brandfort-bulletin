// src/app/groups/review/page.js
"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { GROUP_CATS } from "@/lib/createFormsGroups";

// Moderator tool. Works for the admin and for anyone added to group_mods.
// Sign in with Google (no shared password), so the job can be handed on.

const TABS = ["pending", "approved", "hidden", "rejected", "all"];
const LABEL = { pending: "Pending", approved: "Live", hidden: "Hidden", rejected: "Rejected", all: "All" };
const COLOR = {
  pending: "text-amber-300",
  approved: "text-green-400",
  hidden: "text-red-300",
  rejected: "text-neutral-400",
};

const catOf = (value) => GROUP_CATS.find((c) => c.value === value) || GROUP_CATS[GROUP_CATS.length - 1];

export default function GroupsReview() {
  const { user, loading: authLoading, busy, signInWithGoogle } = useAuth();
  const [isMod, setIsMod] = useState(undefined); // undefined = checking
  const [tab, setTab] = useState("pending");
  const [rows, setRows] = useState(null);
  const [counts, setCounts] = useState({});
  const [working, setWorking] = useState(null);
  const [error, setError] = useState("");

  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setIsMod(undefined);
      return;
    }
    let active = true;
    supabase.rpc("is_group_mod").then(({ data, error: err }) => {
      if (active) setIsMod(!err && data === true);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const load = useCallback(async () => {
    setError("");
    let query = supabase
      .from("whatsapp_groups")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (tab !== "all") query = query.eq("status", tab);
    const { data, error: err } = await query;
    if (err) {
      setError("Couldn't load groups.");
      setRows([]);
      return;
    }
    setRows(data || []);

    const head = { count: "exact", head: true };
    const results = await Promise.all(
      ["pending", "approved", "hidden", "rejected"].map((s) =>
        supabase.from("whatsapp_groups").select("id", head).eq("status", s)
      )
    );
    setCounts({
      pending: results[0].count ?? 0,
      approved: results[1].count ?? 0,
      hidden: results[2].count ?? 0,
      rejected: results[3].count ?? 0,
    });
  }, [tab]);

  useEffect(() => {
    if (isMod) load();
  }, [isMod, load]);

  const setStatus = async (g, status) => {
    setWorking(g.id);
    setError("");
    const { error: err } = await supabase.from("whatsapp_groups").update({ status }).eq("id", g.id);
    setWorking(null);
    if (err) {
      setError("That didn't save. Are you still signed in as a moderator?");
      return;
    }
    load();
  };

  const remove = async (g) => {
    if (!window.confirm(`Delete "${g.name}" for good?`)) return;
    setWorking(g.id);
    const { error: err } = await supabase.from("whatsapp_groups").delete().eq("id", g.id);
    setWorking(null);
    if (err) {
      setError("Couldn't delete it.");
      return;
    }
    load();
  };

  if (authLoading || (user && isMod === undefined)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-neutral-500">...</main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-neutral-950 px-6 text-center text-white">
        <div className="text-5xl">🔐</div>
        <h1 className="text-2xl font-black">Group review</h1>
        <p className="max-w-xs text-sm text-neutral-400">Sign in with Google to review WhatsApp groups.</p>
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={busy}
          className="rounded-xl bg-orange-500 px-6 py-3.5 text-base font-bold text-black disabled:opacity-50"
        >
          Sign in with Google
        </button>
      </main>
    );
  }

  if (!isMod) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-neutral-950 px-6 text-center text-white">
        <div className="text-5xl">🚫</div>
        <h1 className="text-2xl font-black">No access</h1>
        <p className="max-w-xs text-sm text-neutral-400">This page is for group moderators only.</p>
        <Link href="/groups" className="text-sm text-orange-400 underline">
          Back to groups
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-4 pb-16 pt-6 text-white">
      <div className="mx-auto max-w-2xl">
        <Link href="/groups" className="text-sm text-neutral-400 hover:text-orange-400">
          ← Groups
        </Link>
        <h1 className="mt-2 text-2xl font-black">👥 Group review</h1>
        <p className="mt-1 text-xs text-neutral-500">
          Open each link first to check it is a real group that matches the name and purpose.
        </p>

        <div className="scrollbar-hide -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
          {TABS.map((tb) => (
            <button
              key={tb}
              type="button"
              onClick={() => setTab(tb)}
              aria-pressed={tab === tb}
              className={`flex-shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
                tab === tb
                  ? "border-orange-500 bg-orange-500 text-black"
                  : "border-neutral-700 bg-neutral-900 text-neutral-300"
              }`}
            >
              {LABEL[tb]}
              {tb !== "all" && counts[tb] > 0 ? ` · ${counts[tb]}` : ""}
            </button>
          ))}
        </div>

        {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
        {rows === null && <p className="mt-8 text-center text-sm text-neutral-500">Loading...</p>}
        {rows !== null && rows.length === 0 && (
          <p className="mt-8 text-center text-sm text-neutral-500">Nothing here.</p>
        )}

        <div className="mt-4 space-y-3">
          {(rows || []).map((g) => {
            const c = catOf(g.category);
            const busyRow = working === g.id;
            return (
              <article key={g.id} className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-black leading-tight">{g.name}</h2>
                    <p className="mt-0.5 text-xs text-neutral-400">
                      {c.icon} {c.en} · {g.language}
                    </p>
                  </div>
                  <span className={`flex-shrink-0 text-xs font-bold ${COLOR[g.status] || ""}`}>
                    {LABEL[g.status] || g.status}
                  </span>
                </div>

                <p className="mt-3 text-sm text-neutral-200">{g.purpose}</p>
                {g.rules && (
                  <p className="mt-2 whitespace-pre-line rounded-lg bg-neutral-950 px-3 py-2 text-xs text-neutral-400">
                    {g.rules}
                  </p>
                )}
                <p className="mt-2 text-xs text-neutral-500">
                  Admin: {g.admin_name} · 👆 {g.join_clicks} · ⚑ {g.report_count} · added{" "}
                  {new Date(g.created_at).toLocaleDateString()}
                </p>

                <a
                  href={g.invite_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 block rounded-lg border border-green-500/40 px-3 py-2 text-center text-sm font-semibold text-green-400"
                >
                  Open link to check ↗
                </a>

                <div className="mt-3 flex flex-wrap gap-2">
                  {g.status !== "approved" && (
                    <button
                      type="button"
                      disabled={busyRow}
                      onClick={() => setStatus(g, "approved")}
                      className="rounded-full bg-green-500 px-4 py-2 text-sm font-bold text-black disabled:opacity-50"
                    >
                      Approve
                    </button>
                  )}
                  {g.status !== "rejected" && (
                    <button
                      type="button"
                      disabled={busyRow}
                      onClick={() => setStatus(g, "rejected")}
                      className="rounded-full border border-neutral-600 px-4 py-2 text-sm font-semibold text-neutral-200 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  )}
                  {g.status === "approved" && (
                    <button
                      type="button"
                      disabled={busyRow}
                      onClick={() => setStatus(g, "hidden")}
                      className="rounded-full border border-red-500/50 px-4 py-2 text-sm font-semibold text-red-300 disabled:opacity-50"
                    >
                      Hide
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyRow}
                    onClick={() => remove(g)}
                    className="ml-auto rounded-full px-3 py-2 text-xs text-neutral-500 hover:text-red-400 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
