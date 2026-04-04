"use client";

import { useState, useCallback } from "react";
import type { DotCell } from "@/features/app/types";
import {
  publishPuzzle,
  restorePuzzle,
  deletePuzzle,
  type CustomPuzzle,
} from "@/db/actions/custom-puzzle-actions";

const NEON_COLORS = [
  "#00f5a0", "#f5a623", "#ff4d6d", "#a78bfa",
  "#38bdf8", "#fbbf24", "#34d399", "#fb7185",
];

const GRID_SIZE = 7;

interface PuzzleBuilderProps {
  history: CustomPuzzle[];
  onPublished: () => void;
  showToast: (msg: string, ok: boolean) => void;
}

export function PuzzleBuilder({ history, onPublished, showToast }: PuzzleBuilderProps) {
  const [view, setView] = useState<"build" | "history">("build");
  const [dots, setDots] = useState<DotCell[]>([]);
  const [name, setName] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);

  const activePuzzle = history.find((p) => p.isActive) ?? null;

  const getDotAt = useCallback(
    (row: number, col: number) => dots.find((d) => d.row === row && d.col === col),
    [dots]
  );

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      const existing = getDotAt(row, col);
      if (existing) {
        // Remove this dot and renumber all after it
        const filtered = dots
          .filter((d) => !(d.row === row && d.col === col))
          .map((d) => ({ ...d, number: d.number > existing.number ? d.number - 1 : d.number }));
        setDots(filtered);
      } else {
        // Add next number
        setDots((prev) => [...prev, { row, col, number: prev.length + 1 }]);
      }
    },
    [dots, getDotAt]
  );

  const clearGrid = () => setDots([]);

  const handlePublish = async () => {
    if (dots.length < 2) {
      showToast("Place at least 2 dots first", false);
      return;
    }
    const puzzleName = name.trim() || `Puzzle ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
    setPublishing(true);
    const result = await publishPuzzle({ name: puzzleName, gridSize: GRID_SIZE, dots });
    if (result.success) {
      showToast(`"${puzzleName}" is now live! ✓`, true);
      setDots([]);
      setName("");
      onPublished();
    } else {
      showToast(result.error ?? "Publish failed", false);
    }
    setPublishing(false);
  };

  const handleRestore = async (puzzle: CustomPuzzle) => {
    setRestoring(puzzle.id);
    const result = await restorePuzzle(puzzle.id);
    if (result.success) {
      showToast(`"${puzzle.name}" restored as active ✓`, true);
      onPublished();
    } else {
      showToast("Restore failed", false);
    }
    setRestoring(null);
  };

  const handleDelete = async (puzzle: CustomPuzzle) => {
    if (puzzle.isActive) {
      showToast("Can't delete the active puzzle", false);
      return;
    }
    const result = await deletePuzzle(puzzle.id);
    if (result.success) {
      showToast(`"${puzzle.name}" deleted`, true);
      onPublished();
    } else {
      showToast("Delete failed", false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Active puzzle banner */}
      {activePuzzle && (
        <div
          className="rounded-2xl px-4 py-3 flex items-center gap-3"
          style={{ backgroundColor: "#00f5a010", border: "1.5px solid #00f5a040" }}
        >
          <div className="w-2 h-2 rounded-full bg-[#00f5a0] shrink-0" style={{ boxShadow: "0 0 6px #00f5a0" }} />
          <div className="flex-1 min-w-0">
            <div className="text-[#00f5a0] text-xs font-bold">LIVE NOW</div>
            <div className="text-white text-sm font-semibold truncate">{activePuzzle.name}</div>
            <div className="text-gray-600 text-xs">{activePuzzle.dots.length} dots · published {new Date(activePuzzle.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
          </div>
        </div>
      )}

      {/* Tab toggle */}
      <div className="flex rounded-2xl bg-[#141414] border border-[#222] p-1 gap-1">
        {([
          { id: "build" as const, label: "✏️ Build New" },
          { id: "history" as const, label: `📋 History (${history.length})` },
        ]).map((t) => (
          <button
            key={t.id}
            onClick={() => setView(t.id)}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold transition-all"
            style={{
              backgroundColor: view === t.id ? "#a78bfa20" : "transparent",
              border: view === t.id ? "1.5px solid #a78bfa60" : "1.5px solid transparent",
              color: view === t.id ? "#a78bfa" : "#555",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Build view ── */}
      {view === "build" && (
        <div className="space-y-4">
          {/* Instructions */}
          <div className="rounded-xl px-4 py-3" style={{ backgroundColor: "#141414", border: "1px solid #222" }}>
            <div className="text-gray-400 text-xs leading-relaxed">
              Tap cells to place numbered dots in order. Tap an existing dot to remove it and renumber from there.
              Users must connect them in order while filling every cell.
            </div>
          </div>

          {/* Dot counter */}
          <div className="flex items-center justify-between">
            <div className="text-gray-500 text-xs font-bold tracking-widest">
              {dots.length === 0 ? "NO DOTS YET" : `${dots.length} DOT${dots.length > 1 ? "S" : ""} PLACED`}
            </div>
            {dots.length > 0 && (
              <button
                onClick={clearGrid}
                className="text-xs px-3 py-1 rounded-lg font-semibold transition-all active:scale-95"
                style={{ backgroundColor: "#ff4d6d15", border: "1px solid #ff4d6d40", color: "#ff4d6d" }}
              >
                Clear
              </button>
            )}
          </div>

          {/* Grid */}
          <div
            className="select-none touch-none w-full rounded-2xl p-3"
            style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gap: 4,
              }}
            >
              {Array.from({ length: GRID_SIZE }, (_, row) =>
                Array.from({ length: GRID_SIZE }, (_, col) => {
                  const dot = getDotAt(row, col);
                  const color = dot ? NEON_COLORS[(dot.number - 1) % NEON_COLORS.length] : null;
                  return (
                    <button
                      key={`${row}-${col}`}
                      onClick={() => handleCellClick(row, col)}
                      className="relative rounded-lg transition-all active:scale-90"
                      style={{
                        aspectRatio: "1",
                        backgroundColor: dot ? `${color}20` : "#1a1a1a",
                        border: `1.5px solid ${dot ? `${color}60` : "#2a2a2a"}`,
                        boxShadow: dot ? `0 0 8px ${color}40` : "none",
                      }}
                    >
                      {dot && (
                        <div
                          className="absolute inset-0 flex items-center justify-center"
                        >
                          <div
                            className="flex items-center justify-center rounded-full font-black text-black"
                            style={{
                              width: "72%",
                              height: "72%",
                              backgroundColor: color!,
                              boxShadow: `0 0 10px ${color}80`,
                              fontSize: "clamp(9px, 3vw, 16px)",
                            }}
                          >
                            {dot.number}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Name input */}
          <div>
            <div className="text-gray-500 text-xs mb-1.5 font-bold tracking-widest">PUZZLE NAME</div>
            <input
              type="text"
              placeholder="e.g. Saturday Challenge"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-3 text-white text-sm outline-none"
              style={{ caretColor: "#a78bfa" }}
            />
          </div>

          {/* Publish button */}
          <button
            onClick={handlePublish}
            disabled={dots.length < 2 || publishing}
            className="w-full py-4 rounded-2xl font-black text-base transition-all active:scale-95"
            style={{
              background: dots.length >= 2 && !publishing
                ? "linear-gradient(135deg, #a78bfa, #7c3aed)"
                : "#1a1a1a",
              color: dots.length >= 2 && !publishing ? "#fff" : "#444",
              border: "none",
              boxShadow: dots.length >= 2 && !publishing ? "0 4px 20px #a78bfa40" : "none",
            }}
          >
            {publishing ? "Publishing..." : dots.length < 2 ? "Place at least 2 dots" : `🚀 Publish "${name.trim() || "This Puzzle"}"`}
          </button>
        </div>
      )}

      {/* ── History view ── */}
      {view === "history" && (
        <div className="space-y-3">
          {history.length === 0 && (
            <div className="text-center py-12 text-gray-600 text-sm">
              No puzzles published yet. Build one!
            </div>
          )}
          {history.map((puzzle) => (
            <div
              key={puzzle.id}
              className="rounded-2xl p-4"
              style={{
                backgroundColor: puzzle.isActive ? "#00f5a008" : "#141414",
                border: puzzle.isActive ? "1.5px solid #00f5a040" : "1.5px solid #1e1e1e",
              }}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <div className="text-white text-sm font-bold truncate">{puzzle.name}</div>
                    {puzzle.isActive && (
                      <div
                        className="shrink-0 text-xs px-1.5 py-0.5 rounded font-bold"
                        style={{ backgroundColor: "#00f5a020", color: "#00f5a0", fontSize: 9 }}
                      >
                        LIVE
                      </div>
                    )}
                  </div>
                  <div className="text-gray-600 text-xs">
                    {puzzle.dots.length} dots · {puzzle.gridSize}×{puzzle.gridSize} · {new Date(puzzle.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </div>
                </div>
              </div>

              {/* Mini dot preview */}
              <div
                className="mb-3"
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${puzzle.gridSize}, 1fr)`,
                  gap: 2,
                  width: "100%",
                }}
              >
                {Array.from({ length: puzzle.gridSize }, (_, r) =>
                  Array.from({ length: puzzle.gridSize }, (_, c) => {
                    const dot = puzzle.dots.find((d) => d.row === r && d.col === c);
                    const color = dot ? NEON_COLORS[(dot.number - 1) % NEON_COLORS.length] : null;
                    return (
                      <div
                        key={`${r}-${c}`}
                        style={{
                          aspectRatio: "1",
                          borderRadius: 3,
                          backgroundColor: dot ? `${color}20` : "#1a1a1a",
                          border: `1px solid ${dot ? `${color}50` : "#2a2a2a"}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {dot && (
                          <div
                            style={{
                              width: "70%", height: "70%",
                              borderRadius: "50%",
                              backgroundColor: color!,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 7, fontWeight: "bold", color: "#000",
                            }}
                          >
                            {dot.number}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                {!puzzle.isActive && (
                  <button
                    onClick={() => handleRestore(puzzle)}
                    disabled={restoring === puzzle.id}
                    className="flex-1 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                    style={{ backgroundColor: "#00f5a015", border: "1px solid #00f5a040", color: "#00f5a0" }}
                  >
                    {restoring === puzzle.id ? "Restoring..." : "♻️ Set Live"}
                  </button>
                )}
                {puzzle.isActive && (
                  <div
                    className="flex-1 py-2 rounded-xl text-xs font-bold text-center"
                    style={{ backgroundColor: "#00f5a010", border: "1px solid #00f5a030", color: "#00f5a060" }}
                  >
                    Currently Live
                  </div>
                )}
                {!puzzle.isActive && (
                  <button
                    onClick={() => handleDelete(puzzle)}
                    className="py-2 px-3 rounded-xl text-xs font-bold transition-all active:scale-95"
                    style={{ backgroundColor: "#ff4d6d10", border: "1px solid #ff4d6d30", color: "#ff4d6d" }}
                  >
                    🗑
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
