// src/games/grid/discover.js
// How each rare thing is found, the hint for it, and granting it.
import { supabase } from "@/lib/supabase";
import { RARES } from "./rares";
import { OBJECTS } from "./clearing";
import { SEASONS, seasonOf, seasonWork } from "./seasons";
import { hourOf, nowOf } from "./engine";

// secrets: [test(player, hour), English hint, Afrikaans hint]
const near = (s, x, y) => Math.hypot(s.x - x, s.y - y) < 90;
const night = (h) => h >= 22 || h < 4;
const SECRETS = {
  tower: [(s, h) => night(h) && near(s, 1180, 815), "Something crackles by the radio tower late at night.", "Iets kraak laatnag by die radiotoring."],
  cafe: [(s, h) => night(h) && s.x >= 6000 && s.x < 6480, "The café has a regular who only comes out late.", "Die kafee het 'n gereelde gas wat net laat uitkom."],
  corner: [(s) => s.x > 3950 && s.x < 4900 && s.y > 1700, "Walk to the furthest corner of your land.", "Stap na die verste hoek van jou grond."],
  bed: [(s, h) => night(h) && near(s, 5272, 400), "Stand by your bed when the town is asleep.", "Staan by jou bed wanneer die dorp slaap."],
  market: [(s, h) => h >= 5 && h < 7 && near(s, 1200, 1190), "Be at the market as the sun comes up.", "Wees by die mark wanneer die son opkom."],
  hall: [(s) => s.x > 7340 && s.x < 7500 && s.y < 320, "Look in the far corner of the Town Hall.", "Kyk in die verste hoek van die Stadhuis."],
};
const WHO = { piet: "Oom Piet", sarie: "Tannie Sarie", thandi: "Thandi" };
const CLEAR = { weed: ["grass patches", "graspolle"], rock: ["rocks", "klippe"], stump: ["stumps", "stompe"], tree: ["trees", "bome"] };
const STAT = { harvested: ["Harvest", "Oes", "crops", "gewasse"], sold: ["Sell", "Verkoop", "crops", "gewasse"], earned: ["Earn", "Verdien", "coins", "munte"] };

export function progress(s, r) {
  if (r.how === "friend") return s.friends?.[r.what]?.hearts || 0;
  if (r.how === "clear") return (s.total?.[r.what] || 0) + OBJECTS.filter((o) => o.type === r.what && s.cleared[o.key] === 1).length;
  if (r.how === "mine") return s.deepest || 0;
  if (r.how === "season") return seasonOf(s) === r.what ? seasonWork(s) : 0;
  if (r.how === "stat") return s[r.what] || 0;
  return SECRETS[r.what][0](s, hourOf(nowOf(s))) ? 1 : 0;
}

export function hint(s, r, af) {
  if (r.how === "secret") return SECRETS[r.what][af ? 2 : 1];
  const have = `${Math.min(progress(s, r), r.need)}/${r.need}`;
  if (r.how === "season") {
    const [, icon, en, a] = SEASONS[r.what];
    return af ? `${icon} Net in ${a}: maak ${have} goed skoon` : `${icon} ${en} only: clear ${have} things`;
  }
  if (r.how === "mine") return af ? `Bereik vloer ${have} in die myn` : `Reach floor ${have} in the mine`;
  if (r.how === "friend") return af ? `${have} harte by ${WHO[r.what]}` : `${have} hearts with ${WHO[r.what]}`;
  if (r.how === "clear") return af ? `Maak ${have} ${CLEAR[r.what][1]} skoon` : `Clear ${have} ${CLEAR[r.what][0]}`;
  const [en, a, unit, eenheid] = STAT[r.what];
  return af ? `${a} ${have} ${eenheid}` : `${en} ${have} ${unit}`;
}

// look for one new discovery at a time; returns true while busy
export async function discover(store) {
  const s = store.s;
  if (store.dialog) return;
  const r = RARES.find((x) => !s.inv?.[x.id] && progress(s, x) >= x.need);
  if (!r) return;
  if (store.api) {
    const { data, error } = await supabase.rpc("grid_item_discover", { p_item: r.id });
    if (error) return;
    s.inv = data;
  } else s.inv = { ...s.inv, [r.id]: 1 };
  store.dialog = { kind: "found", id: r.id };
  store.sfx?.push("pop");
}
