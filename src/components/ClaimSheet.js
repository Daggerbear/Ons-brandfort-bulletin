// src/components/ClaimSheet.js
// Claim a business without leaving the page: search, pick yours, send the request.
"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LangProvider";

const T = {
  af: {
    title: "Maak aanspraak op jou besigheid",
    search: "Soek jou besigheid se naam",
    none: "Niks gevind nie. Is jou besigheid al geregistreer?",
    register: "Registreer my besigheid",
    owned: "Het reeds 'n eienaar",
    back: "‹ Terug",
    name: "Jou naam",
    whatsapp: "WhatsApp-nommer",
    message: "Hoe is jy aan die besigheid verbonde? Bv. Ek is die eienaar",
    send: "Stuur aanvraag",
    sending: "Stuur...",
    signin: "Teken in met Google",
    signNote: "Teken eers in sodat ons weet wie die aanvraag stuur.",
    sent: "Aanvraag gestuur. Ons kontak jou op WhatsApp.",
    already: "Jy het reeds 'n aanvraag vir hierdie besigheid gestuur.",
    limit: "Jy het te veel oop aanvrae. Wag tot ons van hulle besluit het.",
    fail: "Kon nie stuur nie. Probeer weer.",
    need: "Vul jou naam en WhatsApp-nommer in.",
    done: "Klaar",
  },
  en: {
    title: "Claim your business",
    search: "Search for your business name",
    none: "Nothing found. Is your business listed yet?",
    register: "List my business",
    owned: "Already has an owner",
    back: "‹ Back",
    name: "Your name",
    whatsapp: "WhatsApp number",
    message: "How are you connected to this business? E.g. I am the owner",
    send: "Send request",
    sending: "Sending...",
    signin: "Sign in with Google",
    signNote: "Sign in first so we know who is sending the request.",
    sent: "Request sent. We will contact you on WhatsApp.",
    already: "You already sent a request for this business.",
    limit: "You have too many open requests. Wait until we decide on them.",
    fail: "Could not send. Please try again.",
    need: "Fill in your name and WhatsApp number.",
    done: "Done",
  },
};

const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const field = "w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-3 text-sm text-white outline-none focus:border-orange-500";

export default function ClaimSheet({ onClose }) {
  const { user, signInWithGoogle } = useAuth();
  const { lang } = useLang();
  const t = T[lang] || T.en;

  const [all, setAll] = useState(null);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(null);
  const [form, setForm] = useState({ name: "", whatsapp: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase
      .from("businesses")
      .select("id, name, category, owner_id")
      .eq("Status", "approved")
      .order("name", { ascending: true })
      .then(({ data }) => setAll(data || []));
  }, []);

  useEffect(() => {
    const first = (user?.user_metadata?.given_name || user?.user_metadata?.full_name || user?.user_metadata?.name || "").split(" ")[0];
    if (first) setForm((f) => (f.name ? f : { ...f, name: first }));
  }, [user]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const results = useMemo(() => {
    if (!all) return [];
    const n = norm(q.trim());
    return (n ? all.filter((b) => norm(b.name).includes(n)) : all).slice(0, 8);
  }, [all, q]);

  async function send() {
    setError("");
    if (!form.name.trim() || !form.whatsapp.trim()) return setError(t.need);
    setBusy(true);
    const { error: err } = await supabase.from("business_claims").insert({
      business_id: picked.id,
      user_id: user.id,
      claimant_name: form.name.trim(),
      whatsapp: form.whatsapp.trim(),
      message: form.message.trim() || null,
    });
    setBusy(false);
    if (!err) return setSent(true);
    if (err.code === "23505") setError(t.already);
    else if (err.code === "42501") setError(t.limit);
    else setError(t.fail);
  }

  return (
    <div className="fixed inset-0 z-[60]">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-modal="true"
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[85vh] max-w-2xl flex-col rounded-t-3xl border border-b-0 border-neutral-800 bg-neutral-950 px-5 pt-3"
        style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="mx-auto mb-3 h-1 w-10 flex-shrink-0 rounded-full bg-neutral-700" />
        <h2 className="mb-3 flex-shrink-0 text-center text-lg font-bold text-white">{t.title}</h2>

        {sent ? (
          <div className="py-6 text-center">
            <p className="text-4xl">✅</p>
            <p className="mt-3 text-sm text-green-400">{t.sent}</p>
            <button onClick={onClose} className="mt-5 rounded-full bg-orange-500 px-8 py-2.5 text-sm font-black text-black active:scale-95">{t.done}</button>
          </div>
        ) : !picked ? (
          <>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} autoFocus className={field} />
            <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto">
              {all === null && <p className="py-4 text-center text-sm text-neutral-500">...</p>}
              {all !== null && results.length === 0 && (
                <div className="py-4 text-center">
                  <p className="text-sm text-neutral-400">{t.none}</p>
                  <a href="/create/business" className="mt-3 inline-block rounded-full border border-orange-500/60 px-5 py-2 text-sm font-semibold text-orange-300">🏪 {t.register}</a>
                </div>
              )}
              {results.map((b) => (
                <button
                  key={b.id}
                  disabled={!!b.owner_id}
                  onClick={() => setPicked(b)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 px-4 py-3 text-left transition active:scale-[0.98] disabled:opacity-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-white">{b.name}</span>
                    <span className="block truncate text-xs text-neutral-400">{b.owner_id ? `✔ ${t.owned}` : b.category}</span>
                  </span>
                  {!b.owner_id && <span className="text-orange-400">›</span>}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
            <button onClick={() => setPicked(null)} className="text-xs text-neutral-400">{t.back}</button>
            <p className="text-base font-bold text-white">{picked.name}</p>
            {!user ? (
              <>
                <p className="text-sm text-neutral-400">{t.signNote}</p>
                <button onClick={signInWithGoogle} className="w-full rounded-full bg-orange-500 py-3 text-sm font-black text-black active:scale-95">{t.signin}</button>
              </>
            ) : (
              <>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t.name} maxLength={60} className={field} />
                <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder={t.whatsapp} inputMode="tel" maxLength={20} className={field} />
                <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={t.message} rows={2} maxLength={300} className={field} />
                {error && <p className="text-sm text-red-400">{error}</p>}
                <button onClick={send} disabled={busy} className="w-full rounded-full bg-orange-500 py-3 text-sm font-black text-black active:scale-95 disabled:opacity-50">{busy ? t.sending : t.send}</button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
