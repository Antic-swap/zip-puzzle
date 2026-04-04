"use client";

import { useEffect, useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { ShareButton } from "@/neynar-farcaster-sdk/mini";
import { SOCIAL, ZIP_REWARDS } from "@/features/app/token-config";

const SOCIAL_TASKS = [
  {
    id: "follow_x",
    label: `Follow @${SOCIAL.xHandle} on X`,
    desc: "Twitter / X",
    reward: ZIP_REWARDS.followX,
    url: `https://x.com/intent/follow?screen_name=${SOCIAL.xHandle}`,
    icon: "𝕏",
    color: "#ffffff",
  },
  {
    id: "follow_farcaster",
    label: `Follow @${SOCIAL.farcasterHandle} on Farcaster`,
    desc: "Warpcast",
    reward: ZIP_REWARDS.followFarcaster,
    url: `https://warpcast.com/${SOCIAL.farcasterHandle}`,
    icon: "⬡",
    color: "#a78bfa",
  },
  {
    id: "join_telegram",
    label: "Join our Telegram",
    desc: SOCIAL.telegramLink,
    reward: ZIP_REWARDS.joinTelegram,
    url: SOCIAL.telegramLink,
    icon: "✈",
    color: "#38bdf8",
  },
];

export function TasksPanel() {
  const { data: user } = useFarcasterUser();
  const [completed, setCompleted] = useState<string[]>([]);
  const [verifying, setVerifying] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.fid) return;
    fetch(`/api/tasks/verify?fid=${user.fid}`)
      .then((r) => r.json())
      .then((d) => setCompleted(d.completedTasks ?? []));
  }, [user?.fid]);

  const claimTask = async (taskId: string, url: string) => {
    window.open(url, "_blank");
    if (!user?.fid) return;
    setVerifying(taskId);
    await new Promise((r) => setTimeout(r, 2000));
    try {
      const res = await fetch("/api/tasks/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fid: user.fid, taskType: taskId }),
      });
      const data = await res.json();
      if (data.success) setCompleted(data.completedTasks ?? []);
    } catch {}
    setVerifying(null);
  };

  const claimShareTask = async () => {
    if (!user?.fid) return;
    setVerifying("share_rank");
    await new Promise((r) => setTimeout(r, 1500));
    try {
      const res = await fetch("/api/tasks/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fid: user.fid, taskType: "share_rank" }),
      });
      const data = await res.json();
      if (data.success) setCompleted(data.completedTasks ?? []);
    } catch {}
    setVerifying(null);
  };

  const shareRankDone = completed.includes("share_rank");
  const socialTotal = SOCIAL_TASKS.filter((t) => completed.includes(t.id)).reduce((s, t) => s + t.reward, 0);
  const shareTotal = shareRankDone ? ZIP_REWARDS.shareRank : 0;
  const totalEarned = socialTotal + shareTotal;

  return (
    <div className="px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-white font-bold text-base">Earn ZIP Tokens</div>
          <div className="text-gray-500 text-xs mt-0.5">
            Complete tasks for up to {ZIP_REWARDS.followX + ZIP_REWARDS.followFarcaster + ZIP_REWARDS.joinTelegram + ZIP_REWARDS.shareRank} ZIP
          </div>
        </div>
        {totalEarned > 0 && (
          <div
            className="px-3 py-1.5 rounded-xl text-sm font-bold"
            style={{ backgroundColor: "#f5a62320", border: "1px solid #f5a62340", color: "#f5a623" }}
          >
            +{totalEarned} ZIP
          </div>
        )}
      </div>

      <div className="space-y-3">
        {/* Social tasks */}
        {SOCIAL_TASKS.map((task) => {
          const done = completed.includes(task.id);
          const busy = verifying === task.id;
          return (
            <div
              key={task.id}
              className="flex items-center gap-3 p-4 rounded-2xl"
              style={{
                backgroundColor: "#141414",
                border: done ? `1.5px solid ${task.color}40` : "1.5px solid #222",
              }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 font-bold"
                style={{ backgroundColor: `${task.color}15`, color: task.color, border: `1px solid ${task.color}30` }}
              >
                {task.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-white text-sm font-semibold truncate">{task.label}</div>
                <div className="text-[#f5a623] text-xs mt-0.5 font-bold">+{task.reward} ZIP</div>
              </div>
              <button
                onClick={() => !done && claimTask(task.id, task.url)}
                disabled={done || busy}
                className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                style={{
                  backgroundColor: done ? `${task.color}20` : `${task.color}25`,
                  border: `1.5px solid ${done ? task.color + "50" : task.color + "40"}`,
                  color: task.color,
                  opacity: busy ? 0.7 : 1,
                }}
              >
                {done ? "✓ Done" : busy ? "..." : "Go →"}
              </button>
            </div>
          );
        })}

        {/* Share rank task */}
        <div
          className="flex items-center gap-3 p-4 rounded-2xl"
          style={{
            backgroundColor: "#141414",
            border: shareRankDone ? "1.5px solid #00f5a040" : "1.5px solid #222",
          }}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
            style={{ backgroundColor: "#00f5a015", border: "1px solid #00f5a030" }}
          >
            📣
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-sm font-semibold">Share your ZIP rank</div>
            <div className="text-[#f5a623] text-xs mt-0.5 font-bold">+{ZIP_REWARDS.shareRank} ZIP</div>
          </div>
          {shareRankDone ? (
            <div
              className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold"
              style={{ backgroundColor: "#00f5a020", border: "1.5px solid #00f5a050", color: "#00f5a0" }}
            >
              ✓ Done
            </div>
          ) : verifying === "share_rank" ? (
            <div
              className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold"
              style={{ backgroundColor: "#00f5a010", border: "1.5px solid #00f5a030", color: "#00f5a0", opacity: 0.7 }}
            >
              ...
            </div>
          ) : (
            <div className="shrink-0">
              <ShareButton
                text="🧩 ZIP Puzzle is LIVE on Farcaster!\n\n⚡ Earn real $ZIP tokens just by playing\n💵 Win USDC rewards + OG Champion NFT\n🏆 $ZIP listing soon on MEXC & Gate.io\n\nConnect dots → fill the grid → get paid. This is the puzzle game with real rewards 👇"
                queryParams={{ ref: "share_task" }}
                variant="default"
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#00f5a025] border border-[#00f5a040] text-[#00f5a0]"
                onSuccess={claimShareTask}
              >
                Share →
              </ShareButton>
            </div>
          )}
        </div>
      </div>

      {/* Breakdown */}
      <div
        className="mt-4 p-4 rounded-2xl"
        style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}
      >
        <div className="text-xs text-gray-500 font-bold tracking-widest mb-2">ZIP REWARDS BREAKDOWN</div>
        <div className="space-y-1.5">
          {[
            { label: "Social tasks", value: `up to ${ZIP_REWARDS.followX + ZIP_REWARDS.followFarcaster + ZIP_REWARDS.joinTelegram}` },
            { label: "Share your rank", value: `${ZIP_REWARDS.shareRank} ZIP` },
            { label: "Daily play streak", value: `up to ${ZIP_REWARDS.dailyPlayMax}` },
            { label: "Farcaster reputation", value: `up to ${ZIP_REWARDS.reputationMax}` },
            { label: "Weekly top 20", value: `${ZIP_REWARDS.weeklyTop20} ZIP` },
          ].map((item) => (
            <div key={item.label} className="flex justify-between text-xs">
              <span className="text-gray-500">{item.label}</span>
              <span className="text-[#f5a623] font-semibold">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
