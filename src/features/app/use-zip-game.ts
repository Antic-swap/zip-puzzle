"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { Cell, PuzzleLevel, DotCell } from "./types";
import { getHint } from "./solver";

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

function isPathComplete(path: Cell[], dots: DotCell[], gridSize: number) {
  if (path.length !== gridSize * gridSize) return false;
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
  const [hintCell, setHintCell] = useState<Cell | null>(null);
  const [hintCount, setHintCount] = useState(0);
  const [hintCooldown, setHintCooldown] = useState(0);
  const [hintMessage, setHintMessage] = useState<string | null>(null);

  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isDraggingRef = useRef(false);
  const phaseRef = useRef<"idle" | "playing" | "solved">("idle");
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintCooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Keep latest path in a ref so hint callback can read it without stale closure
  const pathRef = useRef<Cell[]>([]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    pathRef.current = path;
  }, [path]);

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

  // Reset when level changes
  useEffect(() => {
    setPath([]);
    setPhase("idle");
    phaseRef.current = "idle";
    setMoves(0);
    setElapsedMs(0);
    setHintCell(null);
    setHintCount(0);
    setHintCooldown(0);
    setHintMessage(null);
    startTimeRef.current = null;
    isDraggingRef.current = false;
    pathRef.current = [];
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    if (hintCooldownRef.current) clearInterval(hintCooldownRef.current);
  }, [level.id]);

  const clearHint = useCallback(() => {
    setHintCell(null);
    setHintMessage(null);
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
  }, []);

  const startCooldown = useCallback(() => {
    const COOLDOWN_SECS = 10;
    setHintCooldown(COOLDOWN_SECS);
    if (hintCooldownRef.current) clearInterval(hintCooldownRef.current);
    let remaining = COOLDOWN_SECS;
    hintCooldownRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        setHintCooldown(0);
        if (hintCooldownRef.current) clearInterval(hintCooldownRef.current);
      } else {
        setHintCooldown(remaining);
      }
    }, 1000);
  }, []);

  const reset = useCallback(() => {
    setPath([]);
    setPhase("idle");
    phaseRef.current = "idle";
    setMoves(0);
    setElapsedMs(0);
    setHintCell(null);
    setHintCooldown(0);
    setHintMessage(null);
    startTimeRef.current = null;
    isDraggingRef.current = false;
    pathRef.current = [];
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    if (hintCooldownRef.current) clearInterval(hintCooldownRef.current);
  }, []);

  const undo = useCallback(() => {
    clearHint();
    setPath((prev) => {
      if (prev.length <= 1) return [];
      return prev.slice(0, -1);
    });
  }, [clearHint]);

  const requestHint = useCallback(() => {
    if (hintCooldown > 0) return;

    clearHint();
    const current = pathRef.current;
    const hint = getHint(current, level);
    if (!hint) return;

    setHintCount((c) => c + 1);
    startCooldown();

    if (hint.backtracks > 0) {
      // Dead end — tell player to undo, show how many steps back
      setHintMessage(`↩ Undo ${hint.backtracks} step${hint.backtracks > 1 ? "s" : ""} — wrong path!`);
      // Still highlight where to go after undoing
      setHintCell(hint.nextCell);
    } else {
      setHintCell(hint.nextCell);
    }

    // Auto-dismiss after 3s
    hintTimerRef.current = setTimeout(() => {
      setHintCell(null);
      setHintMessage(null);
    }, 3000);
  }, [level, clearHint, startCooldown, hintCooldown]);

  const tryAddCell = useCallback(
    (cell: Cell) => {
      // Clear hint when player moves
      clearHint();

      setPath((prev) => {
        const { dots, gridSize } = level;
        const dotsSorted = [...dots].sort((a, b) => a.number - b.number);

        if (prev.length === 0) {
          const dot = getDotAtCell(dots, cell);
          if (!dot || dot.number !== dotsSorted[0].number) return prev;
          if (phaseRef.current === "idle") {
            setPhase("playing");
            phaseRef.current = "playing";
          }
          setMoves((m) => m + 1);
          return [cell];
        }

        const last = prev[prev.length - 1];
        if (!isAdjacent(last, cell)) return prev;

        // Backtrack if cell already in path
        const existingIdx = prev.findIndex((c) => cellsEqual(c, cell));
        if (existingIdx !== -1) {
          return prev.slice(0, existingIdx + 1);
        }

        // Enforce dot order
        const dot = getDotAtCell(dots, cell);
        if (dot) {
          let visitedCount = 0;
          for (const c of prev) {
            const d = getDotAtCell(dots, c);
            if (
              d &&
              visitedCount < dotsSorted.length &&
              d.number === dotsSorted[visitedCount].number
            ) {
              visitedCount++;
            }
          }
          const nextExpected = dotsSorted[visitedCount];
          if (!nextExpected || dot.number !== nextExpected.number) {
            return prev;
          }
        }

        const newPath = [...prev, cell];
        setMoves((m) => m + 1);

        if (isPathComplete(newPath, dots, gridSize)) {
          setTimeout(() => {
            setPhase("solved");
            phaseRef.current = "solved";
          }, 50);
        } else if (phaseRef.current === "idle") {
          setPhase("playing");
          phaseRef.current = "playing";
        }

        return newPath;
      });
    },
    [level, clearHint]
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

  const pathSet = new Set(path.map(cellKey));

  return {
    path,
    pathSet,
    phase,
    moves,
    elapsedMs,
    hintCell,
    hintCount,
    hintCooldown,
    hintMessage,
    reset,
    undo,
    requestHint,
    startDrag,
    continueDrag,
    endDrag,
  };
}
