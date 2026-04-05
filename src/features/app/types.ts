export type CellType = "empty" | "path" | "dot";

export interface Cell {
  row: number;
  col: number;
}

export interface DotCell extends Cell {
  number: number;
}

export interface PuzzleLevel {
  id: string;
  name: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  gridSize: number;
  dots: DotCell[];
  solution?: Cell[] | Cell[][]; // optional: full path (Cell[]) or segments between dots (Cell[][])
}

export type Direction = "up" | "down" | "left" | "right";

export type GamePhase = "idle" | "playing" | "solved";

export interface GameState {
  level: PuzzleLevel;
  path: Cell[]; // full drawn path so far
  currentDotIndex: number; // which dot we just reached (0-based)
  phase: GamePhase;
  moves: number;
  startTime: number | null;
  elapsedMs: number;
}
