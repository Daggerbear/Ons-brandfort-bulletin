// src/games/riddle-rush/api.js
// Riddle Rush talks to the server. The server picks the riddle, counts the tries and gives the points.
import { supabase } from "@/lib/supabase";

const rpc = async (fn, args) => {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message || "error");
  return data;
};

export const getToday = () => rpc("riddle_today");
export const sendGuess = (guess) => rpc("riddle_guess", { p_guess: guess });
export const getBoard = (month) => rpc("riddle_board", { p_month: month, p_limit: 50 });

// South Africa is UTC+2 all year, so its clock is just the UTC clock plus 2 hours
const SA_OFFSET = 2 * 3600000;
export const saMonth = () => new Date(Date.now() + SA_OFFSET).toISOString().slice(0, 7);
export const msToNextRiddle = () => 86400000 - ((Date.now() + SA_OFFSET) % 86400000);
export const fmtCountdown = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
};

const KNOWN = ["sign_in", "empty", "locked", "no_riddle"];
export const errKey = (e) => {
  const m = String(e?.message || e || "");
  return KNOWN.find((k) => m.includes(k)) || "generic";
};
