"use client";

import { useState } from "react";
import type { PuzzleLevel } from "../types";
import { LEVELS, DIFFICULTY_COLORS } from "../levels";
import { DailyCard } from "./daily-card";
import { TournamentCard, TournamentHistory } from "./tournament-card";
import { TasksPanel } from "./tasks-panel";
import { RewardsTracker } from "./rewards-tracker";
import { NftDetails } from "./nft-details";
import { ZipTokenDetails } from "./zip-token-details";

interface LevelSelectProps {
  onSelect: (level: PuzzleLevel & { dateKey?: string }) => void;
  completedIds: Set<string>;
  dailySolvedToday: boolean;
  playerStreak: { current: number; best: number } | null;
  isCreator?: boolean;
  onOpenAdmin?: () => void;
}

type Tab = "play" | "earn" | "rewards" | "nft" | "token" | "tournament";

export function LevelSelect({ onSelect, completedIds, dailySolvedToday, playerStreak, isCreator, onOpenAdmin }: LevelSelectProps) {
  const [tab, setTab] = useState<Tab>("play");

  const grouped = {
    EASY: LEVELS.filter((l) => l.difficulty === "EASY"),
    MEDIUM: LEVELS.filter((l) => l.difficulty === "MEDIUM"),
    HARD: LEVELS.filter((l) => l.difficulty === "HARD"),
  };

  return (
    <div className="flex flex-col h-dvh bg-[#0a0a0a]">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 flex items-end justify-between">
        <div>
          <h1
            className="text-4xl font-black tracking-tight text-white"
            style={{ textShadow: "0 0 20px #00f5a080" }}
          >
            ZIP
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Connect the dots · Fill every cell
          </p>
        </div>
        <div className="flex items-end gap-2">
        {/* Creator admin button — only visible to you */}
        {isCreator && onOpenAdmin && (
          <button
            onClick={onOpenAdmin}
            className="flex flex-col items-center px-3 py-2 rounded-2xl active:scale-95 transition-transform"
            style={{ backgroundColor: "#141414", border: "1.5px solid #f5a62340" }}
          >
            <div className="text-base leading-none">⚙️</div>
            <div className="text-xs mt-0.5 font-bold" style={{ color: "#f5a623" }}>Admin</div>
          </button>
        )}
        {/* Streak display */}
        {playerStreak && playerStreak.current > 0 && (
          <div
            className="flex flex-col items-center px-3 py-2 rounded-2xl"
            style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}
          >
            <div
              className="text-xl font-black leading-none"
              style={{ color: playerStreak.current >= 7 ? "#f5a623" : playerStreak.current >= 3 ? "#ff4d6d" : "#00f5a0" }}
            >
              {playerStreak.current >= 7 ? "🔥" : playerStreak.current >= 3 ? "⚡" : "✦"} {playerStreak.current}
            </div>
            <div className="text-xs text-gray-500 mt-0.5">day streak</div>
          </div>
        )}
        </div>
      </div>

      {/* Tab bar — 2 rows to fit 4 tabs cleanly */}
      <div className="mx-4 mb-4 space-y-1.5">
        <div className="flex rounded-2xl bg-[#141414] border border-[#222] p-1 gap-1">
          {([
            { id: "play" as const, label: "🎮 Play", color: "#00f5a0" },
            { id: "earn" as const, label: "⚡ Earn", color: "#f5a623" },
          ]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold transition-all"
              style={{
                backgroundColor: tab === t.id ? `${t.color}20` : "transparent",
                border: tab === t.id ? `1.5px solid ${t.color}60` : "1.5px solid transparent",
                color: tab === t.id ? t.color : "#555",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex rounded-2xl bg-[#141414] border border-[#222] p-1 gap-1">
          {([
            { id: "rewards" as const, label: "🎁 Rewards", color: "#a78bfa" },
            { id: "nft" as const, label: "💎 NFT", color: "#c4b5fd" },
            { id: "token" as const, label: "⚡ ZIP", color: "#00f5a0" },
            { id: "tournament" as const, label: "🏆 Results", color: "#f5a623" },
          ]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold transition-all"
              style={{
                backgroundColor: tab === t.id ? `${t.color}20` : "transparent",
                border: tab === t.id ? `1.5px solid ${t.color}60` : "1.5px solid transparent",
                color: tab === t.id ? t.color : "#555",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "earn" ? (
        <div className="flex-1 overflow-y-auto pb-6">
          <TasksPanel />
        </div>
      ) : tab === "rewards" ? (
        <div className="flex-1 overflow-y-auto pb-6">
          <RewardsTracker />
        </div>
      ) : tab === "nft" ? (
        <div className="flex-1 overflow-y-auto pb-6">
          <NftDetails />
        </div>
      ) : tab === "token" ? (
        <div className="flex-1 overflow-y-auto pb-6">
          <ZipTokenDetails />
        </div>
      ) : tab === "tournament" ? (
        <div className="flex-1 overflow-y-auto pb-6">
          <TournamentHistory />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pb-6">
          {/* How to play */}
          <div className="mx-4 mb-4 rounded-2xl bg-[#141414] border border-[#222] p-4">
            <div className="flex gap-6 items-center">
              <div className="flex-1 text-center">
                <div className="flex gap-1 justify-center mb-2">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-black"
                      style={{ backgroundColor: ["#00f5a0", "#f5a623", "#ff4d6d"][n - 1] }}
                    >
                      {n}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-400">Connect in order</p>
              </div>
              <div className="w-px h-10 bg-[#333]" />
              <div className="flex-1 text-center">
                <div className="grid grid-cols-3 gap-0.5 w-fit mx-auto mb-2">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-sm"
                      style={{
                        backgroundColor: [0, 1, 2, 3, 5, 6, 7, 8].includes(i) ? "#00f5a040" : "#222",
                        border: "1px solid #333",
                      }}
                    />
                  ))}
                </div>
                <p className="text-xs text-gray-400">Fill every cell</p>
              </div>
            </div>
          </div>

          {/* Tournament card — shows when an active tournament exists */}
          <TournamentCard onPlayTournament={(level) => onSelect(level as PuzzleLevel & { dateKey?: string })} />

          {/* Daily puzzle card */}
          <DailyCard
            onPlay={onSelect}
            completedIds={completedIds}
            isSolvedToday={dailySolvedToday}
            playerStreak={playerStreak}
            onViewLeaderboard={onSelect}
          />

          {/* Practice levels */}
          <div className="px-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-px flex-1 bg-[#222]" />
              <span className="text-xs text-gray-600 font-bold tracking-widest">PRACTICE</span>
              <div className="h-px flex-1 bg-[#222]" />
            </div>

            {(["EASY", "MEDIUM", "HARD"] as const).map((diff) => (
              <div key={diff} className="mb-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: DIFFICULTY_COLORS[diff] }} />
                  <span className="text-xs font-bold tracking-widest" style={{ color: DIFFICULTY_COLORS[diff] }}>
                    {diff}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {grouped[diff].map((level) => {
                    const done = completedIds.has(level.id);
                    return (
                      <button
                        key={level.id}
                        onClick={() => onSelect(level)}
                        className="relative rounded-2xl p-4 text-left transition-all active:scale-95"
                        style={{
                          backgroundColor: "#141414",
                          border: done
                            ? `1.5px solid ${DIFFICULTY_COLORS[diff]}60`
                            : "1.5px solid #222",
                          boxShadow: done ? `0 0 12px ${DIFFICULTY_COLORS[diff]}20` : "none",
                        }}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-white font-semibold text-sm">{level.name}</span>
                          {done && (
                            <span className="text-xs font-bold" style={{ color: DIFFICULTY_COLORS[diff] }}>
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div
                            className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{
                              backgroundColor: `${DIFFICULTY_COLORS[diff]}20`,
                              color: DIFFICULTY_COLORS[diff],
                            }}
                          >
                            {level.gridSize}×{level.gridSize}
                          </div>
                          <span className="text-gray-600 text-xs">{level.dots.length} dots</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
