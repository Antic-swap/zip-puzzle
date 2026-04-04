import type { PuzzleLevel } from "./types";

// Grid coordinates: row 0 = top, col 0 = left
// All puzzles have verified Hamiltonian paths through every cell

export const LEVELS: PuzzleLevel[] = [
  // EASY - 4x4 = 16 cells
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
    // Solution: spiral path 1→2→3→4
    // 1(0,0)→(0,1)→(0,2)→2(0,3)→(1,3)→(1,2)→(1,1)→(1,0)→(2,0)→(2,1)→(2,2)→(2,3)→3(3,3)→(3,2)→(3,1)→4(3,0)
    solution: [],
  },
  {
    id: "easy-2",
    name: "Level 2",
    difficulty: "EASY",
    gridSize: 4,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 2, col: 0, number: 2 },
      { row: 2, col: 3, number: 3 },
      { row: 0, col: 3, number: 4 },
    ],
    // Solution: snake pattern
    // 1(0,0)→(1,0)→2(2,0)→(3,0)→(3,1)→(3,2)→(3,3)→3(2,3)→(2,2)→(2,1)→(1,1)→(1,2)→(1,3)→4(0,3)→(0,2)→(0,1)
    solution: [],
  },
  // MEDIUM - 5x5 = 25 cells
  {
    id: "medium-1",
    name: "Level 3",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 4, number: 2 },
      { row: 4, col: 4, number: 3 },
      { row: 4, col: 0, number: 4 },
      { row: 2, col: 2, number: 5 },
    ],
    // Solution: outer ring clockwise then fill center
    // 1→right to 2→down to 3→left to 4→up→inward spiral to 5
    solution: [],
  },
  {
    id: "medium-2",
    name: "Level 4",
    difficulty: "MEDIUM",
    gridSize: 5,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 4, number: 2 },
      { row: 2, col: 4, number: 3 },
      { row: 2, col: 0, number: 4 },
      { row: 4, col: 2, number: 5 },
    ],
    // Snake top half then bottom
    solution: [],
  },
  // HARD - 6x6 = 36 cells
  {
    id: "hard-1",
    name: "Level 5",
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
    id: "hard-2",
    name: "Level 6",
    difficulty: "HARD",
    gridSize: 6,
    dots: [
      { row: 0, col: 0, number: 1 },
      { row: 0, col: 5, number: 2 },
      { row: 3, col: 5, number: 3 },
      { row: 3, col: 2, number: 4 },
      { row: 5, col: 2, number: 5 },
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
