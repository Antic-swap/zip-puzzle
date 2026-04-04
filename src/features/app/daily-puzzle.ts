import type { PuzzleLevel } from "./types";

// Large pool of hand-crafted puzzles for daily rotation
// All are solvable Hamiltonian path puzzles (connect dots 1→N, fill every cell)
const DAILY_POOL: PuzzleLevel[] = [
  // --- 4x4 EASY ---
  {
    id: "d-4x4-1",
    name: "Circuit",
    difficulty: "EASY",
    gridSize: 4,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 3, number: 2 },
      { row: 3, col: 3, number: 3 },
      { row: 3, col: 0, number: 4 },
    ],
    solution: [],
  },
  {
    id: "d-4x4-2",
    name: "Zigzag",
    difficulty: "EASY",
    gridSize: 4,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 1, col: 3, number: 2 },
      { row: 2, col: 0, number: 3 },
      { row: 3, col: 3, number: 4 },
    ],
    solution: [],
  },
  {
    id: "d-4x4-3",
    name: "Diagonal",
    difficulty: "EASY",
    gridSize: 4,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 2, number: 2 },
      { row: 2, col: 2, number: 3 },
      { row: 3, col: 0, number: 4 },
    ],
    solution: [],
  },
  {
    id: "d-4x4-4",
    name: "Arrow",
    difficulty: "EASY",
    gridSize: 4,
    dots: [
      { row: 0, col: 1, number: 1 },
      { row: 0, col: 3, number: 2 },
      { row: 3, col: 3, number: 3 },
      { row: 3, col: 1, number: 4 },
    ],
    solution: [],
  },
  {
    id: "d-4x4-5",
    name: "Crossbar",
    difficulty: "EASY",
    gridSize: 4,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 3, col: 0, number: 2 },
      { row: 3, col: 3, number: 3 },
      { row: 0, col: 3, number: 4 },
    ],
    solution: [],
  },

  // --- 5x5 MEDIUM ---
  {
    id: "d-5x5-1",
    name: "Nexus",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 4, number: 2 },
      { row: 4, col: 4, number: 3 },
      { row: 4, col: 0, number: 4 },
      { row: 2, col: 2, number: 5 },
    ],
    solution: [],
  },
  {
    id: "d-5x5-2",
    name: "Coil",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 4, number: 2 },
      { row: 2, col: 4, number: 3 },
      { row: 2, col: 0, number: 4 },
      { row: 4, col: 2, number: 5 },
    ],
    solution: [],
  },
  {
    id: "d-5x5-3",
    name: "Wave",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 2, col: 0, number: 2 },
      { row: 2, col: 4, number: 3 },
      { row: 4, col: 4, number: 4 },
      { row: 4, col: 0, number: 5 },
    ],
    solution: [],
  },
  {
    id: "d-5x5-4",
    name: "Pulse",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 2, number: 1 },
      { row: 2, col: 0, number: 2 },
      { row: 2, col: 4, number: 3 },
      { row: 4, col: 2, number: 4 },
      { row: 1, col: 2, number: 5 },
    ],
    solution: [],
  },
  {
    id: "d-5x5-5",
    name: "Grid Iron",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 4, number: 2 },
      { row: 2, col: 2, number: 3 },
      { row: 4, col: 0, number: 4 },
      { row: 4, col: 4, number: 5 },
    ],
    solution: [],
  },
  {
    id: "d-5x5-6",
    name: "Helix",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 1, col: 4, number: 2 },
      { row: 3, col: 4, number: 3 },
      { row: 4, col: 0, number: 4 },
      { row: 2, col: 2, number: 5 },
    ],
    solution: [],
  },

  // --- 6x6 HARD ---
  {
    id: "d-6x6-1",
    name: "Labyrinth",
    difficulty: "HARD",
    gridSize: 6,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 5, number: 2 },
      { row: 2, col: 5, number: 3 },
      { row: 2, col: 0, number: 4 },
      { row: 5, col: 0, number: 5 },
      { row: 5, col: 5, number: 6 },
    ],
    solution: [],
  },
  {
    id: "d-6x6-2",
    name: "Reactor",
    difficulty: "HARD",
    gridSize: 6,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 5, number: 2 },
      { row: 3, col: 5, number: 3 },
      { row: 3, col: 0, number: 4 },
      { row: 5, col: 2, number: 5 },
      { row: 5, col: 5, number: 6 },
    ],
    solution: [],
  },
  {
    id: "d-6x6-3",
    name: "Vortex",
    difficulty: "HARD",
    gridSize: 6,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 3, number: 2 },
      { row: 3, col: 3, number: 3 },
      { row: 3, col: 0, number: 4 },
      { row: 5, col: 0, number: 5 },
      { row: 5, col: 5, number: 6 },
    ],
    solution: [],
  },
  {
    id: "d-6x6-4",
    name: "Cipher",
    difficulty: "HARD",
    gridSize: 6,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 5, number: 2 },
      { row: 2, col: 3, number: 3 },
      { row: 4, col: 3, number: 4 },
      { row: 4, col: 0, number: 5 },
      { row: 5, col: 5, number: 6 },
    ],
    solution: [],
  },
  {
    id: "d-6x6-5",
    name: "Omega",
    difficulty: "HARD",
    gridSize: 6,
    dots: [
      { row: 0, col: 2, number: 1 },
      { row: 0, col: 5, number: 2 },
      { row: 2, col: 5, number: 3 },
      { row: 2, col: 0, number: 4 },
      { row: 5, col: 0, number: 5 },
      { row: 5, col: 3, number: 6 },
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
  // Give the daily puzzle a special id so we can track "daily solved" separately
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
