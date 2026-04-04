"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ZipGrid } from "./zip-grid";
import type { Cell, PuzzleLevel } from "../types";
import { useZipGame } from "../use-zip-game";
import { DIFFICULTY_COLORS } from "../levels";
import { ShareButton } from "@/neynar-farcaster-sdk/mini";
import { formatDateKey, msUntilNextPuzzle } from "../daily-puzzle";

interface GameScreenProps {
  level: PuzzleLevel & { dateKey?: string };
  onBack: () => void;
  onSolved: (levelId: string, elapsedMs: number, moves: number) => void;
}

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}:${sec.toString().padStart(2, "0")}` : `${sec}s`;
}

function Countdown() {
  const [remaining, setRemaining] = useState(msUntilNextPuzzle());
  useEffect(() => {
    const id = setInterval(() => setRemaining(msUntilNextPuzzle()), 1000);
    return () => clearInterval(id);
  }, []);
  const total = Math.max(0, remaining);
  const h = Math.floor(total / 3600000);
  const mm = Math.floor((total % 3600000) / 60000);
  const ss = Math.floor((total % 60000) / 1000);
  return (
    <span className="font-mono">
      {String(h).padStart(2, "0")}:{String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
    </span>
  );
}

export function GameScreen({ level, onBack, onSolved }: GameScreenProps) {
  const { path, pathSet, phase, moves, elapsedMs, hintCell, hintCount, reset, undo, requestHint, startDrag, continueDrag, endDrag } =
    useZipGame(level);
  const solvedCalled = useRef(false);
  const diffColor = DIFFICULTY_COLORS[level.difficulty];
  const filled = path.length;
  const total = level.gridSize * level.gridSize;
  const fillPercent = Math.round((filled / total) * 100);
  const isDaily = !!level.dateKey;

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

  const shareText = isDaily
    ? `I solved the ZIP daily puzzle for ${level.dateKey ? formatDateKey(level.dateKey) : "today"} in ${formatTime(elapsedMs)} with ${moves} moves! Can you do it? 🧩⚡`
    : `I solved the ZIP puzzle "${level.name}" in ${formatTime(elapsedMs)} with ${moves} moves! Can you beat it? 🧩⚡`;

  return (
    <div className="flex flex-col h-dvh bg-[#0a0a0a]">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <button
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#141414] border border-[#222] text-gray-400 active:scale-95 transition-transform"
          onClick={onBack}
        >
          ←
        </button>

        <div className="text-center">
          {isDaily && (
            <div className="text-xs font-bold tracking-widest text-[#00f5a0] mb-0.5">
              DAILY
            </div>
          )}
          <div className="text-white font-bold text-base">{level.name}</div>
          <div
            className="text-xs font-semibold tracking-widest"
            style={{ color: diffColor }}
          >
            {level.difficulty}
          </div>
        </div>

        <button
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#141414] border border-[#222] text-gray-400 active:scale-95 transition-transform"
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
            hintCell={hintCell}
            onCellPointerDown={handleCellPointerDown}
            onCellPointerEnter={handleCellPointerEnter}
            onPointerUp={endDrag}
          />
        </div>
      </div>

      {/* Bottom controls */}
      <div className="px-5 pb-6 pt-2">
        {phase !== "solved" ? (
          <div className="flex gap-2">
            <button
              className="flex-1 py-4 rounded-2xl bg-[#141414] border border-[#222] text-gray-300 font-semibold text-sm active:scale-95 transition-transform"
              onClick={undo}
              disabled={path.length === 0}
              style={{ opacity: path.length === 0 ? 0.4 : 1 }}
            >
              ↩ Undo
            </button>
            <button
              className="flex-1 py-4 rounded-2xl font-semibold text-sm active:scale-95 transition-all"
              onClick={requestHint}
              style={{
                backgroundColor: hintCell ? "#ffffff12" : "#141414",
                border: hintCell ? "1.5px solid #ffffff50" : "1.5px solid #222",
                color: hintCell ? "#ffffff" : "#9ca3af",
                boxShadow: hintCell ? "0 0 12px #ffffff30" : "none",
              }}
            >
              ✦ Hint{hintCount > 0 ? ` (${hintCount})` : ""}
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
            className="rounded-2xl p-5"
            style={{
              background: `linear-gradient(135deg, ${diffColor}20, ${diffColor}08)`,
              border: `1.5px solid ${diffColor}50`,
              boxShadow: `0 0 30px ${diffColor}15`,
            }}
          >
            <div className="text-center mb-3">
              <div
                className="text-3xl font-black mb-1"
                style={{ color: diffColor, textShadow: `0 0 20px ${diffColor}80` }}
              >
                {isDaily ? "DAILY DONE! ⚡" : "SOLVED!"}
              </div>
              <div className="text-gray-300 text-sm">
                {formatTime(elapsedMs)} · {moves} moves
              </div>
            </div>

            {/* Daily: show countdown to next puzzle */}
            {isDaily && (
              <div
                className="flex items-center justify-between px-4 py-2.5 rounded-xl mb-3"
                style={{ backgroundColor: "#141414", border: "1px solid #2a2a2a" }}
              >
                <span className="text-gray-400 text-sm">Next puzzle in</span>
                <span className="text-white font-bold text-sm">
                  <Countdown />
                </span>
              </div>
            )}

            <div className="flex gap-2">
              <button
                className="flex-1 py-3 rounded-xl bg-[#141414] border border-[#333] text-gray-300 font-semibold text-sm active:scale-95 transition-transform"
                onClick={onBack}
              >
                {isDaily ? "More Levels" : "Back"}
              </button>
              <ShareButton
                text={shareText}
                queryParams={{
                  level: level.name,
                  time: formatTime(elapsedMs),
                  daily: isDaily ? "1" : "0",
                }}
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
