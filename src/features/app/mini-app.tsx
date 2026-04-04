"use client";

import { useState, useCallback, useEffect } from "react";
import type { PuzzleLevel } from "./types";
import { LevelSelect } from "./components/level-select";
import { GameScreen } from "./components/game-screen";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { hasSolvedToday, getPlayerStreak } from "@/db/actions/daily-actions";
import { getTodayKey } from "./daily-puzzle";

type Screen = "select" | "game";

export function MiniApp() {
  const [screen, setScreen] = useState<Screen>("select");
  const [activeLevel, setActiveLevel] = useState<PuzzleLevel & { dateKey?: string } | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [dailySolvedToday, setDailySolvedToday] = useState(false);
  const [playerStreak, setPlayerStreak] = useState<{ current: number; best: number } | null>(null);
  const { data: user } = useFarcasterUser();

  // Load daily solve status and streak for the current user
  useEffect(() => {
    if (!user?.fid) return;
    const dateKey = getTodayKey();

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

  if (screen === "game" && activeLevel) {
    return (
      <GameScreen
        level={activeLevel}
        onBack={handleBack}
        onSolved={handleSolved}
      />
    );
  }

  return (
    <LevelSelect
      onSelect={handleSelectLevel}
      completedIds={completedIds}
      dailySolvedToday={dailySolvedToday}
      playerStreak={playerStreak}
    />
  );
}
