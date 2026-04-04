"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { Cell, GameState, PuzzleLevel, DotCell } from "./types";

function cellKey(cell: Cell) {
  return `${cell.row},${cell.col}`;
}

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

function getAllCells(gridSize: number): Cell[] {
  const cells: Cell[] = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      cells.push({ row: r, col: c });
    }
  }
  return cells;
}

function isPathComplete(path: Cell[], dots: DotCell[], gridSize: number) {
  if (path.length !== gridSize * gridSize) return false;
  // Check dots visited in order
  const dotsSorted = [...dots].sort((a, b) => a.number - b.number);
  let dotIdx = 0;
  for (const cell of path) {
    const dot = getDotAtCell(dots, cell);
    if (dot) {
      if (dotIdx < dotsSorted.length && dot.number === dotsSorted[dotIdx].number) {
        dotIdx++;
      } else if (dot.number !== dotsSorted[dotIdx - 1]?.number) {
        return false;
      }
    }
  }
  return dotIdx === dotsSorted.length;
}

export function useZipGame(level: PuzzleLevel) {
  const [path, setPath] = useState<Cell[]>([]);
  const [phase, setPhase] = useState<"idle" | "playing" | "solved">("idle");
  const [moves, setMoves] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isDraggingRef = useRef(false);

  const pathSet = new Set(path.map(cellKey));

  // Timer
  useEffect(() => {
    if (phase === "playing") {
      if (!startTimeRef.current) startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setElapsedMs(Date.now() - (startTimeRef.current ?? Date.now()));
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  const reset = useCallback(() => {
    setPath([]);
    setPhase("idle");
    setMoves(0);
    setElapsedMs(0);
    startTimeRef.current = null;
    isDraggingRef.current = false;
  }, []);

  const undo = useCallback(() => {
    setPath((prev) => {
      if (prev.length <= 1) return [];
      return prev.slice(0, -1);
    });
  }, []);

  // Get the current "expected next dot" in sequence
  function getExpectedNextDot(currentPath: Cell[]): DotCell {
    const dotsSorted = [...level.dots].sort((a, b) => a.number - b.number);
    // Count how many dots have been visited in order
    let dotIdx = 0;
    for (const cell of currentPath) {
      const dot = getDotAtCell(level.dots, cell);
      if (dot && dotIdx < dotsSorted.length && dot.number === dotsSorted[dotIdx].number) {
        dotIdx++;
      }
    }
    return dotsSorted[Math.min(dotIdx, dotsSorted.length - 1)];
  }

  const tryAddCell = useCallback(
    (cell: Cell) => {
      setPath((prev) => {
        const { dots, gridSize } = level;
        const dotsSorted = [...dots].sort((a, b) => a.number - b.number);

        // Starting fresh
        if (prev.length === 0) {
          const dot = getDotAtCell(dots, cell);
          if (!dot || dot.number !== dotsSorted[0].number) return prev;
          return [cell];
        }

        const last = prev[prev.length - 1];
        if (!isAdjacent(last, cell)) return prev;

        // Already in path — backtrack
        const existingIdx = prev.findIndex((c) => cellsEqual(c, cell));
        if (existingIdx !== -1) {
          return prev.slice(0, existingIdx + 1);
        }

        // Check we're not skipping a dot
        const dot = getDotAtCell(dots, cell);
        if (dot) {
          // Count visited dots in order up to now
          let visitedCount = 0;
          for (const c of prev) {
            const d = getDotAtCell(dots, c);
            if (d && visitedCount < dotsSorted.length && d.number === dotsSorted[visitedCount].number) {
              visitedCount++;
            }
          }
          // The next expected dot
          const nextExpected = dotsSorted[visitedCount];
          // If this is a dot but not the next expected, block
          if (!nextExpected || dot.number !== nextExpected.number) {
            // Unless it's a dot we already passed — that would have been handled by backtrack above
            return prev;
          }
        }

        const newPath = [...prev, cell];

        // Check win
        if (isPathComplete(newPath, dots, gridSize)) {
          setTimeout(() => setPhase("solved"), 50);
        } else if (phase === "idle") {
          setPhase("playing");
        }

        setMoves((m) => m + 1);
        return newPath;
      });
    },
    [level, phase]
  );

  const startDrag = useCallback(
    (cell: Cell) => {
      isDraggingRef.current = true;
      tryAddCell(cell);
    },
    [tryAddCell]
  );

  const continueDrag = useCallback(
    (cell: Cell) => {
      if (!isDraggingRef.current) return;
      tryAddCell(cell);
    },
    [tryAddCell]
  );

  const endDrag = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  return {
    path,
    pathSet,
    phase,
    moves,
    elapsedMs,
    reset,
    undo,
    startDrag,
    continueDrag,
    endDrag,
    tryAddCell,
  };
}
