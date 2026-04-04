"use client";

import { useEffect, useState } from "react";
import { getDailyLeaderboard } from "@/db/actions/daily-actions";
import type { LeaderboardRow } from "@/db/actions/daily-actions";
import { formatDateKey } from "../daily-puzzle";

interface DailyLeaderboardProps {
  dateKey: string;
  currentFid?: number;
  myElapsedMs?: number;
  myRank?: number;
  /** Pre-fetched rows — if provided, skips the fetch entirely for instant render */
  initialRows?: LeaderboardRow[];
}

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}:${sec.toString().padStart(2, "0")}` : `${sec}s`;
}

function getRankEmoji(rank: number) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
}

function LeaderboardSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
          style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
        >
          <div className="w-8 h-5 rounded bg-[#222] shrink-0" style={{ opacity: 1 - i * 0.15 }} />
          <div className="w-8 h-8 rounded-full bg-[#222] shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 rounded bg-[#222] w-28" />
            <div className="h-2.5 rounded bg-[#1a1a1a] w-16" />
          </div>
          <div className="w-10 h-4 rounded bg-[#222] shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function DailyLeaderboard({ dateKey, currentFid, myElapsedMs, myRank, initialRows }: DailyLeaderboardProps) {
  const [rows, setRows] = useState<LeaderboardRow[]>(initialRows ?? []);
  const [loading, setLoading] = useState(!initialRows);

  useEffect(() => {
    // If we already have data, don't re-fetch (use it immediately)
    if (initialRows && initialRows.length >= 0) return;
    getDailyLeaderboard(dateKey, 20).then((data) => {
      setRows(data);
      setLoading(false);
    });
  }, [dateKey, initialRows]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-xs font-bold tracking-widest text-[#00f5a0]">TODAY'S LEADERBOARD</div>
          <div className="text-gray-500 text-xs mt-0.5">{formatDateKey(dateKey)}</div>
        </div>
        {myRank && (
          <div
            className="px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{ backgroundColor: "#00f5a020", color: "#00f5a0", border: "1px solid #00f5a040" }}
          >
            You: {getRankEmoji(myRank)}
          </div>
        )}
      </div>

      {loading ? (
        <LeaderboardSkeleton />
      ) : rows.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-8 rounded-2xl"
          style={{ backgroundColor: "#141414", border: "1px solid #222" }}
        >
          <div className="text-2xl mb-2">🏁</div>
          <div className="text-gray-400 text-sm font-medium">No solves yet today</div>
          <div className="text-gray-600 text-xs mt-1">Be the first!</div>
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => {
            const isMe = row.fid === currentFid;
            return (
              <div
                key={row.fid}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                style={{
                  backgroundColor: isMe ? "#00f5a010" : "#141414",
                  border: isMe ? "1.5px solid #00f5a040" : "1.5px solid #1e1e1e",
                }}
              >
                {/* Rank */}
                <div
                  className="w-8 text-center text-sm font-black shrink-0"
                  style={{ color: row.rank <= 3 ? "#00f5a0" : "#555" }}
                >
                  {getRankEmoji(row.rank)}
                </div>

                {/* Avatar */}
                {row.avatarUrl ? (
                  <img
                    src={row.avatarUrl}
                    alt={row.displayName}
                    className="w-8 h-8 rounded-full shrink-0 object-cover"
                    style={{ border: isMe ? "1.5px solid #00f5a060" : "1.5px solid #2a2a2a" }}
                  />
                ) : (
                  <div
                    className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-black"
                    style={{ backgroundColor: "#00f5a060" }}
                  >
                    {row.displayName[0]?.toUpperCase() ?? "?"}
                  </div>
                )}

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-semibold truncate">
                    {row.displayName}
                    {isMe && <span className="text-[#00f5a0] text-xs ml-1.5 font-normal">you</span>}
                  </div>
                  <div className="text-gray-600 text-xs">
                    {row.moves} moves{row.hintsUsed > 0 ? ` · ${row.hintsUsed} hints` : ""}
                  </div>
                </div>

                {/* Time */}
                <div
                  className="text-sm font-bold font-mono shrink-0"
                  style={{ color: row.rank === 1 ? "#00f5a0" : isMe ? "#fff" : "#888" }}
                >
                  {formatTime(row.elapsedMs)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
