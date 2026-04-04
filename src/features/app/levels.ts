import type { PuzzleLevel } from "./types";

// Grid coordinates: row 0 = top, col 0 = left
// Dots must be connected 1→2→3→...→N in order, filling all cells

export const LEVELS: PuzzleLevel[] = [
  {
    id: "easy-1",
    name: "Level 1",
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
    id: "easy-2",
    name: "Level 2",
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
    id: "medium-1",
    name: "Level 3",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 4, number: 2 },
      { row: 2, col: 2, number: 3 },
      { row: 4, col: 4, number: 4 },
      { row: 4, col: 0, number: 5 },
    ],
    solution: [],
  },
  {
    id: "medium-2",
    name: "Level 4",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 2, number: 1 },
      { row: 2, col: 4, number: 2 },
      { row: 4, col: 2, number: 3 },
      { row: 2, col: 0, number: 4 },
      { row: 1, col: 2, number: 5 },
    ],
    solution: [],
  },
  {
    id: "hard-1",
    name: "Level 5",
    difficulty: "HARD",
    gridSize: 6,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 5, number: 2 },
      { row: 3, col: 5, number: 3 },
      { row: 3, col: 0, number: 4 },
      { row: 5, col: 0, number: 5 },
      { row: 5, col: 5, number: 6 },
    ],
    solution: [],
  },
  {
    id: "hard-2",
    name: "Level 6",
    difficulty: "HARD",
    gridSize: 6,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 2, col: 5, number: 2 },
      { row: 1, col: 2, number: 3 },
      { row: 5, col: 0, number: 4 },
      { row: 3, col: 3, number: 5 },
      { row: 5, col: 5, number: 6 },
    ],
    solution: [],
  },
];

export const DIFFICULTY_COLORS: Record<string, string> = {
  EASY: "#00f5a0",
  MEDIUM: "#f5a623",
  HARD: "#ff4d6d",
};
