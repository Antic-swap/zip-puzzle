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
 * Used for the connectivity pruning heuristic.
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

const MAX_ITERS = 50_000;
let iters = 0;

function backtrack(
  path: Cell[],
  visited: Set<string>,
  dots: DotCell[],
  dotsSorted: DotCell[],
  dotVisitedCount: number,
  gridSize: number
): SolveResult {
  if (iters++ > MAX_ITERS) return { found: false, path: [] };

  const total = gridSize * gridSize;

  // Check completion
  if (path.length === total) {
    const last = path[path.length - 1];
    const lastDot = getDotAtCell(dots, last);
    if (lastDot && lastDot.number === dotsSorted[dotsSorted.length - 1].number) {
      return { found: true, path: [...path] };
    }
    return { found: false, path: [] };
  }

  const current = path[path.length - 1];
  const remaining = total - path.length;
  const neighbors = getNeighbors(current, gridSize).filter(
    (n) => !visited.has(`${n.row},${n.col}`)
  );

  // Connectivity heuristic: if any unvisited cell becomes isolated, prune
  for (const nb of neighbors) {
    const nbKey = `${nb.row},${nb.col}`;
    // temporarily block current + nb path direction
    const tempVisited = new Set(visited);
    tempVisited.add(nbKey);
    // Check other neighbors of current that are unvisited
    const others = neighbors.filter((x) => `${x.row},${x.col}` !== nbKey);
    // Quick reachability: ensure unvisited area is still connected from each other neighbor
  }

  // Sort neighbors: dots-first (to encourage visiting them early), then by remaining reachability
  const sorted = neighbors.sort((a, b) => {
    const aDot = getDotAtCell(dots, a);
    const bDot = getDotAtCell(dots, b);
    if (aDot && !bDot) return -1;
    if (!aDot && bDot) return 1;
    return 0;
  });

  for (const next of sorted) {
    const key = `${next.row},${next.col}`;
    const dot = getDotAtCell(dots, next);

    // Enforce dot order: if this cell is a dot, it must be the next expected dot
    if (dot) {
      const nextExpected = dotsSorted[dotVisitedCount];
      if (!nextExpected || dot.number !== nextExpected.number) continue;
    }

    // Connectivity prune: after adding `next`, can we still reach all unvisited cells?
    const tempVisited = new Set(visited);
    tempVisited.add(key);
    const unvisitedCount = total - tempVisited.size;
    if (unvisitedCount > 0) {
      // Find any unvisited cell to flood-fill from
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
        if (reachable < unvisitedCount) continue; // isolated cells exist — prune
      }
    }

    visited.add(key);
    path.push(next);
    const newDotCount = dot ? dotVisitedCount + 1 : dotVisitedCount;

    const result = backtrack(path, visited, dots, dotsSorted, newDotCount, gridSize);
    if (result.found) return result;

    path.pop();
    visited.delete(key);
  }

  return { found: false, path: [] };
}

/**
 * Given the current partial path, return the next cell the player should move to.
 * Returns null if no valid continuation exists (stuck / puzzle has no solution from here).
 *
 * Runs the solver from the current state. Limits iterations so it never hangs.
 */
export function getHintCell(currentPath: Cell[], level: PuzzleLevel): Cell | null {
  const { dots, gridSize } = level;
  const dotsSorted = [...dots].sort((a, b) => a.number - b.number);

  if (currentPath.length === 0) {
    // Hint: start at dot 1
    return dotsSorted[0];
  }

  // If path is already complete, no hint needed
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

  iters = 0;
  const result = backtrack(pathCopy, visited, dots, dotsSorted, dotVisitedCount, gridSize);

  if (!result.found || result.path.length <= currentPath.length) return null;
  return result.path[currentPath.length]; // the very next step
}
