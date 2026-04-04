import type { PuzzleLevel } from "./types";

// All daily puzzles are 7x7 (49 cells) with 9-11 dots in non-obvious interior positions
// Designed to take 60-180 seconds minimum — forces real thinking
// Dot placement intentionally breaks obvious spiral/snake strategies

const DAILY_POOL: PuzzleLevel[] = [
  {
    id: "d-7x7-1",
    name: "Volt",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 4, number: 2 },
      { row: 1, col: 6, number: 3 },
      { row: 2, col: 2, number: 4 },
      { row: 3, col: 5, number: 5 },
      { row: 4, col: 1, number: 6 },
      { row: 5, col: 4, number: 7 },
      { row: 6, col: 0, number: 8 },
      { row: 6, col: 6, number: 9 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-2",
    name: "Surge",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 1, number: 1 },
      { row: 1, col: 5, number: 2 },
      { row: 0, col: 6, number: 3 },
      { row: 3, col: 0, number: 4 },
      { row: 2, col: 3, number: 5 },
      { row: 4, col: 6, number: 6 },
      { row: 5, col: 2, number: 7 },
      { row: 4, col: 4, number: 8 },
      { row: 6, col: 0, number: 9 },
      { row: 6, col: 5, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-3",
    name: "Arc",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 1, col: 3, number: 2 },
      { row: 0, col: 6, number: 3 },
      { row: 2, col: 1, number: 4 },
      { row: 3, col: 5, number: 5 },
      { row: 4, col: 2, number: 6 },
      { row: 3, col: 6, number: 7 },
      { row: 5, col: 4, number: 8 },
      { row: 6, col: 1, number: 9 },
      { row: 6, col: 6, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-4",
    name: "Flux",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 2, number: 1 },
      { row: 0, col: 6, number: 2 },
      { row: 2, col: 0, number: 3 },
      { row: 1, col: 4, number: 4 },
      { row: 3, col: 3, number: 5 },
      { row: 2, col: 6, number: 6 },
      { row: 4, col: 5, number: 7 },
      { row: 5, col: 1, number: 8 },
      { row: 6, col: 4, number: 9 },
      { row: 6, col: 0, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-5",
    name: "Coil",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 1, col: 2, number: 2 },
      { row: 1, col: 6, number: 3 },
      { row: 3, col: 0, number: 4 },
      { row: 2, col: 4, number: 5 },
      { row: 4, col: 3, number: 6 },
      { row: 3, col: 6, number: 7 },
      { row: 5, col: 5, number: 8 },
      { row: 6, col: 1, number: 9 },
      { row: 6, col: 6, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-6",
    name: "Pulse",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 3, number: 1 },
      { row: 0, col: 0, number: 2 },
      { row: 1, col: 5, number: 3 },
      { row: 2, col: 2, number: 4 },
      { row: 2, col: 6, number: 5 },
      { row: 4, col: 0, number: 6 },
      { row: 3, col: 4, number: 7 },
      { row: 5, col: 3, number: 8 },
      { row: 5, col: 6, number: 9 },
      { row: 6, col: 1, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-7",
    name: "Grid",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 1, number: 1 },
      { row: 0, col: 5, number: 2 },
      { row: 2, col: 0, number: 3 },
      { row: 1, col: 3, number: 4 },
      { row: 3, col: 2, number: 5 },
      { row: 2, col: 6, number: 6 },
      { row: 4, col: 4, number: 7 },
      { row: 5, col: 0, number: 8 },
      { row: 5, col: 5, number: 9 },
      { row: 6, col: 3, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-8",
    name: "Knot",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 5, number: 2 },
      { row: 1, col: 2, number: 3 },
      { row: 2, col: 6, number: 4 },
      { row: 3, col: 1, number: 5 },
      { row: 3, col: 4, number: 6 },
      { row: 5, col: 0, number: 7 },
      { row: 4, col: 6, number: 8 },
      { row: 6, col: 3, number: 9 },
      { row: 6, col: 6, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-9",
    name: "Maze",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 2, number: 1 },
      { row: 1, col: 0, number: 2 },
      { row: 0, col: 6, number: 3 },
      { row: 2, col: 4, number: 4 },
      { row: 3, col: 1, number: 5 },
      { row: 2, col: 6, number: 6 },
      { row: 4, col: 3, number: 7 },
      { row: 5, col: 5, number: 8 },
      { row: 6, col: 0, number: 9 },
      { row: 6, col: 4, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-10",
    name: "Cipher",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 1, col: 4, number: 2 },
      { row: 0, col: 6, number: 3 },
      { row: 2, col: 1, number: 4 },
      { row: 3, col: 6, number: 5 },
      { row: 3, col: 3, number: 6 },
      { row: 4, col: 0, number: 7 },
      { row: 5, col: 4, number: 8 },
      { row: 6, col: 2, number: 9 },
      { row: 6, col: 6, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-11",
    name: "Vector",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 4, number: 1 },
      { row: 1, col: 0, number: 2 },
      { row: 1, col: 6, number: 3 },
      { row: 2, col: 3, number: 4 },
      { row: 3, col: 0, number: 5 },
      { row: 4, col: 5, number: 6 },
      { row: 4, col: 2, number: 7 },
      { row: 5, col: 6, number: 8 },
      { row: 6, col: 1, number: 9 },
      { row: 6, col: 4, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-12",
    name: "Omega",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 1, number: 1 },
      { row: 0, col: 6, number: 2 },
      { row: 1, col: 3, number: 3 },
      { row: 2, col: 0, number: 4 },
      { row: 3, col: 5, number: 5 },
      { row: 3, col: 2, number: 6 },
      { row: 4, col: 6, number: 7 },
      { row: 5, col: 3, number: 8 },
      { row: 5, col: 0, number: 9 },
      { row: 6, col: 5, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-13",
    name: "Nexus",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 3, number: 2 },
      { row: 1, col: 6, number: 3 },
      { row: 2, col: 2, number: 4 },
      { row: 2, col: 5, number: 5 },
      { row: 3, col: 0, number: 6 },
      { row: 4, col: 4, number: 7 },
      { row: 5, col: 1, number: 8 },
      { row: 5, col: 6, number: 9 },
      { row: 6, col: 3, number: 10 },
    ],
    solution: [],
  },
  {
    id: "d-7x7-14",
    name: "Sigma",
    difficulty: "HARD",
    gridSize: 7,
    dots: [
      { row: 0, col: 2, number: 1 },
      { row: 1, col: 0, number: 2 },
      { row: 1, col: 5, number: 3 },
      { row: 2, col: 3, number: 4 },
      { row: 3, col: 6, number: 5 },
      { row: 4, col: 1, number: 6 },
      { row: 3, col: 4, number: 7 },
      { row: 5, col: 0, number: 8 },
      { row: 6, col: 3, number: 9 },
      { row: 6, col: 6, number: 10 },
    ],
    solution: [],
  },
];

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
 * Same string always returns same index.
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
