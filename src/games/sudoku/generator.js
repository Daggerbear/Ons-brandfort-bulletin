// src/games/sudoku/generator.js
// Makes Sudoku puzzles that have exactly ONE solution, so a correct answer is never marked wrong.
// A grid is a plain array of 81 numbers (0 = empty), row by row.

const ROW = (i) => Math.floor(i / 9);
const COL = (i) => i % 9;
const BOX = (i) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);
export const GIVENS = { easy: 40, medium: 32, hard: 26 }; // how many numbers are left on the board

const shuffled = (list, rng) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Counts solutions (stops at `limit`). Always fills the square with the fewest options first,
// which keeps it fast. `budget.n` caps the work so one nasty puzzle can never freeze the phone.
export function countSolutions(grid, limit = 2, budget = { n: 200000 }) {
  const g = grid.slice();
  const rows = new Array(9).fill(0);
  const cols = new Array(9).fill(0);
  const boxes = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    if (g[i]) {
      const bit = 1 << g[i];
      if ((rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & bit) return 0; // the numbers already clash
      rows[ROW(i)] |= bit;
      cols[COL(i)] |= bit;
      boxes[BOX(i)] |= bit;
    }
  }
  let found = 0;
  const walk = () => {
    if (found >= limit || budget.n-- <= 0) return;
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const mask = ~(rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & 0x3fe;
      let c = 0;
      for (let m = mask; m; m &= m - 1) c++;
      if (c < bestCount) {
        best = i;
        bestMask = mask;
        bestCount = c;
        if (c <= 1) break;
      }
    }
    if (best < 0) {
      found++;
      return;
    }
    for (let n = 1; n <= 9 && found < limit; n++) {
      const bit = 1 << n;
      if (!(bestMask & bit)) continue;
      g[best] = n;
      rows[ROW(best)] |= bit;
      cols[COL(best)] |= bit;
      boxes[BOX(best)] |= bit;
      walk();
      g[best] = 0;
      rows[ROW(best)] &= ~bit;
      cols[COL(best)] &= ~bit;
      boxes[BOX(best)] &= ~bit;
    }
  };
  walk();
  return found;
}

// a full, valid, random grid
export function solvedGrid(rng = Math.random) {
  const g = new Array(81).fill(0);
  const rows = new Array(9).fill(0);
  const cols = new Array(9).fill(0);
  const boxes = new Array(9).fill(0);
  const fillFrom = (i) => {
    if (i === 81) return true;
    for (const n of shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)) {
      const bit = 1 << n;
      if ((rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & bit) continue;
      g[i] = n;
      rows[ROW(i)] |= bit;
      cols[COL(i)] |= bit;
      boxes[BOX(i)] |= bit;
      if (fillFrom(i + 1)) return true;
      g[i] = 0;
      rows[ROW(i)] &= ~bit;
      cols[COL(i)] &= ~bit;
      boxes[BOX(i)] &= ~bit;
    }
    return false;
  };
  fillFrom(0);
  return g;
}

// takes numbers away one at a time, and puts one back whenever the puzzle would stop having a single answer
export function makePuzzle(solution, diff, rng = Math.random) {
  const target = GIVENS[diff] ?? GIVENS.medium;
  const puzzle = solution.slice();
  let givens = 81;
  for (const i of shuffled([...Array(81).keys()], rng)) {
    if (givens <= target) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions(puzzle, 2) !== 1) puzzle[i] = keep;
    else givens--;
  }
  return puzzle;
}

export function newPuzzle(diff, rng = Math.random) {
  const solution = solvedGrid(rng);
  return { puzzle: makePuzzle(solution, diff, rng), solution };
}
