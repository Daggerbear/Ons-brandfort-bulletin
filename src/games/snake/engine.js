// src/games/snake/engine.js
// Snake's rules, with no drawing in it: the board, moving, eating, speed and score.
export const COLS = 20;
export const ROWS = 20;
export const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
export const BONUS_EVERY = 6; // a golden apple after every 6 apples
export const BONUS_LIFE = 45; // steps a golden apple stays
export const COMBO_WINDOW = 14; // steps you have to grab the next apple to keep a combo

const same = (a, b) => a.x === b.x && a.y === b.y;

export function newState(rng = Math.random) {
  const s = {
    snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }],
    dir: DIRS.right,
    queue: [],
    food: null,
    bonus: null,
    score: 0,
    eaten: 0,
    combo: 0,
    since: 999,
    steps: 0,
  };
  s.food = freeCell(s, rng);
  return s;
}

// a random empty square, or null when the board is full
export function freeCell(s, rng = Math.random) {
  const free = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const c = { x, y };
      if (s.snake.some((b) => same(b, c))) continue;
      if (s.food && same(s.food, c)) continue;
      if (s.bonus && same(s.bonus, c)) continue;
      free.push(c);
    }
  }
  return free.length ? free[Math.floor(rng() * free.length)] : null;
}

export const level = (s) => Math.floor(s.eaten / 5);
// milliseconds per step: starts relaxed, gets quicker every 5 apples, never faster than 70
export const tickMs = (s) => Math.max(70, 150 - level(s) * 9);

// remember up to 2 turns, so quick swipes like up-then-left both count.
// A turn is ignored if it points the same way or straight back.
export function queueDir(s, d) {
  const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
  if (same(d, last) || (d.x === -last.x && d.y === -last.y)) return false;
  if (s.queue.length >= 2) return false;
  s.queue.push(d);
  return true;
}

// one step forward. Returns { dead, ate: null | "food" | "bonus", gained, old }
export function step(s, rng = Math.random) {
  const out = { dead: false, ate: null, gained: 0, old: s.snake };
  if (s.queue.length) s.dir = s.queue.shift();
  const h = s.snake[0];
  const head = { x: h.x + s.dir.x, y: h.y + s.dir.y };
  const ateFood = !!s.food && same(head, s.food);
  const ateBonus = !!s.bonus && same(head, s.bonus);
  const grow = ateFood || ateBonus;
  // the tail moves away this step unless you are growing, so its square is safe
  const body = grow ? s.snake : s.snake.slice(0, -1);
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || body.some((c) => same(c, head))) {
    out.dead = true;
    return out;
  }
  s.steps += 1;
  s.since += 1;
  s.snake = [head, ...body];
  if (s.bonus) {
    s.bonus.ttl -= 1;
    if (!ateBonus && s.bonus.ttl <= 0) s.bonus = null;
  }
  if (ateFood) {
    s.combo = s.since <= COMBO_WINDOW ? Math.min(s.combo + 1, 5) : 0;
    s.since = 0;
    s.eaten += 1;
    out.gained = 10 + s.combo * 2;
    s.score += out.gained;
    out.ate = "food";
    s.food = freeCell(s, rng);
    if (s.eaten % BONUS_EVERY === 0 && !s.bonus) {
      const c = freeCell(s, rng);
      if (c) s.bonus = { ...c, ttl: BONUS_LIFE };
    }
  } else if (ateBonus) {
    out.gained = 50;
    s.score += 50;
    out.ate = "bonus";
    s.bonus = null;
  }
  return out;
}

// where each segment was before the last step, so the picture can slide smoothly
export function fromPositions(snake, old) {
  return snake.map((_, i) => old[Math.min(i, old.length - 1)]);
}
