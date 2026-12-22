// src/games/battleship/net.js
// Online Battleship: talks to the server. The server checks every move and
// never sends you the other player's ships.
import { supabase } from "@/lib/supabase";

const rpc = async (fn, args) => {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message || "error");
  return data;
};

export const net = {
  active: () => rpc("bs_active"),
  create: (name, isPublic = false) => rpc("bs_create", { p_name: name, p_public: isPublic }),
  join: (code, name) => rpc("bs_join", { p_code: code, p_name: name }),
  find: (name) => rpc("bs_find", { p_name: name }),
  place: (code, ships) =>
    rpc("bs_place", { p_code: code, p_ships: ships.map((s) => ({ id: s.id, x: s.x, y: s.y, h: s.h })) }),
  myFleet: (code) => rpc("bs_my_fleet", { p_code: code }),
  fire: (code, x, y) => rpc("bs_fire", { p_code: code, p_x: x, p_y: y }),
  forfeit: (code) => rpc("bs_forfeit", { p_code: code }),
  claim: (code) => rpc("bs_claim_timeout", { p_code: code }),
};

// the match row and every shot so far (you can only read matches you are in)
export async function loadGame(code) {
  const { data: game } = await supabase
    .from("bs_games")
    .select("*")
    .eq("code", String(code || "").toUpperCase())
    .maybeSingle();
  if (!game) return null;
  const { data: shots } = await supabase
    .from("bs_shots")
    .select("n, seat, x, y, hit, sunk")
    .eq("game_id", game.id)
    .order("n", { ascending: true });
  return { game, shots: shots || [] };
}

// calls onChange when the match changes. Live updates, plus a slow check every 3 seconds
// in case a live message gets lost. Returns a function that stops it.
export function watchGame(gameId, onChange) {
  let stopped = false;
  const ping = () => {
    if (!stopped) onChange();
  };
  const channel = supabase
    .channel(`bs-${gameId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "bs_games", filter: `id=eq.${gameId}` }, ping)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "bs_shots", filter: `game_id=eq.${gameId}` }, ping)
    .subscribe();
  const timer = setInterval(() => {
    if (typeof document === "undefined" || document.visibilityState === "visible") ping();
  }, 3000);
  const onShow = () => {
    if (document.visibilityState === "visible") ping();
  };
  document.addEventListener("visibilitychange", onShow);
  return () => {
    stopped = true;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onShow);
    supabase.removeChannel(channel);
  };
}

// the server's error codes, as the key of a line in strings.js
const KNOWN = ["sign_in", "in_game", "no_game", "full", "expired", "not_your_turn", "too_early", "already_shot", "bad_fleet", "not_in_game", "not_playing", "not_placing", "already_placed", "bad_cell"];
export const errKey = (e) => {
  const m = String(e?.message || e || "");
  return KNOWN.find((k) => m.includes(k)) || "generic";
};
