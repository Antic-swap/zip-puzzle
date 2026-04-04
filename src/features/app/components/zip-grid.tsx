"use client";

import { useRef, useCallback, useEffect, useState } from "react";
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

function getPathColor(path: Cell[], dots: DotCell[], cellIndex: number): string {
  const dotsSorted = [...dots].sort((a, b) => a.number - b.number);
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

interface PathSVGProps {
  path: Cell[];
  dots: DotCell[];
  cellSize: number;
  gap: number;
  gridSize: number;
}

function PathSVG({ path, dots, cellSize, gap, gridSize }: PathSVGProps) {
  if (path.length < 2 || cellSize === 0) return null;

  const offset = cellSize / 2;
  const thickness = Math.max(cellSize * 0.36, 8);

  const segments: { cells: Cell[]; color: string }[] = [];
  let currentColor = getPathColor(path, dots, 0);
  let currentCells: Cell[] = [path[0]];

  for (let i = 1; i < path.length; i++) {
    const color = getPathColor(path, dots, i);
    if (color === currentColor) {
      currentCells.push(path[i]);
    } else {
      segments.push({ cells: currentCells, color: currentColor });
      currentCells = [path[i - 1], path[i]];
      currentColor = color;
    }
  }
  segments.push({ cells: currentCells, color: currentColor });

  const totalSize = cellSize * gridSize + gap * (gridSize - 1);

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      style={{ width: "100%", height: "100%", overflow: "visible", zIndex: 10 }}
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
            <path
              d={d}
              fill="none"
              stroke={seg.color}
              strokeWidth={thickness + 10}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.2}
            />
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
  hintCell?: Cell | null;
  onCellPointerDown: (cell: Cell) => void;
  onCellPointerEnter: (cell: Cell) => void;
  onPointerUp: () => void;
}

export function ZipGrid({
  level,
  path,
  pathSet,
  hintCell,
  onCellPointerDown,
  onCellPointerEnter,
  onPointerUp,
}: ZipGridProps) {
  const { gridSize, dots } = level;
  const containerRef = useRef<HTMLDivElement>(null);
  const [cellSize, setCellSize] = useState(0);
  const gap = 4;

  // Measure actual container to get real cell size for SVG alignment
  useEffect(() => {
    const measure = () => {
      if (!containerRef.current) return;
      const containerWidth = containerRef.current.getBoundingClientRect().width;
      const size = Math.floor((containerWidth - gap * (gridSize - 1)) / gridSize);
      setCellSize(size);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [gridSize]);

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

  // Touch drag: resolve which cell is under the finger
  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch || !containerRef.current) return;
      const el = document.elementFromPoint(touch.clientX, touch.clientY);
      if (!el) return;
      const cellEl = el.closest("[data-cell]") as HTMLElement | null;
      if (!cellEl) return;
      const row = parseInt(cellEl.dataset.row ?? "-1");
      const col = parseInt(cellEl.dataset.col ?? "-1");
      if (row >= 0 && col >= 0) onCellPointerEnter({ row, col });
    },
    [onCellPointerEnter]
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
      if (e.pointerType === "touch") return; // handled by touchmove
      e.preventDefault();
      onCellPointerEnter({ row, col });
    },
    [onCellPointerEnter]
  );

  return (
    <div
      ref={containerRef}
      className="relative select-none touch-none w-full"
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      onTouchMove={handleTouchMove}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
        gap: `${gap}px`,
        userSelect: "none",
      }}
    >
      {/* SVG path overlay — uses measured cellSize for pixel-perfect alignment */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ zIndex: 10 }}
      >
        <PathSVG path={path} dots={dots} cellSize={cellSize} gap={gap} gridSize={gridSize} />
      </div>

      {Array.from({ length: gridSize }, (_, row) =>
        Array.from({ length: gridSize }, (_, col) => {
          const dot = getDotAtCell(row, col);
          const inPath = pathSet.has(cellKey({ row, col }));
          const color = getCellColor(row, col);
          const isLast =
            path.length > 0 && cellsEqual(path[path.length - 1], { row, col });
          const isHint = hintCell != null && hintCell.row === row && hintCell.col === col;

          return (
            <div
              key={`${row}-${col}`}
              data-cell
              data-row={row}
              data-col={col}
              className="relative rounded-lg cursor-pointer"
              style={{
                aspectRatio: "1",
                backgroundColor: isHint
                  ? "#ffffff12"
                  : inPath
                  ? `${color}1a`
                  : "#1a1a1a",
                border: isHint
                  ? "1.5px solid #ffffff60"
                  : `1.5px solid ${inPath ? `${color}50` : "#2a2a2a"}`,
                transition: "background-color 0.08s, border-color 0.08s",
                zIndex: 1,
                animation: isHint ? "hintPulse 0.7s ease-in-out infinite alternate" : undefined,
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
                      boxShadow: `0 0 14px ${NEON_COLORS[(dot.number - 1) % NEON_COLORS.length]}90`,
                      fontSize: "clamp(10px, 3.5vw, 18px)",
                    }}
                  >
                    {dot.number}
                  </div>
                </div>
              ) : null}

              {/* Pulse ring on last path cell */}
              {isLast && !dot && !isHint && (
                <div
                  className="absolute inset-0 rounded-lg pointer-events-none"
                  style={{
                    border: `2px solid ${color ?? "#00f5a0"}`,
                    opacity: 0.6,
                  }}
                />
              )}

              {/* Hint indicator */}
              {isHint && (
                <div
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  style={{ zIndex: 25 }}
                >
                  <div
                    className="rounded-full flex items-center justify-center font-bold text-black"
                    style={{
                      width: "52%",
                      height: "52%",
                      background: "radial-gradient(circle, #ffffff, #ccffee)",
                      boxShadow: "0 0 16px #ffffffa0, 0 0 32px #00f5a060",
                      fontSize: "clamp(8px, 2.5vw, 14px)",
                    }}
                  >
                    ✦
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
