// src/games/sudoku/game.js
// One game of Sudoku: placing numbers, pencil notes, erasing, undo, hints, mistakes. No drawing in here.
import { newPuzzle } from "./generator";

export const MAX_MISTAKES = 3;
export const START_HINTS = 3;
export const DIFFS = ["easy", "medium", "hard"];

export const ROW = (i) => Math.floor(i / 9);
export const COL = (i) => i % 9;
export const BOX = (i) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);
export const sees = (a, b) => a !== b && (ROW(a) === ROW(b) || COL(a) === COL(b) || BOX(a) === BOX(b));
const PEERS = Array.from({ length: 81 }, (_, i) => [...Array(81).keys()].filter((j) => sees(i, j)));

function make(puzzle, solution, diff) {
  return {
    diff, puzzle, sol: solution, vals: puzzle.slice(), notes: new Array(81).fill(0),
    locked: puzzle.map((v) => v !== 0), // given numbers and hinted numbers cannot be changed
    mistakes: 0, hints: START_HINTS, hintsUsed: 0, seconds: 0, history: [],
  };
}

export function newGame(diff, rng = Math.random) {
  const { puzzle, solution } = newPuzzle(diff, rng);
  return make(puzzle, solution, diff);
}

// the same puzzle again, from the start
export function restart(s) {
  return make(s.puzzle.slice(), s.sol.slice(), s.diff);
}

export const isSolved = (s) => s.vals.every((v, i) => v === s.sol[i]);
export const filled = (s) => s.vals.filter((v, i) => v !== 0 && v === s.sol[i]).length;

// how many of each digit 1..9 are correctly on the board (index 1..9)
export function counts(s) {
  const c = new Array(10).fill(0);
  s.vals.forEach((v, i) => {
    if (v && v === s.sol[i]) c[v] += 1;
  });
  return c;
}

const bit = (n) => 1 << (n - 1);
export const hasNote = (s, i, n) => (s.notes[i] & bit(n)) !== 0;

// removing a digit from the notes of every square that can see this one
function clearPeerNotes(s, i, n, undo) {
  PEERS[i].forEach((j) => {
    if (s.notes[j] & bit(n)) {
      undo.push([j, s.notes[j]]);
      s.notes[j] &= ~bit(n);
    }
  });
}

// put number n in square i. Returns { ok, wrong, over } or null if nothing could be done.
export function place(s, i, n) {
  if (s.locked[i] || s.vals[i] === n) return null;
  const undo = [];
  s.history.push({ i, val: s.vals[i], notes: s.notes[i], undo });
  s.vals[i] = n;
  s.notes[i] = 0;
  const wrong = n !== s.sol[i];
  if (wrong) s.mistakes += 1;
  else clearPeerNotes(s, i, n, undo);
  return { wrong, over: s.mistakes >= MAX_MISTAKES, solved: isSolved(s) };
}

export function toggleNote(s, i, n) {
  if (s.locked[i] || s.vals[i] !== 0) return false;
  s.history.push({ i, val: 0, notes: s.notes[i], undo: [] });
  s.notes[i] ^= bit(n);
  return true;
}

export function erase(s, i) {
  if (s.locked[i] || (s.vals[i] === 0 && s.notes[i] === 0)) return false;
  s.history.push({ i, val: s.vals[i], notes: s.notes[i], undo: [] });
  s.vals[i] = 0;
  s.notes[i] = 0;
  return true;
}

// takes back the last move (mistakes already made stay counted)
export function undo(s) {
  const m = s.history.pop();
  if (!m) return -1;
  s.vals[m.i] = m.val;
  s.notes[m.i] = m.notes;
  m.undo.forEach(([j, notes]) => (s.notes[j] = notes));
  return m.i;
}

// reveals the correct number for square i (or a random empty or wrong square if i is not usable)
export function hint(s, i, rng = Math.random) {
  if (s.hints <= 0 || isSolved(s)) return -1;
  const open = (k) => !s.locked[k] && s.vals[k] !== s.sol[k];
  let target = i >= 0 && open(i) ? i : -1;
  if (target < 0) {
    const list = [...Array(81).keys()].filter(open);
    if (!list.length) return -1;
    target = list[Math.floor(rng() * list.length)];
  }
  s.vals[target] = s.sol[target];
  s.notes[target] = 0;
  s.locked[target] = true;
  clearPeerNotes(s, target, s.sol[target], []);
  s.hints -= 1;
  s.hintsUsed += 1;
  s.history = []; // a hint can't be undone
  return target;
}

// ---------- saving ----------
export function snapshot(s) {
  return {
    v: 1, diff: s.diff, puzzle: s.puzzle.join(""), sol: s.sol.join(""), vals: s.vals.join(""),
    notes: s.notes, locked: s.locked.map((l) => (l ? 1 : 0)).join(""),
    mistakes: s.mistakes, hints: s.hints, hintsUsed: s.hintsUsed, seconds: Math.floor(s.seconds),
  };
}

// returns a game, or null if the save looks damaged
export function fromSnapshot(d) {
  try {
    if (!d || d.v !== 1 || !DIFFS.includes(d.diff)) return null;
    const grid = (str) => {
      if (typeof str !== "string" || !/^[0-9]{81}$/.test(str)) throw new Error("grid");
      return str.split("").map(Number);
    };
    const puzzle = grid(d.puzzle);
    const sol = grid(d.sol);
    const vals = grid(d.vals);
    if (sol.some((v) => v === 0)) return null;
    if (puzzle.some((v, i) => v && v !== sol[i])) return null;
    if (vals.some((v, i) => puzzle[i] && v !== puzzle[i])) return null;
    if (!Array.isArray(d.notes) || d.notes.length !== 81 || !d.notes.every((n) => Number.isInteger(n) && n >= 0 && n < 512)) return null;
    if (typeof d.locked !== "string" || !/^[01]{81}$/.test(d.locked)) return null;
    if (![d.mistakes, d.hints, d.hintsUsed, d.seconds].every(Number.isFinite)) return null;
    if (d.mistakes < 0 || d.mistakes >= MAX_MISTAKES || d.hints < 0 || d.hints > START_HINTS) return null;
    const s = make(puzzle, sol, d.diff);
    s.vals = vals;
    s.notes = d.notes.slice();
    s.locked = d.locked.split("").map((c, i) => c === "1" || puzzle[i] !== 0);
    s.mistakes = d.mistakes;
    s.hints = d.hints;
    s.hintsUsed = d.hintsUsed;
    s.seconds = d.seconds;
    return s;
  } catch {
    return null;
  }
}
