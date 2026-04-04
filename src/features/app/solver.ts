import type { Cell, DotCell, PuzzleLevel } from "./types";

function cellsEqual(a: Cell, b: Cell) {
  return a.row === b.row && a.col === b.col;
}

function getDotAtCell(dots: DotCell[], cell: Cell): DotCell | null {
  return dots.find((d) => cellsEqual(d, cell)) ?? null;
}

function getNeighbors(cell: Cell, gridSize: number): Cell[] {
  const dirs = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];
  return dirs
    .map((d) => ({ row: cell.row + d.row, col: cell.col + d.col }))
    .filter((c) => c.row >= 0 && c.row < gridSize && c.col >= 0 && c.col < gridSize);
}

function countReachable(start: Cell, visited: Set<string>, gridSize: number): number {
  const queue: Cell[] = [start];
  const seen = new Set<string>([`${start.row},${start.col}`]);
  let count = 0;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    count++;
    for (const nb of getNeighbors(cur, gridSize)) {
      const k = `${nb.row},${nb.col}`;
      if (!visited.has(k) && !seen.has(k)) {
        seen.add(k);
        queue.push(nb);
      }
    }
  }
  return count;
}

interface SolveResult {
  found: boolean;
  path: Cell[];
}

let iters = 0;

// Scale iteration budget with grid size
function getMaxIters(gridSize: number): number {
  return Math.pow(gridSize, 4) * 300;
}

function backtrack(
  path: Cell[],
  visited: Set<string>,
  dots: DotCell[],
  dotsSorted: DotCell[],
  dotVisitedCount: number,
  gridSize: number,
  maxIters: number
): SolveResult {
  if (iters++ > maxIters) return { found: false, path: [] };

  const total = gridSize * gridSize;

  if (path.length === total) {
    const last = path[path.length - 1];
    const lastDot = getDotAtCell(dots, last);
    if (lastDot && lastDot.number === dotsSorted[dotsSorted.length - 1].number) {
      return { found: true, path: [...path] };
    }
    return { found: false, path: [] };
  }

  const current = path[path.length - 1];
  const neighbors = getNeighbors(current, gridSize).filter(
    (n) => !visited.has(`${n.row},${n.col}`)
  );

  if (neighbors.length === 0) return { found: false, path: [] };

  const nextDot = dotsSorted[dotVisitedCount];

  // Sort: next-required dot first, then Warnsdorff (fewest onward options = dead-ends first)
  const sorted = [...neighbors].sort((a, b) => {
    const aIsNext = nextDot && cellsEqual(a, nextDot);
    const bIsNext = nextDot && cellsEqual(b, nextDot);
    if (aIsNext && !bIsNext) return -1;
    if (!aIsNext && bIsNext) return 1;

    const aFree = getNeighbors(a, gridSize).filter(
      (n) => !visited.has(`${n.row},${n.col}`) && !cellsEqual(n, current)
    ).length;
    const bFree = getNeighbors(b, gridSize).filter(
      (n) => !visited.has(`${n.row},${n.col}`) && !cellsEqual(n, current)
    ).length;
    return aFree - bFree;
  });

  for (const next of sorted) {
    const key = `${next.row},${next.col}`;
    const dot = getDotAtCell(dots, next);

    if (dot) {
      const nextExpected = dotsSorted[dotVisitedCount];
      if (!nextExpected || dot.number !== nextExpected.number) continue;
    }

    // Connectivity prune
    const tempVisited = new Set(visited);
    tempVisited.add(key);
    const unvisitedCount = total - tempVisited.size;

    if (unvisitedCount > 0) {
      let seedCell: Cell | null = null;
      outer: for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          if (!tempVisited.has(`${r},${c}`)) {
            seedCell = { row: r, col: c };
            break outer;
          }
        }
      }
      if (seedCell) {
        const reachable = countReachable(seedCell, tempVisited, gridSize);
        if (reachable < unvisitedCount) continue;
      }
    }

    visited.add(key);
    path.push(next);
    const newDotCount = dot ? dotVisitedCount + 1 : dotVisitedCount;

    const result = backtrack(path, visited, dots, dotsSorted, newDotCount, gridSize, maxIters);
    if (result.found) return result;

    path.pop();
    visited.delete(key);
  }

  return { found: false, path: [] };
}

/**
 * Count dots visited in order within a path.
 */
function countDotsVisited(path: Cell[], dotsSorted: DotCell[]): number {
  let count = 0;
  for (const cell of path) {
    const dot = dotsSorted[count];
    if (dot && cellsEqual(cell, dot)) count++;
  }
  return count;
}

/**
 * Returns the hint result:
 * - { nextCell, backtracks: 0 } — just move here
 * - { nextCell, backtracks: N } — player needs to undo N steps first, nextCell is where to go after
 * - null — puzzle has no solution (shouldn't happen with valid puzzles)
 *
 * When the player's current path has no valid completion, we walk backwards
 * through their path until we find a prefix that does have a valid completion,
 * then return the correct next step from that prefix.
 */
export interface HintResult {
  nextCell: Cell;
  backtracks: number; // how many cells the player needs to undo first
}

export function getHint(currentPath: Cell[], level: PuzzleLevel): HintResult | null {
  const { dots, gridSize } = level;
  const dotsSorted = [...dots].sort((a, b) => a.number - b.number);
  const maxIters = getMaxIters(gridSize);

  // Empty path → hint to start at dot 1
  if (currentPath.length === 0) {
    return { nextCell: dotsSorted[0], backtracks: 0 };
  }

  if (currentPath.length === gridSize * gridSize) return null;

  // Try from current path first (no backtrack needed)
  // Then progressively shorten path until we find a solvable prefix
  for (let trim = 0; trim <= currentPath.length; trim++) {
    const tryPath = currentPath.slice(0, currentPath.length - trim);

    // If we've trimmed all the way back, try from just dot 1
    if (tryPath.length === 0) {
      return { nextCell: dotsSorted[0], backtracks: currentPath.length };
    }

    const visited = new Set(tryPath.map((c) => `${c.row},${c.col}`));
    const dotVisitedCount = countDotsVisited(tryPath, dotsSorted);
    const pathCopy = [...tryPath];

    iters = 0;
    const result = backtrack(pathCopy, visited, dots, dotsSorted, dotVisitedCount, gridSize, maxIters);

    if (result.found && result.path.length > tryPath.length) {
      return {
        nextCell: result.path[tryPath.length],
        backtracks: trim,
      };
    }
  }

  return null;
}

/**
 * Legacy single-cell hint (used for backward compat).
 * Returns just the next cell to move to, or null.
 */
export function getHintCell(currentPath: Cell[], level: PuzzleLevel): Cell | null {
  const hint = getHint(currentPath, level);
  return hint ? hint.nextCell : null;
}
