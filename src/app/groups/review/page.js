// src/app/groups/review/page.js
"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { GROUP_CATS } from "@/lib/createFormsGroups";

// Group manager: approve, hide, edit every detail, confirm and delete. Works for the admin and for anyone added to group_mods.
// Sign in with Google (no shared password), so the job can be handed on.

const TABS = ["pending", "approved", "hidden", "rejected", "all"];
const LABEL = { pending: "Pending", approved: "Live", hidden: "Hidden", rejected: "Rejected", all: "All" };
const COLOR = {
  pending: "text-amber-300",
  approved: "text-green-400",
  hidden: "text-red-300",
  rejected: "text-neutral-400",
};

const LANGS = [
  { value: "af", label: "Afrikaans" },
  { value: "en", label: "English" },
  { value: "both", label: "Both languages" },
];
const inputCls = "mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white outline-none focus:border-orange-500";

const catOf = (value) => GROUP_CATS.find((c) => c.value === value) || GROUP_CATS[GROUP_CATS.length - 1];

export default function GroupsReview() {
  const { user, loading: authLoading, busy, signInWithGoogle } = useAuth();
  const [isMod, setIsMod] = useState(undefined); // undefined = checking
  const [tab, setTab] = useState("pending");
  const [rows, setRows] = useState(null);
  const [counts, setCounts] = useState({});
  const [working, setWorking] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // group id being edited
  const [form, setForm] = useState({});
  const [notice, setNotice] = useState("");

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

  const startEdit = (g) => {
    setEditing(g.id);
    setError("");
    setForm({
      name: g.name || "",
      category: g.category || GROUP_CATS[GROUP_CATS.length - 1].value,
      language: g.language || "af",
      purpose: g.purpose || "",
      rules: g.rules || "",
      admin_name: g.admin_name || "",
      invite_url: g.invite_url || "",
    });
  };

  const saveEdit = async (g) => {
    const name = form.name.trim();
    const url = form.invite_url.trim();
    if (!name) return setError("The group needs a name.");
    if (!/^https:\/\//i.test(url)) return setError("The invite link must start with https://");
    setWorking(g.id);
    setError("");
    const { error: err } = await supabase
      .from("whatsapp_groups")
      .update({
        name,
        category: form.category,
        language: form.language,
        purpose: form.purpose.trim(),
        rules: form.rules.trim(),
        admin_name: form.admin_name.trim(),
        invite_url: url,
      })
      .eq("id", g.id);
    setWorking(null);
    if (err) {
      setError("That didn't save: " + (err.message || "unknown error"));
      return;
    }
    setEditing(null);
    load();
  };

  // "still active" starts the 120 day clock again
  const confirmOne = async (g) => {
    setWorking(g.id);
    const { error: err } = await supabase.from("whatsapp_groups").update({ confirmed_at: new Date().toISOString() }).eq("id", g.id);
    setWorking(null);
    if (err) return setError("Couldn't confirm it.");
    setNotice(`"${g.name}" confirmed active.`);
    load();
  };

  const confirmAll = async () => {
    if (!window.confirm("Mark every live group as still active? This restarts their 120 day timer.")) return;
    setError("");
    const { error: err } = await supabase
      .from("whatsapp_groups")
      .update({ confirmed_at: new Date().toISOString() })
      .eq("status", "approved");
    if (err) return setError("Couldn't confirm them all.");
    setNotice("All live groups confirmed active.");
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
        <h1 className="mt-2 text-2xl font-black">👥 Group manager</h1>
        <p className="mt-1 text-xs text-neutral-500">
          Open each link first to check it is a real group that matches the name and purpose. Tap Edit to change any detail.
        </p>

        <div className="scrollbar-hide -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
          {TABS.map((tb) => (
            <button
              key={tb}
              type="button"
              onClick={() => {
                setTab(tb);
                setNotice("");
                setEditing(null);
              }}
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

        {tab === "approved" && (
          <button
            type="button"
            onClick={confirmAll}
            className="mt-3 rounded-full border border-green-500/50 px-4 py-2 text-xs font-bold text-green-300"
          >
            ✓ Confirm all live groups still active
          </button>
        )}
        {notice && <p className="mt-3 text-sm text-green-300">{notice}</p>}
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
                  Admin: {g.admin_name || "not set"} · 👆 {g.join_clicks} · ⚑ {g.report_count} · added{" "}
                  {new Date(g.created_at).toLocaleDateString()} · confirmed {new Date(g.confirmed_at).toLocaleDateString()}
                </p>

                <a
                  href={g.invite_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 block rounded-lg border border-green-500/40 px-3 py-2 text-center text-sm font-semibold text-green-400"
                >
                  Open link to check ↗
                </a>

                {editing === g.id && (
                  <div className="mt-3 space-y-3 rounded-xl border border-orange-500/40 bg-neutral-950 p-3">
                    <label className="block text-xs text-neutral-400">
                      Name
                      <input className={inputCls} value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-xs text-neutral-400">
                        Category
                        <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                          {GROUP_CATS.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                              {cat.icon} {cat.en}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-xs text-neutral-400">
                        Language
                        <select className={inputCls} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
                          {LANGS.map((l) => (
                            <option key={l.value} value={l.value}>
                              {l.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label className="block text-xs text-neutral-400">
                      Description (what the group is for)
                      <textarea className={inputCls} rows={3} value={form.purpose} maxLength={500} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
                    </label>
                    <label className="block text-xs text-neutral-400">
                      Rules
                      <textarea className={inputCls} rows={3} value={form.rules} maxLength={800} onChange={(e) => setForm({ ...form, rules: e.target.value })} />
                    </label>
                    <label className="block text-xs text-neutral-400">
                      Group admin (only you see this here, it is not shown on the public page)
                      <input className={inputCls} value={form.admin_name} maxLength={60} onChange={(e) => setForm({ ...form, admin_name: e.target.value })} />
                    </label>
                    <label className="block text-xs text-neutral-400">
                      WhatsApp invite link
                      <input className={inputCls} value={form.invite_url} maxLength={200} inputMode="url" onChange={(e) => setForm({ ...form, invite_url: e.target.value })} />
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyRow}
                        onClick={() => saveEdit(g)}
                        className="rounded-full bg-orange-500 px-5 py-2 text-sm font-bold text-black disabled:opacity-50"
                      >
                        Save changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        className="rounded-full border border-neutral-600 px-5 py-2 text-sm text-neutral-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyRow}
                    onClick={() => (editing === g.id ? setEditing(null) : startEdit(g))}
                    className="rounded-full border border-orange-500/60 px-4 py-2 text-sm font-semibold text-orange-300 disabled:opacity-50"
                  >
                    ✏️ Edit
                  </button>
                  {g.status === "approved" && (
                    <button
                      type="button"
                      disabled={busyRow}
                      onClick={() => confirmOne(g)}
                      className="rounded-full border border-green-500/50 px-4 py-2 text-sm font-semibold text-green-300 disabled:opacity-50"
                    >
                      ✓ Still active
                    </button>
                  )}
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
