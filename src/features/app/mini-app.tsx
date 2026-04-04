"use client";

import { useState, useCallback } from "react";
import type { PuzzleLevel } from "./types";
import { LevelSelect } from "./components/level-select";
import { GameScreen } from "./components/game-screen";

type Screen = "select" | "game";

export function MiniApp() {
  const [screen, setScreen] = useState<Screen>("select");
  const [activeLevel, setActiveLevel] = useState<PuzzleLevel | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());

  const handleSelectLevel = useCallback((level: PuzzleLevel) => {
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
    },
    []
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
    <LevelSelect onSelect={handleSelectLevel} completedIds={completedIds} />
  );
}
