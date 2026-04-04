"use client";

import { useRef, useCallback } from "react";
import type { Cell, DotCell, PuzzleLevel } from "../types";

const NEON_COLORS = [
  "#00f5a0", // cyan-green
  "#f5a623", // orange
  "#ff4d6d", // pink-red
  "#a78bfa", // purple
  "#38bdf8", // sky blue
  "#fbbf24", // yellow
  "#34d399", // emerald
  "#fb7185", // rose
];

function cellKey(cell: Cell) {
  return `${cell.row},${cell.col}`;
}

function cellsEqual(a: Cell, b: Cell) {
  return a.row === b.row && a.col === b.col;
}

function getPathColor(
  path: Cell[],
  dots: DotCell[],
  cellIndex: number
): string {
  const dotsSorted = [...dots].sort((a, b) => a.number - b.number);
  // Find which segment (between dot[i] and dot[i+1]) this cell belongs to
  let segmentIndex = 0;
  let dotsPassedSoFar = 0;

  for (let i = 0; i <= cellIndex; i++) {
    const cell = path[i];
    const dot = dots.find((d) => cellsEqual(d, cell));
    if (dot) {
      const idx = dotsSorted.findIndex((d) => d.number === dot.number);
      if (idx >= 0 && idx > dotsPassedSoFar) {
        dotsPassedSoFar = idx;
        segmentIndex = idx;
      }
    }
  }

  return NEON_COLORS[segmentIndex % NEON_COLORS.length];
}

interface PathSegmentProps {
  path: Cell[];
  dots: DotCell[];
  cellSize: number;
  gap: number;
}

function PathSVG({ path, dots, cellSize, gap }: PathSegmentProps) {
  if (path.length < 2) return null;

  const offset = cellSize / 2;
  const thickness = cellSize * 0.38;

  // Group path into color segments
  const segments: { cells: Cell[]; color: string }[] = [];
  let currentColor = getPathColor(path, dots, 0);
  let currentCells: Cell[] = [path[0]];

  for (let i = 1; i < path.length; i++) {
    const color = getPathColor(path, dots, i);
    if (color === currentColor) {
      currentCells.push(path[i]);
    } else {
      segments.push({ cells: currentCells, color: currentColor });
      currentCells = [path[i - 1], path[i]]; // overlap by 1
      currentColor = color;
    }
  }
  segments.push({ cells: currentCells, color: currentColor });

  const totalSize = cellSize * dots.length + gap * (dots.length - 1);

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      style={{ width: "100%", height: "100%", overflow: "visible" }}
    >
      {segments.map((seg, si) => {
        if (seg.cells.length < 2) return null;
        const d = seg.cells
          .map((cell, i) => {
            const x = cell.col * (cellSize + gap) + offset;
            const y = cell.row * (cellSize + gap) + offset;
            return `${i === 0 ? "M" : "L"} ${x} ${y}`;
          })
          .join(" ");
        return (
          <g key={si}>
            {/* Glow */}
            <path
              d={d}
              fill="none"
              stroke={seg.color}
              strokeWidth={thickness + 8}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.25}
            />
            {/* Main line */}
            <path
              d={d}
              fill="none"
              stroke={seg.color}
              strokeWidth={thickness}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.95}
            />
          </g>
        );
      })}
    </svg>
  );
}

interface ZipGridProps {
  level: PuzzleLevel;
  path: Cell[];
  pathSet: Set<string>;
  onCellPointerDown: (cell: Cell) => void;
  onCellPointerEnter: (cell: Cell) => void;
  onPointerUp: () => void;
}

export function ZipGrid({
  level,
  path,
  pathSet,
  onCellPointerDown,
  onCellPointerEnter,
  onPointerUp,
}: ZipGridProps) {
  const { gridSize, dots } = level;
  const containerRef = useRef<HTMLDivElement>(null);

  // Responsive cell size — fill available space
  const gap = 4;
  // We'll use CSS grid and let cells be square via aspect-ratio

  const getDotAtCell = useCallback(
    (row: number, col: number) => dots.find((d) => d.row === row && d.col === col),
    [dots]
  );

  const getPathIndexAtCell = useCallback(
    (row: number, col: number) => path.findIndex((c) => c.row === row && c.col === col),
    [path]
  );

  const getCellColor = useCallback(
    (row: number, col: number) => {
      const idx = getPathIndexAtCell(row, col);
      if (idx === -1) return null;
      return getPathColor(path, dots, idx);
    },
    [path, dots, getPathIndexAtCell]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, row: number, col: number) => {
      e.preventDefault();
      onCellPointerDown({ row, col });
    },
    [onCellPointerDown]
  );

  const handlePointerEnter = useCallback(
    (e: React.PointerEvent, row: number, col: number) => {
      e.preventDefault();
      onCellPointerEnter({ row, col });
    },
    [onCellPointerEnter]
  );

  // Estimate cell size for SVG overlay
  const estimatedCellSize = Math.floor((320 - gap * (gridSize - 1)) / gridSize);

  return (
    <div
      ref={containerRef}
      className="relative select-none touch-none"
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
        gap: `${gap}px`,
        userSelect: "none",
      }}
    >
      {/* SVG path overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ zIndex: 10 }}
      >
        <PathSVG
          path={path}
          dots={dots}
          cellSize={estimatedCellSize}
          gap={gap}
        />
      </div>

      {Array.from({ length: gridSize }, (_, row) =>
        Array.from({ length: gridSize }, (_, col) => {
          const dot = getDotAtCell(row, col);
          const inPath = pathSet.has(cellKey({ row, col }));
          const color = getCellColor(row, col);
          const isLast =
            path.length > 0 && cellsEqual(path[path.length - 1], { row, col });

          return (
            <div
              key={`${row}-${col}`}
              className="relative rounded-lg cursor-pointer"
              style={{
                aspectRatio: "1",
                backgroundColor: inPath
                  ? `${color}18`
                  : "#1a1a1a",
                border: `1.5px solid ${inPath ? `${color}40` : "#2a2a2a"}`,
                transition: "background-color 0.1s",
                zIndex: 1,
              }}
              onPointerDown={(e) => handlePointerDown(e, row, col)}
              onPointerEnter={(e) => handlePointerEnter(e, row, col)}
            >
              {dot ? (
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{ zIndex: 20 }}
                >
                  <div
                    className="flex items-center justify-center rounded-full font-bold text-black"
                    style={{
                      width: "68%",
                      height: "68%",
                      backgroundColor: NEON_COLORS[(dot.number - 1) % NEON_COLORS.length],
                      boxShadow: `0 0 12px ${NEON_COLORS[(dot.number - 1) % NEON_COLORS.length]}80`,
                      fontSize: "clamp(10px, 3vw, 16px)",
                    }}
                  >
                    {dot.number}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );
}
