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
  type LeaderboardRow,
} from "@/db/actions/daily-actions";
import { upsertWeeklyScore } from "@/db/actions/reward-actions";
import { getWeekKey } from "../token-config";

interface GameScreenProps {
  level: PuzzleLevel & { dateKey?: string };
  onBack: () => void;
  onSolved: (levelId: string, elapsedMs: number, moves: number) => void;
  alreadySolvedToday?: boolean;
  /** Pre-fetched leaderboard rows for instant render */
  initialLeaderboard?: LeaderboardRow[];
}

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}:${sec.toString().padStart(2, "0")}` : `${sec}s`;
}

function Countdown() {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    setRemaining(msUntilNextPuzzle());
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

export function GameScreen({ level, onBack, onSolved, alreadySolvedToday, initialLeaderboard }: GameScreenProps) {
  const { path, pathSet, phase, moves, elapsedMs, hintCell, hintCount, hintCooldown, hintMessage, reset, undo, requestHint, startDrag, continueDrag, endDrag } =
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
  // For daily: after solving, show leaderboard by default; for practice: show grid
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  // Cached leaderboard rows — start with pre-fetched data if available
  const [leaderboardRows, setLeaderboardRows] = useState<LeaderboardRow[]>(initialLeaderboard ?? []);

  // Ensure DB tables exist on mount
  useEffect(() => {
    ensureTablesExist();
  }, []);

  // If already solved today, find rank from pre-fetched data or fetch if missing
  useEffect(() => {
    if (alreadySolvedToday && isDaily && level.dateKey && user?.fid) {
      if (initialLeaderboard && initialLeaderboard.length > 0) {
        // Instant — use pre-fetched data
        const myRow = initialLeaderboard.find((r) => r.fid === user.fid);
        setMyRank(myRow?.rank ?? null);
        setShowLeaderboard(true);
      } else {
        getDailyLeaderboard(level.dateKey, 20).then((rows) => {
          setLeaderboardRows(rows);
          const myRow = rows.find((r) => r.fid === user.fid);
          setMyRank(myRow?.rank ?? null);
          setShowLeaderboard(true);
        });
      }
    }
  }, [alreadySolvedToday, isDaily, level.dateKey, user?.fid, initialLeaderboard]);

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
          upsertWeeklyScore({
            fid: user.fid,
            username: user.username ?? `fid:${user.fid}`,
            displayName: user.displayName ?? user.username ?? `fid:${user.fid}`,
            weekKey: getWeekKey(),
          }).catch(() => {});
          // Fetch fresh leaderboard after solve (includes the player's new entry)
          getDailyLeaderboard(level.dateKey!, 20).then((rows) => {
            setLeaderboardRows(rows);
            const myRow = rows.find((r) => r.fid === user.fid);
            setMyRank(myRow?.rank ?? null);
            setShowLeaderboard(true);
          });
        });
      }
    }
  }, [phase, elapsedMs, moves, hintCount, level, isDaily, user, onSolved]);

  useEffect(() => {
    solvedCalled.current = false;
    setShowLeaderboard(false);
  }, [level.id]);

  const handleCellPointerDown = useCallback(
    (cell: Cell) => startDrag(cell),
    [startDrag]
  );
  const handleCellPointerEnter = useCallback(
    (cell: Cell) => continueDrag(cell),
    [continueDrag]
  );

  const rankTag = myRank ? (myRank <= 3 ? ` ${["🥇","🥈","🥉"][myRank-1]} Rank #${myRank}` : ` Rank #${myRank}`) : "";
  const shareText = isDaily
    ? `🧩 Solved today's ZIP daily puzzle in ${formatTime(elapsedMs)}!${rankTag}\n\n⚡ Earn real $ZIP tokens + win USDC & OG Champion NFT\n🏆 $ZIP listing soon on MEXC & Gate.io\n\nCan you beat my time? 👇`
    : `🧩 Just solved "${level.name}" in ${formatTime(elapsedMs)} with ${moves} moves!\n\n⚡ ZIP Puzzle — earn real $ZIP tokens just by playing\n💵 USDC rewards + OG NFT for top players\n🏆 $ZIP listing soon on MEXC & Gate.io\n\nChallenge me 👇`;

  return (
    <div className="flex flex-col h-dvh bg-[#0a0a0a]">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3 shrink-0">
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
      <div className="flex gap-3 px-5 pb-3 shrink-0">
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

      {/* Hint message toast */}
      {hintMessage && (
        <div
          className="mx-5 mb-2 py-2.5 px-4 rounded-xl text-sm font-bold text-center shrink-0"
          style={{
            backgroundColor: "#ff4d6d18",
            border: "1.5px solid #ff4d6d50",
            color: "#ff4d6d",
          }}
        >
          {hintMessage}
        </div>
      )}

      {/* Main area: grid OR leaderboard — takes all remaining space */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {showLeaderboard && isDaily && level.dateKey ? (
          <div className="px-5 pt-2 pb-4">
            <DailyLeaderboard
              dateKey={level.dateKey}
              currentFid={user?.fid}
              myElapsedMs={elapsedMs}
              myRank={myRank ?? undefined}
              initialRows={leaderboardRows.length > 0 ? leaderboardRows : undefined}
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

      {/* Bottom controls — always shrink-0 so they never push main area */}
      <div className="px-5 pb-6 pt-2 shrink-0">
        {phase !== "solved" ? (
          <div className="space-y-2">
            <div className="flex gap-2">
              <button
                className="flex-1 py-4 rounded-2xl bg-[#141414] border border-[#222] text-gray-300 font-semibold text-sm active:scale-95 transition-transform"
                onClick={undo}
                disabled={path.length === 0}
                style={{ opacity: path.length === 0 ? 0.4 : 1 }}
              >
                ↩ Undo
              </button>
              {/* Hint button with SVG countdown ring */}
              <div className="flex-1 relative">
                <button
                  className="w-full py-4 rounded-2xl font-semibold text-sm transition-all"
                  onClick={requestHint}
                  disabled={hintCooldown > 0}
                  style={{
                    backgroundColor: hintCell
                      ? "#ffffff12"
                      : hintCooldown > 0
                      ? "#0d0d0d"
                      : "#141414",
                    border: hintCell
                      ? "1.5px solid #ffffff50"
                      : hintCooldown > 0
                      ? "1.5px solid #1e1e1e"
                      : "1.5px solid #222",
                    color: hintCell
                      ? "#ffffff"
                      : hintCooldown > 0
                      ? "#555"
                      : "#9ca3af",
                    boxShadow: hintCell ? "0 0 12px #ffffff30" : "none",
                    cursor: hintCooldown > 0 ? "not-allowed" : "pointer",
                  }}
                >
                  {hintCooldown > 0 ? (
                    <span className="flex items-center justify-center gap-1.5">
                      {/* Mini SVG ring */}
                      <svg width="18" height="18" viewBox="0 0 18 18" className="shrink-0" style={{ transform: "rotate(-90deg)" }}>
                        <circle cx="9" cy="9" r="7" fill="none" stroke="#2a2a2a" strokeWidth="2.5" />
                        <circle
                          cx="9" cy="9" r="7"
                          fill="none"
                          stroke="#f5a623"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 7}`}
                          strokeDashoffset={`${2 * Math.PI * 7 * (1 - hintCooldown / 10)}`}
                          style={{ transition: "stroke-dashoffset 1s linear" }}
                        />
                      </svg>
                      <span className="font-mono text-[#f5a623] font-bold">{hintCooldown}s</span>
                    </span>
                  ) : (
                    `✦ Hint${hintCount > 0 ? ` (${hintCount})` : ""}`
                  )}
                </button>
              </div>
              <button
                className="flex-1 py-4 rounded-2xl bg-[#141414] border border-[#222] text-gray-300 font-semibold text-sm active:scale-95 transition-transform"
                onClick={reset}
                disabled={isDaily}
                style={{ opacity: isDaily ? 0.3 : 1 }}
              >
                ↺ Reset
              </button>
            </div>
            {/* Leaderboard toggle always visible for daily puzzles */}
            {isDaily && (
              <button
                className="w-full py-3 rounded-2xl font-semibold text-sm active:scale-95 transition-all"
                onClick={() => {
                  if (!showLeaderboard && level.dateKey) {
                    if (leaderboardRows.length === 0) {
                      // Only fetch if we don't have data yet
                      getDailyLeaderboard(level.dateKey, 20).then((rows) => {
                        setLeaderboardRows(rows);
                        if (user?.fid) {
                          const myRow = rows.find((r) => r.fid === user.fid);
                          setMyRank(myRow?.rank ?? null);
                        }
                      });
                    }
                  }
                  setShowLeaderboard((v) => !v);
                }}
                style={{
                  backgroundColor: showLeaderboard ? "#00f5a020" : "#141414",
                  border: showLeaderboard ? "1.5px solid #00f5a050" : "1.5px solid #222",
                  color: showLeaderboard ? "#00f5a0" : "#666",
                }}
              >
                {showLeaderboard ? "📋 Back to Grid" : "🏆 View Leaderboard"}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Compact solved banner */}
            <div
              className="rounded-2xl px-4 py-3 flex items-center justify-between"
              style={{
                background: `linear-gradient(135deg, ${diffColor}20, ${diffColor}08)`,
                border: `1.5px solid ${diffColor}50`,
              }}
            >
              <div>
                <div
                  className="text-lg font-black leading-tight"
                  style={{ color: diffColor, textShadow: `0 0 12px ${diffColor}80` }}
                >
                  {isDaily ? "DAILY DONE! ⚡" : "SOLVED!"}
                </div>
                <div className="text-gray-400 text-xs mt-0.5">
                  {formatTime(elapsedMs)} · {moves} moves{hintCount > 0 ? ` · ${hintCount} hints` : ""}
                  {isDaily && myRank !== null && (
                    <span className="ml-2 font-bold" style={{ color: diffColor }}>
                      {myRank <= 3 ? ["🥇", "🥈", "🥉"][myRank - 1] : `Rank #${myRank}`}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isDaily && myStreak !== null && myBestStreak !== null && (
                  <StreakBadge streak={myStreak} bestStreak={myBestStreak} size="sm" />
                )}
                {isDaily && (
                  <div className="text-right">
                    <div className="text-gray-600 text-xs">Next</div>
                    <div className="text-white text-xs font-mono font-bold"><Countdown /></div>
                  </div>
                )}
              </div>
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
                  {showLeaderboard ? "📋 Grid" : "🏆 Board"}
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
