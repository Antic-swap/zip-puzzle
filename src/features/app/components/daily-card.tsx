"use client";

import { useEffect, useState } from "react";
import type { PuzzleLevel } from "../types";
import { getDailyPuzzle, formatDateKey, msUntilNextPuzzle, getTodayKey } from "../daily-puzzle";
import { getActivePuzzle } from "@/db/actions/custom-puzzle-actions";
import { DIFFICULTY_COLORS } from "../levels";

interface DailyCardProps {
  onPlay: (level: PuzzleLevel & { dateKey: string }) => void;
  completedIds: Set<string>;
  isSolvedToday: boolean;
  playerStreak: { current: number; best: number } | null;
  onViewLeaderboard?: (level: PuzzleLevel & { dateKey: string }) => void;
}

function useCountdown() {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    setRemaining(msUntilNextPuzzle());
    const id = setInterval(() => setRemaining(msUntilNextPuzzle()), 1000);
    return () => clearInterval(id);
  }, []);
  const total = Math.max(0, remaining);
  const h = Math.floor(total / 3600000);
  const m = Math.floor((total % 3600000) / 60000);
  const s = Math.floor((total % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function DailyCard({ onPlay, completedIds, isSolvedToday, playerStreak, onViewLeaderboard }: DailyCardProps) {
  // Start with the static fallback puzzle, then try to load the live custom one from DB
  const fallback = getDailyPuzzle();
  const [daily, setDaily] = useState<PuzzleLevel & { dateKey: string }>(fallback);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getActivePuzzle().then((active) => {
      if (active) {
        // Convert CustomPuzzle to PuzzleLevel shape
        const dateKey = getTodayKey();
        setDaily({
          id: `daily-${dateKey}`,
          name: active.name,
          difficulty: "HARD",
          gridSize: active.gridSize,
          dots: active.dots,
          dateKey,
        });
      }
      setLoaded(true);
    });
  }, []);

  const diffColor = DIFFICULTY_COLORS[daily.difficulty];
  const countdown = useCountdown();

  const streakColor =
    playerStreak && playerStreak.current >= 7
      ? "#f5a623"
      : playerStreak && playerStreak.current >= 3
      ? "#ff4d6d"
      : "#00f5a0";
  const streakIcon =
    playerStreak && playerStreak.current >= 7
      ? "🔥"
      : playerStreak && playerStreak.current >= 3
      ? "⚡"
      : "✦";

  // Show skeleton while loading from DB
  if (!loaded) {
    return (
      <div
        className="mx-4 mb-5 rounded-2xl p-5 animate-pulse"
        style={{ backgroundColor: "#141414", border: "1.5px solid #222", height: 120 }}
      />
    );
  }

  if (isSolvedToday) {
    return (
      <div
        className="mx-4 mb-5 rounded-2xl p-5"
        style={{
          background: "linear-gradient(135deg, #00f5a012, #00f5a006)",
          border: "1.5px solid #00f5a040",
          boxShadow: "0 0 24px #00f5a010",
        }}
      >
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="text-xs font-bold tracking-widest text-[#00f5a0] mb-0.5">DAILY PUZZLE</div>
            <div className="text-white font-bold text-base">{daily.name}</div>
          </div>
          {playerStreak && (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-sm font-bold"
              style={{ backgroundColor: `${streakColor}18`, border: `1px solid ${streakColor}40`, color: streakColor }}
            >
              {streakIcon} {playerStreak.current}
              <span className="font-normal text-xs opacity-70">
                {playerStreak.current === 1 ? "day" : "days"}
              </span>
            </div>
          )}
        </div>

        <div
          className="flex items-center gap-2 py-2 px-3 rounded-xl mb-3"
          style={{ backgroundColor: "#00f5a018", border: "1px solid #00f5a030" }}
        >
          <span className="text-[#00f5a0] font-bold text-sm">✓ Solved!</span>
          {playerStreak && playerStreak.best > 1 && (
            <span className="text-gray-500 text-xs ml-auto">Best: {playerStreak.best} days</span>
          )}
        </div>

        <div className="flex gap-2 mt-3">
          <button
            onClick={() => onViewLeaderboard?.(daily)}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold active:scale-95 transition-all"
            style={{
              backgroundColor: "#00f5a018",
              border: "1.5px solid #00f5a040",
              color: "#00f5a0",
            }}
          >
            🏆 Leaderboard
          </button>
          <div className="flex-1 py-2.5 rounded-xl text-xs font-bold text-center"
            style={{ backgroundColor: "#141414", border: "1px solid #222", color: "#555" }}
          >
            Next in {countdown}
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => onPlay(daily)}
      className="w-full text-left active:scale-[0.98] transition-transform"
    >
      <div
        className="mx-4 mb-5 rounded-2xl p-5"
        style={{
          background: `linear-gradient(135deg, ${diffColor}18, ${diffColor}06)`,
          border: `1.5px solid ${diffColor}50`,
          boxShadow: `0 0 28px ${diffColor}15`,
        }}
      >
        <div className="flex items-start justify-between mb-3">
          <div>
            <div
              className="text-xs font-bold tracking-widest mb-0.5"
              style={{ color: diffColor }}
            >
              DAILY PUZZLE
            </div>
            <div className="text-white font-bold text-base">{daily.name}</div>
            <div className="text-gray-500 text-xs mt-0.5">
              {daily.gridSize}×{daily.gridSize} · {daily.dots.length} dots ·{" "}
              <span style={{ color: diffColor }}>{daily.difficulty}</span>
            </div>
          </div>

          {playerStreak ? (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-sm font-bold"
              style={{ backgroundColor: `${streakColor}18`, border: `1px solid ${streakColor}40`, color: streakColor }}
            >
              {streakIcon} {playerStreak.current}
              <span className="font-normal text-xs opacity-70">
                {playerStreak.current === 1 ? "day" : "days"}
              </span>
            </div>
          ) : (
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
              style={{
                background: `linear-gradient(135deg, ${diffColor}30, ${diffColor}10)`,
                border: `1.5px solid ${diffColor}40`,
              }}
            >
              ⚡
            </div>
          )}
        </div>

        <div
          className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm"
          style={{
            background: `linear-gradient(135deg, ${diffColor}, ${diffColor}cc)`,
            color: "#000",
          }}
        >
          Play Today's Puzzle →
        </div>
      </div>
    </button>
  );
}
