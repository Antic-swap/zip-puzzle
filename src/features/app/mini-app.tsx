"use client";

import { useState, useCallback, useEffect } from "react";
import type { PuzzleLevel } from "./types";
import { LevelSelect } from "./components/level-select";
import { GameScreen } from "./components/game-screen";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { hasSolvedToday, getPlayerStreak, getDailyLeaderboard, type LeaderboardRow } from "@/db/actions/daily-actions";
import { getTodayKey } from "./daily-puzzle";
import dynamic from "next/dynamic";

const AdminPanel = dynamic(() => import("./components/admin-panel"), { ssr: false });

type Screen = "select" | "game" | "admin";

export function MiniApp() {
  const [screen, setScreen] = useState<Screen>("select");
  const [activeLevel, setActiveLevel] = useState<PuzzleLevel & { dateKey?: string } | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [dailySolvedToday, setDailySolvedToday] = useState(false);
  const [playerStreak, setPlayerStreak] = useState<{ current: number; best: number } | null>(null);
  const [leaderboardCache, setLeaderboardCache] = useState<LeaderboardRow[]>([]);
  const { data: user } = useFarcasterUser();

  // Load daily solve status, streak, AND leaderboard in parallel on app start
  useEffect(() => {
    const dateKey = getTodayKey();

    // Always pre-fetch today's leaderboard (no auth needed)
    getDailyLeaderboard(dateKey, 20).then((rows) => {
      setLeaderboardCache(rows);
    });

    if (!user?.fid) return;

    hasSolvedToday(user.fid, dateKey).then((solved) => {
      if (solved) {
        setDailySolvedToday(true);
        setCompletedIds((prev) => new Set([...prev, `daily-${dateKey}`]));
      }
    });

    getPlayerStreak(user.fid).then((streakInfo) => {
      if (streakInfo) {
        setPlayerStreak({ current: streakInfo.currentStreak, best: streakInfo.bestStreak });
      }
    });
  }, [user?.fid]);

  const handleSelectLevel = useCallback((level: PuzzleLevel & { dateKey?: string }) => {
    setActiveLevel(level);
    setScreen("game");
  }, []);

  const handleBack = useCallback(() => {
    setScreen("select");
    setActiveLevel(null);
  }, []);

  const handleSolved = useCallback(
    (levelId: string, elapsedMs: number, moves: number) => {
      setCompletedIds((prev) => new Set([...prev, levelId]));
      // If daily, mark solved and refresh streak
      if (levelId.startsWith("daily-")) {
        setDailySolvedToday(true);
        if (user?.fid) {
          const dateKey = getTodayKey();
          getPlayerStreak(user.fid).then((info) => {
            if (info) setPlayerStreak({ current: info.currentStreak, best: info.bestStreak });
          });
        }
      }
    },
    [user?.fid]
  );

  const creatorFid = parseInt(process.env.NEXT_PUBLIC_USER_FID ?? "0");
  const isCreator = user?.fid === creatorFid && creatorFid !== 0;

  if (screen === "admin") {
    return (
      <div className="flex flex-col h-dvh bg-[#0a0a0a]">
        <div className="flex items-center gap-3 px-5 pt-5 pb-3 shrink-0 border-b border-[#1a1a1a]">
          <button
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#141414] border border-[#222] text-gray-400 active:scale-95 transition-transform text-sm"
            onClick={() => setScreen("select")}
          >
            ←
          </button>
          <div>
            <div className="text-white font-bold text-sm">Creator Dashboard</div>
            <div className="text-gray-600 text-xs">ZIP Puzzle admin</div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto min-h-0">
          <AdminPanel />
        </div>
      </div>
    );
  }

  if (screen === "game" && activeLevel) {
    return (
      <GameScreen
        level={activeLevel}
        onBack={handleBack}
        onSolved={handleSolved}
        alreadySolvedToday={activeLevel.dateKey ? dailySolvedToday : false}
        initialLeaderboard={activeLevel.dateKey ? leaderboardCache : undefined}
      />
    );
  }

  return (
    <LevelSelect
      onSelect={handleSelectLevel}
      completedIds={completedIds}
      dailySolvedToday={dailySolvedToday}
      playerStreak={playerStreak}
      isCreator={isCreator}
      onOpenAdmin={() => setScreen("admin")}
    />
  );
}
