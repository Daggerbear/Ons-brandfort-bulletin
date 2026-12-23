// src/games/block-rush/engine.js
// Block Rush's rules, with no drawing in it: pieces, the 7-bag, proper rotation with wall kicks,
// lock delay, hold, ghost, line clears and scoring.
export const COLS = 10;
export const ROWS = 20;
export const KEYS = ["I", "O", "T", "S", "Z", "J", "L"];
export const LOCK_MS = 500; // how long a piece rests on the floor before it locks
export const MAX_RESETS = 15; // moving a resting piece restarts the lock timer this many times

// each shape in its first rotation, inside a small square box of size n
const BASE = {
  I: { n: 4, c: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  O: { n: 4, c: [[1, 0], [2, 0], [1, 1], [2, 1]] },
  T: { n: 3, c: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  S: { n: 3, c: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  Z: { n: 3, c: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  J: { n: 3, c: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { n: 3, c: [[2, 0], [0, 1], [1, 1], [2, 1]] },
};
const turnCW = (c, n) => c.map(([x, y]) => [n - 1 - y, x]);

// SHAPES[key][rotation] = list of [x, y] squares
export const SHAPES = {};
KEYS.forEach((k) => {
  const { n, c } = BASE[k];
  const out = [c];
  for (let i = 1; i < 4; i++) out.push(k === "O" ? c : turnCW(out[i - 1], n));
  SHAPES[k] = out;
});

// the standard wall-kick tests (written with "up" as positive, flipped when used)
const KICK = {
  JLSTZ: {
    "01": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "10": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "12": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "21": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "23": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "32": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "30": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "03": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  },
  I: {
    "01": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "10": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "12": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    "21": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "23": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "32": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "30": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "03": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  },
};

const spawn = (k) => ({ k, r: 0, x: 3, y: k === "I" ? -1 : 0 });
export const cells = (p) => SHAPES[p.k][p.r].map(([cx, cy]) => ({ x: p.x + cx, y: p.y + cy }));

export function collides(board, p) {
  return cells(p).some(({ x, y }) => x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x] !== null));
}

const emptyBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));

function bag(rng) {
  const a = KEYS.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function nextPiece(s, rng) {
  const k = s.queue.shift();
  while (s.queue.length < 7) s.queue.push(...bag(rng));
  return spawn(k);
}

export function newGame(rng = Math.random) {
  const s = {
    board: emptyBoard(), piece: null, hold: null, canHold: true, queue: [],
    score: 0, lines: 0, combo: -1, b2b: false, over: false,
    gravT: 0, lockT: 0, resets: 0, lowY: 0,
  };
  s.queue.push(...bag(rng), ...bag(rng));
  s.piece = nextPiece(s, rng);
  s.lowY = s.piece.y;
  return s;
}

export const level = (s) => 1 + Math.floor(s.lines / 10);
// milliseconds per row: 1 second at level 1, quicker every level, no faster than 30 ms
export const gravityMs = (s) => {
  const lv = Math.min(level(s), 15);
  return Math.max(30, Math.pow(0.8 - (lv - 1) * 0.007, lv - 1) * 1000);
};

export const ghostY = (s) => {
  let y = s.piece.y;
  while (!collides(s.board, { ...s.piece, y: y + 1 })) y++;
  return y;
};

const grounded = (s) => collides(s.board, { ...s.piece, y: s.piece.y + 1 });

// a successful move or turn while resting on the floor gives the player a little more time
function touchLock(s) {
  if (grounded(s)) {
    if (s.resets < MAX_RESETS) {
      s.lockT = 0;
      s.resets += 1;
    }
  } else {
    s.lockT = 0;
  }
}

export function move(s, dx) {
  if (s.over) return false;
  const p = { ...s.piece, x: s.piece.x + dx };
  if (collides(s.board, p)) return false;
  s.piece = p;
  touchLock(s);
  return true;
}

// dir: 1 = clockwise, -1 = anticlockwise. Tries the 5 standard wall kicks.
export function rotate(s, dir) {
  if (s.over || s.piece.k === "O") return false;
  const from = s.piece.r;
  const to = (from + dir + 4) % 4;
  const tests = (s.piece.k === "I" ? KICK.I : KICK.JLSTZ)[`${from}${to}`];
  for (const [kx, ky] of tests) {
    const p = { ...s.piece, r: to, x: s.piece.x + kx, y: s.piece.y - ky };
    if (!collides(s.board, p)) {
      s.piece = p;
      touchLock(s);
      return true;
    }
  }
  return false;
}

export function hold(s, rng = Math.random) {
  if (s.over || !s.canHold) return false;
  const cur = s.piece.k;
  s.piece = s.hold ? spawn(s.hold) : nextPiece(s, rng);
  s.hold = cur;
  s.canHold = false;
  s.gravT = 0;
  s.lockT = 0;
  s.resets = 0;
  s.lowY = s.piece.y;
  if (collides(s.board, s.piece)) s.over = true;
  return true;
}

// writes the piece into the board, clears full rows, scores, and brings the next piece
export function lockPiece(s, rng = Math.random) {
  const cs = cells(s.piece);
  cs.forEach(({ x, y }) => {
    if (y >= 0) s.board[y][x] = s.piece.k;
  });
  const rows = [];
  for (let y = 0; y < ROWS; y++) if (s.board[y].every((c) => c !== null)) rows.push(y);
  const cleared = rows.length;
  if (cleared) {
    s.board = s.board.filter((_, y) => !rows.includes(y));
    while (s.board.length < ROWS) s.board.unshift(Array(COLS).fill(null));
  }
  const lv = level(s);
  let gained = 0;
  let b2bBonus = false;
  if (cleared) {
    gained = [0, 100, 300, 500, 800][cleared] * lv;
    if (cleared === 4 && s.b2b) {
      gained = Math.round(gained * 1.5);
      b2bBonus = true;
    }
    s.b2b = cleared === 4;
    s.combo += 1;
    if (s.combo > 0) gained += 50 * s.combo * lv;
  } else {
    s.combo = -1;
  }
  s.score += gained;
  s.lines += cleared;
  s.canHold = true;
  s.piece = nextPiece(s, rng);
  s.gravT = 0;
  s.lockT = 0;
  s.resets = 0;
  s.lowY = s.piece.y;
  if (collides(s.board, s.piece)) s.over = true;
  return { cells: cs, rows, cleared, gained, tetris: cleared === 4, b2bBonus, combo: s.combo, over: s.over, level: level(s) };
}

export function hardDrop(s, rng = Math.random) {
  const gy = ghostY(s);
  const dist = gy - s.piece.y;
  s.piece = { ...s.piece, y: gy };
  s.score += dist * 2;
  const r = lockPiece(s, rng);
  return { ...r, dist };
}

// time passes: gravity pulls the piece down, and a resting piece locks after LOCK_MS.
// soft = the player is holding the piece down (faster fall, 1 point per row)
export function tick(s, dt, soft = false, rng = Math.random) {
  const ev = { locked: null, rows: 0 };
  if (s.over) return ev;
  const g = soft ? Math.max(25, gravityMs(s) / 20) : gravityMs(s);
  s.gravT += dt;
  while (s.gravT >= g && !grounded(s)) {
    s.gravT -= g;
    s.piece = { ...s.piece, y: s.piece.y + 1 };
    ev.rows += 1;
    if (soft) s.score += 1;
    if (s.piece.y > s.lowY) {
      s.lowY = s.piece.y;
      s.resets = 0;
    }
  }
  if (grounded(s)) {
    s.gravT = 0;
    s.lockT += dt;
    if (s.lockT >= LOCK_MS) ev.locked = lockPiece(s, rng);
  } else {
    s.lockT = 0;
  }
  return ev;
}

// ---------- saving ----------
export function snapshot(s) {
  return {
    v: 1,
    board: s.board.map((r) => r.map((c) => c || ".").join("")),
    piece: s.piece, hold: s.hold, canHold: s.canHold, queue: s.queue,
    score: s.score, lines: s.lines, combo: s.combo, b2b: s.b2b,
  };
}

// returns a game state, or null if the save looks damaged
export function fromSnapshot(d, rng = Math.random) {
  try {
    if (!d || d.v !== 1 || !Array.isArray(d.board) || d.board.length !== ROWS) return null;
    const board = d.board.map((row) => {
      if (typeof row !== "string" || row.length !== COLS) throw new Error("row");
      return row.split("").map((ch) => {
        if (ch === ".") return null;
        if (!KEYS.includes(ch)) throw new Error("cell");
        return ch;
      });
    });
    const ok = (k) => KEYS.includes(k);
    const p = d.piece;
    if (!p || !ok(p.k) || ![0, 1, 2, 3].includes(p.r) || !Number.isInteger(p.x) || !Number.isInteger(p.y)) return null;
    if (d.hold != null && !ok(d.hold)) return null;
    if (!Array.isArray(d.queue) || d.queue.length > 30 || !d.queue.every(ok)) return null;
    if (![d.score, d.lines, d.combo].every(Number.isFinite)) return null;
    const s = newGame(rng);
    s.board = board;
    s.piece = { k: p.k, r: p.r, x: p.x, y: p.y };
    if (collides(board, s.piece)) return null;
    s.hold = d.hold || null;
    s.canHold = !!d.canHold;
    s.queue = d.queue.slice();
    while (s.queue.length < 7) s.queue.push(...bag(rng));
    s.score = d.score;
    s.lines = d.lines;
    s.combo = d.combo;
    s.b2b = !!d.b2b;
    s.lowY = s.piece.y;
    return s;
  } catch {
    return null;
  }
}
