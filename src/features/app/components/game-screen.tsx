"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ZipGrid } from "./zip-grid";
import { DailyLeaderboard } from "./daily-leaderboard";
import { StreakBadge } from "./streak-badge";
import type { Cell, PuzzleLevel } from "../types";
import { useZipGame } from "../use-zip-game";
import { DIFFICULTY_COLORS } from "../levels";
import { ShareButton } from "@/neynar-farcaster-sdk/mini";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { formatDateKey, msUntilNextPuzzle } from "../daily-puzzle";
import {
  recordDailySolve,
  ensureTablesExist,
  getDailyLeaderboard,
} from "@/db/actions/daily-actions";
import { upsertWeeklyScore } from "@/db/actions/reward-actions";
import { getWeekKey } from "../token-config";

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
  const { data: user } = useFarcasterUser();
  const solvedCalled = useRef(false);
  const diffColor = DIFFICULTY_COLORS[level.difficulty];
  const filled = path.length;
  const total = level.gridSize * level.gridSize;
  const fillPercent = Math.round((filled / total) * 100);
  const isDaily = !!level.dateKey;

  // Post-solve daily state
  const [myStreak, setMyStreak] = useState<number | null>(null);
  const [myBestStreak, setMyBestStreak] = useState<number | null>(null);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  // Ensure DB tables exist on mount
  useEffect(() => {
    ensureTablesExist();
  }, []);

  // Record solve when daily puzzle is completed
  useEffect(() => {
    if (phase === "solved" && !solvedCalled.current) {
      solvedCalled.current = true;
      onSolved(level.id, elapsedMs, moves);

      if (isDaily && level.dateKey && user?.fid) {
        recordDailySolve({
          fid: user.fid,
          username: user.username ?? `fid:${user.fid}`,
          displayName: user.displayName ?? user.username ?? `fid:${user.fid}`,
          avatarUrl: user.pfpUrl ?? null,
          dateKey: level.dateKey,
          puzzleName: level.name,
          elapsedMs,
          moves,
          hintsUsed: hintCount,
        }).then(({ streak, bestStreak }) => {
          setMyStreak(streak);
          setMyBestStreak(bestStreak);
          // Upsert weekly score after daily solve
          upsertWeeklyScore(
            user.fid,
            user.username ?? `fid:${user.fid}`,
            user.displayName ?? user.username ?? `fid:${user.fid}`,
            getWeekKey(),
          ).catch(() => {});
          // Figure out rank
          getDailyLeaderboard(level.dateKey!, 20).then((rows) => {
            const myRow = rows.find((r) => r.fid === user.fid);
            setMyRank(myRow?.rank ?? null);
          });
        });
      }
    }
  }, [phase, elapsedMs, moves, hintCount, level, isDaily, user, onSolved]);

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
    ? `I solved the ZIP daily puzzle for ${level.dateKey ? formatDateKey(level.dateKey) : "today"} in ${formatTime(elapsedMs)} with ${moves} moves! Can you beat me? 🧩⚡`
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
          <div className="text-xs font-semibold tracking-widest" style={{ color: diffColor }}>
            {level.difficulty}
          </div>
        </div>

        <button
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#141414] border border-[#222] text-gray-400 active:scale-95 transition-transform"
          onClick={reset}
          disabled={isDaily && phase === "solved"}
          style={{ opacity: isDaily && phase === "solved" ? 0.3 : 1 }}
        >
          ↺
        </button>
      </div>

      {/* Stats row */}
      <div className="flex gap-3 px-5 pb-3">
        <div className="flex-1 rounded-xl bg-[#141414] border border-[#222] py-2 px-3 text-center">
          <div className="text-xs text-gray-500 mb-0.5">Time</div>
          <div className="text-white font-mono font-bold text-sm">{formatTime(elapsedMs)}</div>
        </div>
        <div className="flex-1 rounded-xl bg-[#141414] border border-[#222] py-2 px-3 text-center">
          <div className="text-xs text-gray-500 mb-0.5">Filled</div>
          <div className="font-bold text-sm" style={{ color: diffColor }}>{fillPercent}%</div>
        </div>
        <div className="flex-1 rounded-xl bg-[#141414] border border-[#222] py-2 px-3 text-center">
          <div className="text-xs text-gray-500 mb-0.5">Moves</div>
          <div className="text-white font-mono font-bold text-sm">{moves}</div>
        </div>
      </div>

      {/* Main area: grid OR leaderboard */}
      <div className="flex-1 overflow-y-auto">
        {showLeaderboard && isDaily && level.dateKey ? (
          <div className="px-5 pt-2 pb-4">
            <DailyLeaderboard
              dateKey={level.dateKey}
              currentFid={user?.fid}
              myElapsedMs={elapsedMs}
              myRank={myRank ?? undefined}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center px-5 pb-2 h-full">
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
        )}
      </div>

      {/* Bottom controls */}
      <div className="px-5 pb-6 pt-2 shrink-0">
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
              disabled={isDaily}
              style={{ opacity: isDaily ? 0.3 : 1 }}
            >
              ↺ Reset
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Solved header */}
            <div
              className="rounded-2xl p-4"
              style={{
                background: `linear-gradient(135deg, ${diffColor}20, ${diffColor}08)`,
                border: `1.5px solid ${diffColor}50`,
                boxShadow: `0 0 24px ${diffColor}15`,
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div
                    className="text-2xl font-black"
                    style={{ color: diffColor, textShadow: `0 0 16px ${diffColor}80` }}
                  >
                    {isDaily ? "DAILY DONE! ⚡" : "SOLVED!"}
                  </div>
                  <div className="text-gray-400 text-sm">
                    {formatTime(elapsedMs)} · {moves} moves{hintCount > 0 ? ` · ${hintCount} hints` : ""}
                  </div>
                </div>
                {/* Streak badge if daily */}
                {isDaily && myStreak !== null && myBestStreak !== null && (
                  <StreakBadge streak={myStreak} bestStreak={myBestStreak} size="sm" />
                )}
              </div>

              {/* Rank display */}
              {isDaily && myRank !== null && (
                <div
                  className="flex items-center gap-2 px-3 py-2 rounded-xl mb-2"
                  style={{ backgroundColor: "#141414", border: "1px solid #2a2a2a" }}
                >
                  <span className="text-gray-400 text-sm">Your rank today</span>
                  <span className="text-white font-bold text-sm ml-auto">
                    {myRank <= 3 ? ["🥇", "🥈", "🥉"][myRank - 1] : `#${myRank}`}
                  </span>
                </div>
              )}

              {/* Daily countdown */}
              {isDaily && (
                <div
                  className="flex items-center justify-between px-3 py-2 rounded-xl"
                  style={{ backgroundColor: "#141414", border: "1px solid #2a2a2a" }}
                >
                  <span className="text-gray-400 text-sm">Next puzzle</span>
                  <span className="text-white font-bold text-sm font-mono"><Countdown /></span>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                className="flex-1 py-3 rounded-xl bg-[#141414] border border-[#333] text-gray-300 font-semibold text-sm active:scale-95 transition-transform"
                onClick={onBack}
              >
                {isDaily ? "Levels" : "Back"}
              </button>

              {isDaily && (
                <button
                  className="flex-1 py-3 rounded-xl font-semibold text-sm active:scale-95 transition-all"
                  onClick={() => setShowLeaderboard((v) => !v)}
                  style={{
                    backgroundColor: showLeaderboard ? "#00f5a020" : "#141414",
                    border: showLeaderboard ? "1.5px solid #00f5a050" : "1.5px solid #333",
                    color: showLeaderboard ? "#00f5a0" : "#9ca3af",
                  }}
                >
                  {showLeaderboard ? "Hide Board" : "🏆 Leaderboard"}
                </button>
              )}

              <div className="flex-1">
                <ShareButton
                  text={shareText}
                  queryParams={{
                    level: level.name,
                    time: formatTime(elapsedMs),
                    daily: isDaily ? "1" : "0",
                    ...(myRank ? { rank: String(myRank) } : {}),
                  }}
                  variant="default"
                  className="w-full py-3 rounded-xl font-semibold text-sm"
                >
                  Share
                </ShareButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
