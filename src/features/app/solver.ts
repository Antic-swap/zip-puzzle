import type { Cell, DotCell, PuzzleLevel } from "./types";

function cellsEqual(a: Cell, b: Cell) {
  return a.row === b.row && a.col === b.col;
}

function isAdjacent(a: Cell, b: Cell) {
  return (
    (Math.abs(a.row - b.row) === 1 && a.col === b.col) ||
    (Math.abs(a.col - b.col) === 1 && a.row === b.row)
  );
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

/**
 * Count reachable cells from `start` excluding `visited` cells (flood fill).
 */
function countReachable(
  start: Cell,
  visited: Set<string>,
  gridSize: number
): number {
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

// Per-call iteration counter — reset before each solve
let iters = 0;

// Max iterations scales with grid size: 7x7 needs much more search space
function getMaxIters(gridSize: number): number {
  // 4x4: 200k, 5x5: 500k, 6x6: 1M, 7x7: 3M
  return Math.pow(gridSize, 4) * 200;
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

  // Check completion — path must end on the last dot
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

  // Sort neighbors with smarter heuristics:
  // 1. Next expected dot first (must-visit)
  // 2. Cells with fewest free neighbors (forced moves first — Warnsdorff-like)
  // 3. Dots after that
  const nextDot = dotsSorted[dotVisitedCount];

  const sorted = [...neighbors].sort((a, b) => {
    const aIsNextDot = nextDot && cellsEqual(a, nextDot);
    const bIsNextDot = nextDot && cellsEqual(b, nextDot);
    if (aIsNextDot && !bIsNextDot) return -1;
    if (!aIsNextDot && bIsNextDot) return 1;

    // Warnsdorff: prefer cells with fewer onward options (dead-ends first)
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

    // Enforce dot order
    if (dot) {
      const nextExpected = dotsSorted[dotVisitedCount];
      if (!nextExpected || dot.number !== nextExpected.number) continue;
    }

    // Connectivity prune: after adding `next`, all unvisited cells must still be reachable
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
        if (reachable < unvisitedCount) continue; // isolated — prune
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
 * Given the current partial path, return the next cell the player should move to.
 * Returns null if no valid continuation found within iteration budget.
 *
 * Uses Warnsdorff heuristic + connectivity pruning for much better performance on 7x7 grids.
 */
export function getHintCell(currentPath: Cell[], level: PuzzleLevel): Cell | null {
  const { dots, gridSize } = level;
  const dotsSorted = [...dots].sort((a, b) => a.number - b.number);

  if (currentPath.length === 0) {
    // Always start at dot 1
    return dotsSorted[0];
  }

  if (currentPath.length === gridSize * gridSize) return null;

  // Count how many dots have been visited in order
  let dotVisitedCount = 0;
  for (const cell of currentPath) {
    const dot = getDotAtCell(dots, cell);
    if (
      dot &&
      dotVisitedCount < dotsSorted.length &&
      dot.number === dotsSorted[dotVisitedCount].number
    ) {
      dotVisitedCount++;
    }
  }

  const visited = new Set(currentPath.map((c) => `${c.row},${c.col}`));
  const pathCopy = [...currentPath];
  const maxIters = getMaxIters(gridSize);

  iters = 0;
  const result = backtrack(pathCopy, visited, dots, dotsSorted, dotVisitedCount, gridSize, maxIters);

  if (!result.found || result.path.length <= currentPath.length) return null;
  return result.path[currentPath.length];
}
