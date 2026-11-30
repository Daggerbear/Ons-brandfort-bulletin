// src/games/brick-breaker/levels.js
// Level layouts. Each row is 10 characters: . empty, 1 2 3 = brick strength, X = explosive brick.
export const COLS = 10;

const PATTERNS = [
  ["1111111111", "1111111111", "1111111111", "1111111111"],
  ["....22....", "...1111...", "..111111..", ".11111111.", "1111111111"],
  ["1.1.1.1.1.", ".1.1.1.1.1", "1.1.1.1.1.", ".1.1.1.1.1", "1.1.1.1.1."],
  ["2222222222", "1.1.1.1.1.", "1.1.1.1.1.", "1.1.1.1.1.", "1111111111"],
  ["....XX....", "...1111...", "..112211..", ".11222211.", "..112211..", "...1111...", "....XX...."],
  ["3333333333", "1111111111", "2222222222", "1111111111"],
  ["1X1X1X1X1X", "X1X1X1X1X1", "1X1X1X1X1X", "2222222222"],
  ["3333333333", "3........3", "3.222222.3", "3.2XXXX2.3", "3.222222.3"],
];

export const PATTERN_COUNT = PATTERNS.length;

// bricks for a level number (1, 2, 3 ...). Later rounds make every brick one hit tougher (up to 3).
export function buildLevel(n) {
  const rows = PATTERNS[(n - 1) % PATTERNS.length];
  const bonus = Math.floor((n - 1) / PATTERNS.length);
  const out = [];
  rows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === ".") return;
      if (ch === "X") out.push({ c, r, hp: 1, max: 1, type: "X" });
      else {
        const hp = Math.min(3, Number(ch) + bonus);
        out.push({ c, r, hp, max: hp, type: "n" });
      }
    });
  });
  return out;
}
