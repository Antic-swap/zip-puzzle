"use client";

import { useEffect, useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { getPlayerRewards } from "@/db/actions/reward-actions";
import { WhitelistCampaign } from "./whitelist-campaign";

type RewardRow = {
  id: string;
  rewardType: string;
  amount: string | null;
  status: string;
  txHash: string | null;
  weekKey: string | null;
  dateKey: string | null;
  note: string | null;
  createdAt: Date;
};

type PlayerRewards = {
  history: RewardRow[];
  tasks: string[];
  streak: { currentStreak: number; bestStreak: number } | null;
  weekScore: { score: number; streakDays: number; taskPoints: number } | null;
  totals: { zipSent: number; usdcSent: number; nftsReceived: number };
};

const REWARD_LABELS: Record<string, { label: string; color: string; icon: string }> = {
  zip_daily:  { label: "Daily ZIP",       color: "#f5a623", icon: "⚡" },
  zip_weekly: { label: "Weekly ZIP",      color: "#f5a623", icon: "⚡" },
  zip_task:   { label: "Task ZIP",        color: "#f5a623", icon: "⚡" },
  usdc_custom:{ label: "USDC Reward",     color: "#00f5a0", icon: "💵" },
  nft_weekly: { label: "OG Champion NFT", color: "#a78bfa", icon: "🏆" },
};

const TASK_LABELS: Record<string, { label: string; zip: number }> = {
  follow_x:         { label: "Follow @anticswap on X",      zip: 500 },
  follow_farcaster: { label: "Follow @jhon90 on Farcaster", zip: 500 },
  join_telegram:    { label: "Join Telegram group",          zip: 500 },
};

function formatDate(d: Date) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div
      className="flex-1 rounded-2xl p-3 flex flex-col items-center gap-1"
      style={{ backgroundColor: "#141414", border: `1.5px solid ${color}30` }}
    >
      <div className="text-xl">{icon}</div>
      <div className="font-black text-lg leading-none" style={{ color }}>{value}</div>
      <div className="text-gray-500 text-xs">{label}</div>
    </div>
  );
}

export function RewardsTracker() {
  const { data: user } = useFarcasterUser();
  const [data, setData] = useState<PlayerRewards | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "zip" | "usdc" | "nft">("all");

  useEffect(() => {
    if (!user?.fid) return;
    getPlayerRewards(user.fid).then((d) => {
      setData(d as PlayerRewards);
      setLoading(false);
    });
  }, [user?.fid]);

  if (!user?.fid) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="text-3xl">🔒</div>
        <div className="text-gray-400 text-sm">Sign in to view your rewards</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-gray-600 text-sm">Loading your rewards...</div>
      </div>
    );
  }

  const taskZip = (data?.tasks ?? []).reduce((sum, t) => {
    return sum + (TASK_LABELS[t]?.zip ?? 0);
  }, 0);

  const filteredHistory = (data?.history ?? []).filter((r) => {
    if (filter === "all") return true;
    if (filter === "zip") return r.rewardType.startsWith("zip");
    if (filter === "usdc") return r.rewardType.startsWith("usdc");
    if (filter === "nft") return r.rewardType === "nft_weekly";
    return true;
  });

  return (
    <div className="pb-6 space-y-4">
      <WhitelistCampaign />

      <div className="px-4 space-y-4">
        {/* Stats */}
        <div className="flex gap-2 pt-1">
          <StatCard
            icon="⚡"
            label="ZIP Earned"
            value={`${(data?.totals.zipSent ?? 0) + taskZip}`}
            color="#f5a623"
          />
          <StatCard
            icon="💵"
            label="USDC Won"
            value={`$${data?.totals.usdcSent.toFixed(2) ?? "0.00"}`}
            color="#00f5a0"
          />
          <StatCard
            icon="🏆"
            label="OG NFTs"
            value={String(data?.totals.nftsReceived ?? 0)}
            color="#a78bfa"
          />
        </div>

        {/* Weekly standing */}
        {data?.weekScore && (
          <div
            className="rounded-2xl p-4"
            style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}
          >
            <div className="text-xs font-bold tracking-widest text-gray-500 mb-3">THIS WEEK</div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-black text-white">{data.weekScore.score} pts</div>
                <div className="text-gray-500 text-xs mt-0.5">Weekly score</div>
              </div>
              <div className="text-right space-y-1">
                <div className="flex items-center gap-1.5 justify-end">
                  <span className="text-gray-600 text-xs">Streak</span>
                  <span className="text-[#00f5a0] text-xs font-bold">{data.weekScore.streakDays}d</span>
                </div>
                <div className="flex items-center gap-1.5 justify-end">
                  <span className="text-gray-600 text-xs">Tasks</span>
                  <span className="text-[#f5a623] text-xs font-bold">+{data.weekScore.taskPoints}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Task completion */}
        <div
          className="rounded-2xl p-4"
          style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}
        >
          <div className="text-xs font-bold tracking-widest text-gray-500 mb-3">SOCIAL TASKS</div>
          <div className="space-y-2">
            {Object.entries(TASK_LABELS).map(([key, { label, zip }]) => {
              const done = data?.tasks.includes(key) ?? false;
              return (
                <div key={key} className="flex items-center gap-3">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-xs"
                    style={{
                      backgroundColor: done ? "#f5a62320" : "#1a1a1a",
                      border: done ? "1.5px solid #f5a62360" : "1.5px solid #333",
                    }}
                  >
                    {done ? "✓" : ""}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white truncate">{label}</div>
                  </div>
                  <div
                    className="text-xs font-bold shrink-0"
                    style={{ color: done ? "#f5a623" : "#555" }}
                  >
                    +{zip} ZIP
                  </div>
                </div>
              );
            })}
            <div className="flex items-center justify-between pt-2 mt-2 border-t border-[#222]">
              <span className="text-gray-500 text-xs">Task ZIP earned</span>
              <span className="text-[#f5a623] font-bold text-sm">+{taskZip} ZIP</span>
            </div>
          </div>
        </div>

        {/* Reward history */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="text-xs font-bold tracking-widest text-gray-500">REWARD HISTORY</div>
            <div className="flex-1" />
            {(["all", "zip", "usdc", "nft"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className="px-2 py-0.5 rounded-lg text-xs font-bold transition-all"
                style={{
                  backgroundColor: filter === f ? "#ffffff15" : "transparent",
                  color: filter === f ? "#fff" : "#555",
                  border: filter === f ? "1px solid #333" : "1px solid transparent",
                }}
              >
                {f === "all" ? "All" : f.toUpperCase()}
              </button>
            ))}
          </div>

          {filteredHistory.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center py-8 rounded-2xl"
              style={{ backgroundColor: "#141414", border: "1px solid #1e1e1e" }}
            >
              <div className="text-2xl mb-2">📭</div>
              <div className="text-gray-500 text-sm">No rewards yet</div>
              <div className="text-gray-600 text-xs mt-1">
                {filter === "all"
                  ? "Play daily puzzles and complete tasks to earn rewards"
                  : `No ${filter.toUpperCase()} rewards yet`}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredHistory.map((row) => {
                const meta = REWARD_LABELS[row.rewardType] ?? {
                  label: row.rewardType,
                  color: "#888",
                  icon: "🎁",
                };
                const isPending = row.status === "pending";
                const isFailed = row.status === "failed";
                return (
                  <div
                    key={row.id}
                    className="flex items-center gap-3 px-3 py-3 rounded-xl"
                    style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-base shrink-0"
                      style={{
                        backgroundColor: `${meta.color}18`,
                        border: `1.5px solid ${meta.color}40`,
                      }}
                    >
                      {meta.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-white text-sm font-semibold">{meta.label}</div>
                      <div className="text-gray-600 text-xs">
                        {formatDate(row.createdAt)}
                        {row.note && (
                          <span className="ml-1.5 text-gray-500">· {row.note}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      {row.amount && (
                        <div className="font-bold text-sm" style={{ color: meta.color }}>
                          {row.rewardType.startsWith("usdc") ? `$${row.amount}` : `${row.amount}`}
                          {row.rewardType.startsWith("zip") ? " ZIP" : ""}
                        </div>
                      )}
                      {row.rewardType === "nft_weekly" && (
                        <div className="font-bold text-sm" style={{ color: meta.color }}>
                          1 NFT
                        </div>
                      )}
                      <div
                        className="text-xs mt-0.5"
                        style={{
                          color: isFailed ? "#ff4d6d" : isPending ? "#888" : "#00f5a0",
                        }}
                      >
                        {isFailed ? "failed" : isPending ? "pending" : "sent ✓"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
