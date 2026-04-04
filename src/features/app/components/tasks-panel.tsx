"use client";

import { useEffect, useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { SOCIAL, ZIP_REWARDS } from "@/features/app/token-config";

const TASKS = [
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
    // Short delay so user can actually do the action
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

  const totalEarned = TASKS.filter((t) => completed.includes(t.id)).reduce((s, t) => s + t.reward, 0);

  return (
    <div className="px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-white font-bold text-base">Earn ZIP Tokens</div>
          <div className="text-gray-500 text-xs mt-0.5">Complete tasks for up to {ZIP_REWARDS.followX + ZIP_REWARDS.followFarcaster + ZIP_REWARDS.joinTelegram} ZIP</div>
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
        {TASKS.map((task) => {
          const done = completed.includes(task.id);
          const busy = verifying === task.id;
          return (
            <div
              key={task.id}
              className="flex items-center gap-3 p-4 rounded-2xl"
              style={{
                backgroundColor: done ? "#141414" : "#141414",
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
                <div className="text-gray-500 text-xs mt-0.5">
                  +{task.reward} ZIP
                </div>
              </div>
              <button
                onClick={() => !done && claimTask(task.id, task.url)}
                disabled={done || busy}
                className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                style={{
                  backgroundColor: done ? `${task.color}20` : `${task.color}25`,
                  border: `1.5px solid ${done ? task.color + "50" : task.color + "40"}`,
                  color: done ? task.color : task.color,
                  opacity: busy ? 0.7 : 1,
                }}
              >
                {done ? "✓ Done" : busy ? "..." : "Go →"}
              </button>
            </div>
          );
        })}
      </div>

      <div
        className="mt-4 p-4 rounded-2xl"
        style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}
      >
        <div className="text-xs text-gray-500 font-bold tracking-widest mb-2">DAILY ZIP BREAKDOWN</div>
        <div className="space-y-1.5">
          {[
            { label: "Follow tasks", value: `up to ${ZIP_REWARDS.followX + ZIP_REWARDS.followFarcaster + ZIP_REWARDS.joinTelegram}` },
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
