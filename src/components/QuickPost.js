// src/components/QuickPost.js
// One-box posting for the home feed. Type first; sign-in only happens when you tap Post,
// and the text (and photo) are kept safe through the Google sign-in.
"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LangProvider";
import Avatar from "@/components/Avatar";
import { compressPhoto, uploadPhoto } from "@/lib/createHelpers";

export const DRAFT_KEY = "bb_quick_draft";
const MAX_AGE = 60 * 60 * 1000; // a saved draft is good for an hour

// The mini "if / else": read the text and decide where it belongs.
// go = one of the full forms (needs price, dates, etc.), cat = a feed post category.
const HAS = (x, re) => re.test(x);
export function detect(raw) {
  const x = raw.toLowerCase();
  if (HAS(x, /\b(te huur|to rent|for rent|to let|woonstel|huis te koop|house for sale|kamer te huur|room to rent)\b/)) return { go: "housing" };
  if (HAS(x, /\b(vacancy|vakature|hiring|werker nodig|need a worker|werk beskikbaar|soek werk|looking for work|looking for a job)\b/)) return { go: "job" };
  if (HAS(x, /\b(te koop|for sale|selling|verkoop|swap|ruil)\b/) || /\bR\s?\d{2,}/.test(raw)) return { go: "sell" };
  if (HAS(x, /\b(boeremark|braai|fundraiser|concert|konsert|tournament|toernooi|kerkdiens|market day|markdag)\b/)) return { go: "event" };
  if (HAS(x, /\b(lost|verloor|kwyt|missing|vermis)\b/)) return { cat: "lost" };
  if (HAS(x, /\b(found|gevind)\b/)) return { cat: "found" };
  if (HAS(x, /\b(happy birthday|veels geluk|verjaar|verjaarsdag)\b/)) return { cat: "birthday" };
  if (HAS(x, /\b(warning|waarskuwing|pasop|watch out|scam|careful)\b/)) return { cat: "warning" };
  if (HAS(x, /\b(thank|thanks|dankie)\b/)) return { cat: "thank_you" };
  if (HAS(x, /\b(recommend|aanbeveel|aanbeveling)\b/)) return { cat: "recommendation" };
  if (x.includes("?") || HAS(x, /^(who|where|when|how|anyone|does anyone|wie|waar|wanneer|hoe|het iemand|weet iemand)\b/)) return { cat: "question" };
  return { cat: "announcement" };
}

const FORM = {
  sell: { icon: "🛒", af: "Verkoop", en: "Sell" },
  housing: { icon: "🏠", af: "Behuising", en: "Housing" },
  job: { icon: "💼", af: "Werk", en: "Jobs" },
  event: { icon: "📅", af: "Gebeurtenis", en: "Event" },
};

const CATS = [
  { value: "question", icon: "❓", af: "Vra", en: "Ask" },
  { value: "announcement", icon: "📣", af: "Nuus", en: "News" },
  { value: "lost", icon: "🔍", af: "Verloor", en: "Lost" },
  { value: "thank_you", icon: "💜", af: "Dankie", en: "Thanks" },
  { value: "found", icon: "🙌", af: "Gevind", en: "Found" },
  { value: "warning", icon: "⚠️", af: "Pasop", en: "Warning" },
  { value: "recommendation", icon: "👍", af: "Aanbeveel", en: "Tip" },
  { value: "birthday", icon: "🎂", af: "Verjaarsdag", en: "Birthday" },
];

const T = {
  af: {
    ph: "Wat gebeur in Brandfort?",
    post: "Plaas",
    posting: "Plaas...",
    photo: "Foto",
    more: "Meer ›",
    signNote: "Een tik om met Google in te teken wanneer jy plaas. Jou woorde word bewaar.",
    looksLike: (n) => `Lyk soos ${n}. Dit werk beter met die ${n}-vorm.`,
    go: "Gaan voort",
    fail: "Kon nie plaas nie. Probeer weer.",
    big: "Hierdie foto kon nie opgelaai word nie.",
  },
  en: {
    ph: "What's happening in Brandfort?",
    post: "Post",
    posting: "Posting...",
    photo: "Photo",
    more: "More ›",
    signNote: "One tap to sign in with Google when you post. Your words are saved.",
    looksLike: (n) => `Looks like ${n}. It works best with the ${n} form.`,
    go: "Continue",
    fail: "Couldn't post. Please try again.",
    big: "That photo couldn't be uploaded.",
  },
};

const toDataUrl = (blob) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });

export default function QuickPost({ autoFocus = false }) {
  const { user, signInWithGoogle, busy } = useAuth();
  const { lang } = useLang();
  const t = T[lang] || T.en;
  const router = useRouter();
  const fileRef = useRef(null);
  const boxRef = useRef(null);
  const params = useSearchParams();

  const [text, setText] = useState("");
  const [cat, setCat] = useState("announcement");
  const [manual, setManual] = useState(false); // true once they pick a category themselves
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState(undefined); // undefined = loading, null = none

  // Signed in: load the profile name
  useEffect(() => {
    if (!user?.id) {
      setProfile(undefined);
      return;
    }
    let alive = true;
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => alive && setProfile(data || null));
    return () => {
      alive = false;
    };
  }, [user?.id]);

  // Coming back from Google: put the saved draft back in the box
  useEffect(() => {
    if (!user) return;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!d || d.type) return;
      if (Date.now() - (d.at || 0) > MAX_AGE) {
        localStorage.removeItem(DRAFT_KEY);
        return;
      }
      setText(d.text || "");
      if (d.cat) {
        setCat(d.cat);
        setManual(true);
      }
      setOpen(true);
      if (d.photo) {
        fetch(d.photo)
          .then((r) => r.blob())
          .then((b) => {
            const f = new File([b], "photo.jpg", { type: b.type || "image/jpeg" });
            setPhoto(f);
            setPreview(URL.createObjectURL(f));
          })
          .catch(() => {});
      }
    } catch {}
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // opened from the + sheet: open the box and bring up the keyboard
  useEffect(() => {
    if (!autoFocus) return;
    setOpen(true);
    const id = setTimeout(() => boxRef.current?.focus(), 250);
    return () => clearTimeout(id);
  }, [autoFocus]);

  // The big + in the bottom bar sends people here with ?post=1: open the box and focus it
  useEffect(() => {
    if (params.get("post") !== "1") return;
    setOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    const id = setTimeout(() => boxRef.current?.focus(), 350);
    router.replace("/", { scroll: false });
    return () => clearTimeout(id);
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickPhoto = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhoto(f);
    setPreview(URL.createObjectURL(f));
    setOpen(true);
  };

  const clearPhoto = () => {
    setPhoto(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  async function submit() {
    const body = text.trim();
    if (!body || sending) return;
    setError("");
    setSending(true);

    // Not signed in yet: keep what they typed, then sign in
    if (!user) {
      try {
        let photoUrl = null;
        if (photo) photoUrl = await toDataUrl(await compressPhoto(photo, 1000, 0.7));
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ text: body, cat, photo: photoUrl, at: Date.now() }));
      } catch {}
      await signInWithGoogle();
      setSending(false);
      return;
    }

    if (profile === undefined) {
      setSending(false);
      return;
    }

    // Signed in but no saved profile yet: the full form finishes the setup and keeps the text
    if (!profile?.display_name) {
      try {
        let photoUrl = null;
        if (photo) photoUrl = await toDataUrl(await compressPhoto(photo, 1000, 0.7));
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ text: body, cat, photo: photoUrl, at: Date.now() }));
      } catch {}
      router.push("/create/share");
      return;
    }

    let imageUrl = null;
    if (photo) {
      try {
        imageUrl = await uploadPhoto("posts", photo);
      } catch {
        setError(t.big);
        setSending(false);
        return;
      }
    }
    const { error: err } = await supabase
      .from("posts")
      .insert({ name: profile.display_name, category: cat, content: body, image_url: imageUrl, youtube_id: null });
    if (err) {
      setError(t.fail);
      setSending(false);
      return;
    }
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
    window.location.reload();
  }

  const guess = text.trim().length > 3 ? detect(text) : {};

  // pick the category automatically until they choose one themselves
  useEffect(() => {
    if (!manual && guess.cat) setCat(guess.cat);
  }, [guess.cat, manual]);

  async function continueToForm(type) {
    try {
      let photoUrl = null;
      if (photo) photoUrl = await toDataUrl(await compressPhoto(photo, 1000, 0.7));
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ text: text.trim(), photo: photoUrl, at: Date.now(), type }));
    } catch {}
    router.push(`/create/${type}`);
  }

  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-800 text-lg">
          {user ? <Avatar user={user} size={40} /> : "👋"}
        </span>
        <textarea
          ref={boxRef}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 600))}
          onFocus={() => setOpen(true)}
          rows={open ? 3 : 1}
          placeholder={t.ph}
          className="min-h-[42px] flex-1 resize-none rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-2.5 text-sm text-white outline-none transition placeholder:text-neutral-400 focus:border-orange-500"
        />
      </div>

      {open && (
        <div className="mt-3">
          {preview && (
            <div className="relative mb-3 overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="" className="max-h-56 w-full object-cover" />
              <button onClick={clearPhoto} className="absolute right-2 top-2 h-8 w-8 rounded-full bg-black/70 text-white">✕</button>
            </div>
          )}

          <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1">
            {CATS.map((c) => (
              <button
                key={c.value}
                onClick={() => {
                  setCat(c.value);
                  setManual(true);
                }}
                className={`flex-shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                  cat === c.value ? "border-orange-500 bg-orange-500 text-black" : "border-neutral-700 text-neutral-300"
                }`}
              >
                {c.icon} {c[lang] || c.en}
              </button>
            ))}
          </div>

          {guess.go && (
            <button
              onClick={() => continueToForm(guess.go)}
              className="mt-2 flex w-full items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-left text-xs text-amber-200 transition active:scale-[0.98]"
            >
              <span>{FORM[guess.go].icon} {t.looksLike(FORM[guess.go][lang] || FORM[guess.go].en)}</span>
              <span className="flex-shrink-0 font-bold text-amber-400">{t.go} ›</span>
            </button>
          )}

          {!user && text.trim() && <p className="mt-2 text-xs text-neutral-400">{t.signNote}</p>}
          {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              className="rounded-full border border-neutral-700 px-4 py-2.5 text-sm font-semibold text-neutral-200 transition active:scale-95"
            >
              📷 {t.photo}
            </button>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("open-create-sheet"))}
              className="rounded-full border border-neutral-700 px-4 py-2.5 text-sm font-semibold text-neutral-200 transition active:scale-95"
            >
              {t.more}
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} className="hidden" />
            <button
              onClick={submit}
              disabled={!text.trim() || sending || busy}
              className="ml-auto rounded-full bg-orange-500 px-7 py-2.5 text-sm font-black text-black shadow-[0_0_18px_rgba(249,115,22,0.35)] transition active:scale-95 disabled:opacity-40"
            >
              {sending ? t.posting : t.post}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
