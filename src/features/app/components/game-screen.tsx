"use client";

import { useCallback, useEffect, useRef } from "react";
import { ZipGrid } from "./zip-grid";
import type { Cell, PuzzleLevel } from "../types";
import { useZipGame } from "../use-zip-game";
import { DIFFICULTY_COLORS } from "../levels";
import { ShareButton } from "@/neynar-farcaster-sdk/mini";

interface GameScreenProps {
  level: PuzzleLevel;
  onBack: () => void;
  onSolved: (levelId: string, elapsedMs: number, moves: number) => void;
}

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}:${sec.toString().padStart(2, "0")}` : `${sec}s`;
}

export function GameScreen({ level, onBack, onSolved }: GameScreenProps) {
  const { path, pathSet, phase, moves, elapsedMs, reset, undo, startDrag, continueDrag, endDrag } =
    useZipGame(level);
  const solvedCalled = useRef(false);
  const diffColor = DIFFICULTY_COLORS[level.difficulty];
  const filled = path.length;
  const total = level.gridSize * level.gridSize;
  const fillPercent = Math.round((filled / total) * 100);

  useEffect(() => {
    if (phase === "solved" && !solvedCalled.current) {
      solvedCalled.current = true;
      onSolved(level.id, elapsedMs, moves);
    }
  }, [phase, elapsedMs, moves, level.id, onSolved]);

  useEffect(() => {
    solvedCalled.current = false;
  }, [level.id]);

  const handleCellPointerDown = useCallback(
    (cell: Cell) => startDrag(cell),
    [startDrag]
  );

  const handleCellPointerEnter = useCallback(
    (cell: Cell) => continueDrag(cell),
    [continueDrag]
  );

  return (
    <div className="flex flex-col h-dvh bg-[#0a0a0a]">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <button
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#141414] border border-[#222] text-gray-400 active:scale-95"
          onClick={onBack}
        >
          ←
        </button>

        <div className="text-center">
          <div className="text-white font-bold text-base">{level.name}</div>
          <div
            className="text-xs font-semibold tracking-widest"
            style={{ color: diffColor }}
          >
            {level.difficulty}
          </div>
        </div>

        <button
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#141414] border border-[#222] text-gray-400 active:scale-95"
          onClick={reset}
        >
          ↺
        </button>
      </div>

      {/* Stats row */}
      <div className="flex gap-3 px-5 pb-3">
        <div className="flex-1 rounded-xl bg-[#141414] border border-[#222] py-2 px-3 text-center">
          <div className="text-xs text-gray-500 mb-0.5">Time</div>
          <div className="text-white font-mono font-bold text-sm">
            {formatTime(elapsedMs)}
          </div>
        </div>
        <div className="flex-1 rounded-xl bg-[#141414] border border-[#222] py-2 px-3 text-center">
          <div className="text-xs text-gray-500 mb-0.5">Filled</div>
          <div className="font-bold text-sm" style={{ color: diffColor }}>
            {fillPercent}%
          </div>
        </div>
        <div className="flex-1 rounded-xl bg-[#141414] border border-[#222] py-2 px-3 text-center">
          <div className="text-xs text-gray-500 mb-0.5">Moves</div>
          <div className="text-white font-mono font-bold text-sm">{moves}</div>
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 flex items-center justify-center px-5 pb-2">
        <div className="w-full max-w-sm">
          <ZipGrid
            level={level}
            path={path}
            pathSet={pathSet}
            onCellPointerDown={handleCellPointerDown}
            onCellPointerEnter={handleCellPointerEnter}
            onPointerUp={endDrag}
          />
        </div>
      </div>

      {/* Bottom controls */}
      <div className="px-5 pb-6 pt-2">
        {phase !== "solved" ? (
          <div className="flex gap-3">
            <button
              className="flex-1 py-4 rounded-2xl bg-[#141414] border border-[#222] text-gray-300 font-semibold text-sm active:scale-95 transition-transform"
              onClick={undo}
              disabled={path.length === 0}
              style={{ opacity: path.length === 0 ? 0.4 : 1 }}
            >
              ↩ Undo
            </button>
            <button
              className="flex-1 py-4 rounded-2xl bg-[#141414] border border-[#222] text-gray-300 font-semibold text-sm active:scale-95 transition-transform"
              onClick={reset}
            >
              ↺ Reset
            </button>
          </div>
        ) : (
          <div
            className="rounded-2xl p-5 text-center"
            style={{
              background: `linear-gradient(135deg, ${diffColor}20, ${diffColor}08)`,
              border: `1.5px solid ${diffColor}50`,
              boxShadow: `0 0 30px ${diffColor}15`,
            }}
          >
            <div
              className="text-3xl font-black mb-1"
              style={{ color: diffColor, textShadow: `0 0 20px ${diffColor}80` }}
            >
              SOLVED!
            </div>
            <div className="text-gray-300 text-sm mb-4">
              {formatTime(elapsedMs)} · {moves} moves
            </div>
            <div className="flex gap-2">
              <button
                className="flex-1 py-3 rounded-xl bg-[#141414] border border-[#333] text-gray-300 font-semibold text-sm active:scale-95 transition-transform"
                onClick={onBack}
              >
                More Levels
              </button>
              <ShareButton
                text={`I solved the ZIP puzzle "${level.name}" in ${formatTime(elapsedMs)} with ${moves} moves! Can you beat it? 🧩⚡`}
                queryParams={{ level: level.name, time: formatTime(elapsedMs) }}
                variant="default"
                className="flex-1 py-3 rounded-xl font-semibold text-sm"
                style={{
                  background: `linear-gradient(135deg, ${diffColor}, ${diffColor}cc)`,
                  color: "#000",
                  border: "none",
                } as React.CSSProperties}
              >
                Share Result
              </ShareButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
