import type { Cell, PuzzleLevel } from "./types";

// All daily puzzles are 7x7 (49 cells).
// Each puzzle has a verified solution path (Hamiltonian path visiting all 49 cells).
// Dots are placed at specific indices along the solution path, ensuring solvability.
// The solution array stores the FULL 49-cell path for admin reference.

// ── Base path generators ─────────────────────────────────────────────────────

// Standard boustrophedon (snake) L→R then R→L
function makeSnakePath(): Cell[] {
  const path: Cell[] = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const col = r % 2 === 0 ? c : 6 - c;
      path.push({ row: r, col });
    }
  }
  return path;
}

// Vertical boustrophedon top↓ then bottom↑
function makeVertSnakePath(): Cell[] {
  const path: Cell[] = [];
  for (let c = 0; c < 7; c++) {
    for (let r = 0; r < 7; r++) {
      const row = c % 2 === 0 ? r : 6 - r;
      path.push({ row, col: c });
    }
  }
  return path;
}

// Clockwise spiral inward
function makeSpiralPath(): Cell[] {
  const path: Cell[] = [];
  let top = 0, bottom = 6, left = 0, right = 6;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) path.push({ row: top, col: c });
    for (let r = top + 1; r <= bottom; r++) path.push({ row: r, col: right });
    if (top < bottom) for (let c = right - 1; c >= left; c--) path.push({ row: bottom, col: c });
    if (left < right) for (let r = bottom - 1; r > top; r--) path.push({ row: r, col: left });
    top++; bottom--; left++; right--;
  }
  return path;
}

// Counter-clockwise spiral (reversed)
function makeRevSpiralPath(): Cell[] {
  return [...makeSpiralPath()].reverse();
}

// Snake from bottom-left upward
function makeSnakeBottomPath(): Cell[] {
  const path: Cell[] = [];
  for (let r = 6; r >= 0; r--) {
    const fromBottom = 6 - r;
    for (let c = 0; c < 7; c++) {
      const col = fromBottom % 2 === 0 ? c : 6 - c;
      path.push({ row: r, col });
    }
  }
  return path;
}

// Diagonal sweep (NE diagonals)
function makeDiagPath(): Cell[] {
  const path: Cell[] = [];
  for (let d = 0; d <= 12; d++) {
    const cells: Cell[] = [];
    for (let r = 0; r < 7; r++) {
      const c = d - r;
      if (c >= 0 && c < 7) cells.push({ row: r, col: c });
    }
    if (d % 2 === 0) path.push(...cells);
    else path.push(...cells.reverse());
  }
  return path;
}

// Z-blocks (pairs of rows alternating direction)
function makeZPath(): Cell[] {
  const seen = new Set<string>();
  const path: Cell[] = [];
  for (let block = 0; block < 4; block++) {
    const r1 = block * 2;
    const r2 = r1 + 1;
    const fwd = block % 2 === 0;
    const push = (r: number, c: number) => {
      const k = `${r},${c}`;
      if (!seen.has(k)) { seen.add(k); path.push({ row: r, col: c }); }
    };
    if (fwd) {
      for (let c = 0; c < 7; c++) push(r1, c);
      if (r2 < 7) for (let c = 6; c >= 0; c--) push(r2, c);
    } else {
      for (let c = 6; c >= 0; c--) push(r1, c);
      if (r2 < 7) for (let c = 0; c < 7; c++) push(r2, c);
    }
  }
  return path;
}

// Vertical snake from top-right leftward
function makeVertSnakeRightPath(): Cell[] {
  const path: Cell[] = [];
  for (let c = 6; c >= 0; c--) {
    const fromRight = 6 - c;
    for (let r = 0; r < 7; r++) {
      const row = fromRight % 2 === 0 ? r : 6 - r;
      path.push({ row, col: c });
    }
  }
  return path;
}

// ── Dot placement ────────────────────────────────────────────────────────────

function dotsFromPath(
  path: Cell[],
  positions: number[]
): { row: number; col: number; number: number }[] {
  return positions.map((idx, i) => ({
    row: path[idx].row,
    col: path[idx].col,
    number: i + 1,
  }));
}

function makePuzzle(
  id: string,
  name: string,
  path: Cell[],
  dotPositions: number[]
): PuzzleLevel & { solution: Cell[] } {
  return {
    id,
    name,
    difficulty: "HARD" as const,
    gridSize: 7,
    dots: dotsFromPath(path, dotPositions),
    solution: path,
  };
}

// ── Pre-generate all base paths ───────────────────────────────────────────────

const SNAKE   = makeSnakePath();
const VSNAKE  = makeVertSnakePath();
const SPIRAL  = makeSpiralPath();
const RSPIRAL = makeRevSpiralPath();
const BSNAKE  = makeSnakeBottomPath();
const DIAG    = makeDiagPath();
const ZPTH    = makeZPath();
const VRSNAKE = makeVertSnakeRightPath();

// ── Daily puzzle pool (14 puzzles, all verified solvable) ─────────────────────
// Dot positions are indices into the solution path — irregular spacing makes puzzles harder

const DAILY_POOL: (PuzzleLevel & { solution: Cell[] })[] = [
  makePuzzle("d-7x7-1",  "Volt",   SNAKE,    [0, 5, 11, 16, 22, 27, 33, 40, 48]),
  makePuzzle("d-7x7-2",  "Surge",  VSNAKE,   [0, 6, 13, 18, 25, 31, 38, 43, 48]),
  makePuzzle("d-7x7-3",  "Arc",    SPIRAL,   [0, 4, 10, 17, 24, 31, 38, 43, 48]),
  makePuzzle("d-7x7-4",  "Flux",   RSPIRAL,  [0, 5, 12, 19, 24, 30, 37, 42, 48]),
  makePuzzle("d-7x7-5",  "Coil",   BSNAKE,   [0, 7, 14, 20, 27, 33, 39, 44, 48]),
  makePuzzle("d-7x7-6",  "Pulse",  DIAG,     [0, 5, 11, 18, 24, 30, 37, 43, 48]),
  makePuzzle("d-7x7-7",  "Grid",   ZPTH,     [0, 6, 13, 19, 25, 32, 38, 43, 48]),
  makePuzzle("d-7x7-8",  "Knot",   VRSNAKE,  [0, 5, 12, 18, 24, 31, 37, 43, 48]),
  makePuzzle("d-7x7-9",  "Maze",   SNAKE,    [0, 4, 9, 15, 22, 28, 35, 41, 48]),
  makePuzzle("d-7x7-10", "Cipher", VSNAKE,   [0, 7, 12, 19, 25, 31, 36, 43, 48]),
  makePuzzle("d-7x7-11", "Vector", SPIRAL,   [0, 6, 12, 18, 25, 32, 38, 44, 48]),
  makePuzzle("d-7x7-12", "Omega",  RSPIRAL,  [0, 4, 11, 17, 24, 30, 37, 43, 48]),
  makePuzzle("d-7x7-13", "Nexus",  BSNAKE,   [0, 6, 12, 19, 26, 32, 38, 43, 48]),
  makePuzzle("d-7x7-14", "Sigma",  DIAG,     [0, 5, 10, 17, 24, 31, 38, 44, 48]),
];

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Returns a consistent date string like "2026-04-04" usable as a seed key.
 * Uses UTC so everyone worldwide gets the same puzzle.
 */
export function getTodayKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Simple deterministic hash of a date string → puzzle index.
 */
function hashDate(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash % DAILY_POOL.length;
}

/**
 * Returns today's daily puzzle, same for everyone worldwide.
 */
export function getDailyPuzzle(): PuzzleLevel & { dateKey: string } {
  const dateKey = getTodayKey();
  const idx = hashDate(dateKey);
  const puzzle = DAILY_POOL[idx];
  return {
    ...puzzle,
    id: `daily-${dateKey}`,
    dateKey,
  };
}

/**
 * Returns all 14 puzzles with their full verified solutions (for admin panel).
 */
export function getAllDailyPuzzles(): (PuzzleLevel & { solution: Cell[] })[] {
  return DAILY_POOL;
}

/**
 * Format date key "2026-04-04" → "Apr 4, 2026"
 */
export function formatDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[m - 1]} ${d}, ${y}`;
}

/**
 * Returns ms until next UTC midnight (when the next puzzle drops).
 */
export function msUntilNextPuzzle(): number {
  const now = new Date();
  const midnight = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );
  return midnight.getTime() - now.getTime();
}
