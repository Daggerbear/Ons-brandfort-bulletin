// src/games/grid/PlaceSheets.js
// The café counter, the missions board and the town notice board.
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { sheet, btn } from "./FarmSheets";
import { today } from "./townfolk";

const GOSSIP = {
  en: ["Coffee machine's warming up. Proper orders coming soon.", "Thandi sits here at night. Says the Wi-Fi is better.", "Oom Piet swears the ground hums out past your farm.", "Tannie Sarie bakes the best rusks. Don't tell her I said so."],
  af: ["Die koffiemasjien word nog warm. Regte bestellings kom binnekort.", "Thandi sit saans hier. Sy sê die Wi-Fi is beter.", "Oom Piet sweer die grond gons daar anderkant jou plaas.", "Tannie Sarie bak die lekkerste beskuit. Moenie sê ek het so gesê nie."],
};

function missions(s, af) {
  const hearts = Object.values(s.friends).map((f) => f.hearts);
  return [
    [af ? "Maak 10 goed op jou werf skoon" : "Clear 10 things in your yard", Object.values(s.total || {}).reduce((a, b) => a + b, 0), 10],
    [af ? "Help al drie dorpsmense" : "Help all three townsfolk", hearts.filter((h) => h > 0).length, 3],
    [af ? "Kry 3 harte by iemand" : "Reach 3 hearts with someone", Math.max(0, ...hearts), 3],
    [af ? "Oes 150 gewasse" : "Harvest 150 crops", s.harvested || 0, 150],
  ];
}

function Notices({ af, save }) {
  const [events, setEvents] = useState(null);
  useEffect(() => {
    supabase
      .from("events")
      .select("id,title,date,time")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data, error }) => setEvents(error ? false : data || []));
  }, []);

  if (events === null) return <p className="text-sm text-neutral-400">{af ? "Laai..." : "Loading..."}</p>;
  if (events === false) return <p className="text-sm text-neutral-400">{af ? "Kon nie die kennisgewings laai nie." : "Couldn't load the notices."}</p>;
  if (!events.length) return <p className="text-sm text-neutral-400">{af ? "Nog geen gebeurtenisse nie." : "No events yet."}</p>;
  return events.map((e) => (
    <Link key={e.id} href={`/events/${e.id}`} onClick={save} className="mb-2 block rounded-xl border border-white/15 px-3 py-2">
      <p className="text-sm font-bold text-white">{e.title}</p>
      <p className="text-xs text-neutral-400">{[e.date, e.time].filter(Boolean).join(" · ")}</p>
    </Link>
  ));
}

export function PlaceSheet({ lang, s, dlg, close, save }) {
  const af = lang === "af";
  const title = { cafe: af ? "☕ Neon Kafee" : "☕ Neon Café", missions: af ? "🎯 Missies" : "🎯 Missions", notices: af ? "📌 Kennisgewingbord" : "📌 Notice board" }[dlg.kind];

  return (
    <div className={sheet}>
      <p className="mb-2 text-base font-black text-cyan-300">{title}</p>
      {dlg.kind === "cafe" && <p className="min-h-[48px] text-base text-white">{GOSSIP[af ? "af" : "en"][today(s) % 4]}</p>}
      {dlg.kind === "missions" &&
        missions(s, af).map(([text, have, need]) => (
          <p key={text} className="mb-1.5 flex justify-between gap-3 text-sm text-neutral-200">
            <span>{have >= need ? "✅" : "⬜"} {text}</span>
            <span className="tabular-nums text-cyan-200">{Math.min(have, need)}/{need}</span>
          </p>
        ))}
      {dlg.kind === "notices" && <Notices af={af} save={save} />}
      <button type="button" onClick={close} className={`${btn()} mt-3 w-full`}>{af ? "Klaar" : "Done"}</button>
    </div>
  );
}
