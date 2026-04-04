"use client";

import { useEffect, useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import {
  getWhitelistStatus,
  claimWhitelistSpot,
} from "@/db/actions/whitelist-actions";
import {
  WHITELIST_TASKS,
  type WhitelistStatus,
} from "@/db/actions/whitelist-defaults";

function ProgressRing({ progress }: { progress: number }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ - (progress / 100) * circ;
  return (
    <svg width={88} height={88} viewBox="0 0 88 88">
      {/* Track */}
      <circle cx={44} cy={44} r={r} fill="none" stroke="#1e1e1e" strokeWidth={6} />
      {/* Progress */}
      <circle
        cx={44} cy={44} r={r}
        fill="none"
        stroke={progress >= 100 ? "#a78bfa" : "#f5a623"}
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 44 44)"
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />
      {/* Label */}
      <text
        x={44} y={44}
        textAnchor="middle"
        dominantBaseline="central"
        fill={progress >= 100 ? "#a78bfa" : "#f5a623"}
        fontSize={16}
        fontWeight="bold"
        fontFamily="monospace"
      >
        {progress}%
      </text>
    </svg>
  );
}

export function WhitelistCampaign() {
  const { data: user } = useFarcasterUser();
  const [status, setStatus] = useState<WhitelistStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [claimMsg, setClaimMsg] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (!user?.fid) return;
    getWhitelistStatus(user.fid).then((s) => {
      setStatus(s);
      setLoading(false);
    });
  }, [user?.fid]);

  const handleClaim = async () => {
    if (!user?.fid || !status) return;
    setClaiming(true);
    const res = await claimWhitelistSpot({
      fid: user.fid,
      username: user.username ?? `fid:${user.fid}`,
      displayName: user.displayName ?? user.username ?? `fid:${user.fid}`,
      avatarUrl: user.pfpUrl ?? null,
      completedTaskIds: status.completedTaskIds,
    });
    setClaimMsg({ text: res.message, ok: res.success });
    if (res.success) {
      setStatus((prev) => prev ? { ...prev, status: "confirmed", qualifiedAt: new Date() } : prev);
    }
    setClaiming(false);
  };

  if (!user?.fid) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-2">
        <div className="text-2xl">🔒</div>
        <div className="text-gray-400 text-sm">Sign in to join the campaign</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600 text-sm">Loading campaign...</div>
      </div>
    );
  }

  const isConfirmed = status?.status === "confirmed" || status?.status === "minted";
  const isMinted = status?.status === "minted";

  return (
    <div className="px-4 pb-6 space-y-4">
      {/* Header card */}
      <div
        className="rounded-2xl p-5"
        style={{
          background: "linear-gradient(135deg, #a78bfa18 0%, #7c3aed08 100%)",
          border: "1.5px solid #a78bfa40",
          boxShadow: "0 0 30px #a78bfa10",
        }}
      >
        <div className="flex items-center gap-4">
          <ProgressRing progress={status?.progress ?? 0} />
          <div className="flex-1">
            <div
              className="text-lg font-black leading-tight"
              style={{ color: "#a78bfa", textShadow: "0 0 12px #a78bfa60" }}
            >
              OG NFT Whitelist
            </div>
            <div className="text-gray-400 text-xs mt-1">
              Complete all tasks to secure your spot for the OG Champion NFT mint
            </div>
            {isConfirmed && !isMinted && (
              <div
                className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
                style={{ backgroundColor: "#a78bfa20", border: "1px solid #a78bfa50", color: "#a78bfa" }}
              >
                ✓ Whitelisted
              </div>
            )}
            {isMinted && (
              <div
                className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
                style={{ backgroundColor: "#00f5a020", border: "1px solid #00f5a050", color: "#00f5a0" }}
              >
                🏆 NFT Minted
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Campaign tasks */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ border: "1.5px solid #1e1e1e" }}
      >
        <div
          className="px-4 py-3 flex items-center justify-between"
          style={{ backgroundColor: "#141414", borderBottom: "1px solid #1e1e1e" }}
        >
          <div className="text-xs font-bold tracking-widest text-gray-500">CAMPAIGN TASKS</div>
          <div className="text-xs text-gray-600">
            {status?.completedTaskIds.length ?? 0}/{WHITELIST_TASKS.length} done
          </div>
        </div>

        <div style={{ backgroundColor: "#0f0f0f" }}>
          {WHITELIST_TASKS.map((task, i) => {
            const done = status?.completedTaskIds.includes(task.id) ?? false;
            const isLast = i === WHITELIST_TASKS.length - 1;
            return (
              <div
                key={task.id}
                className="flex items-center gap-3 px-4 py-3.5"
                style={{
                  borderBottom: isLast ? "none" : "1px solid #1a1a1a",
                }}
              >
                {/* Checkbox */}
                <div
                  className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold transition-all"
                  style={{
                    backgroundColor: done ? "#a78bfa20" : "#141414",
                    border: done ? "1.5px solid #a78bfa60" : "1.5px solid #2a2a2a",
                    color: done ? "#a78bfa" : "transparent",
                  }}
                >
                  ✓
                </div>

                {/* Label */}
                <div className="flex-1 min-w-0">
                  <div
                    className="text-sm font-medium truncate"
                    style={{ color: done ? "#fff" : "#666" }}
                  >
                    {task.label}
                  </div>
                </div>

                {/* Points */}
                <div
                  className="text-xs font-bold shrink-0"
                  style={{ color: done ? "#a78bfa" : "#444" }}
                >
                  +{task.points}pts
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* How points work */}
      <div
        className="rounded-2xl p-4 flex gap-3 items-start"
        style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
      >
        <div className="text-xl shrink-0 mt-0.5">💡</div>
        <div className="text-xs text-gray-500 leading-relaxed">
          Complete all 5 campaign tasks to reach <span className="text-[#a78bfa] font-bold">100%</span> and claim your whitelist spot.
          Whitelisted wallets get early access to mint the <span className="text-white font-semibold">OG Champion NFT</span> at mint price before public launch.
        </div>
      </div>

      {/* CTA */}
      {!isConfirmed ? (
        <div className="space-y-2">
          <button
            onClick={handleClaim}
            disabled={!status?.qualified || claiming}
            className="w-full py-4 rounded-2xl font-bold text-sm transition-all active:scale-95"
            style={{
              background: status?.qualified
                ? "linear-gradient(135deg, #a78bfa, #7c3aed)"
                : "#141414",
              border: status?.qualified ? "none" : "1.5px solid #222",
              color: status?.qualified ? "#fff" : "#444",
              boxShadow: status?.qualified ? "0 0 20px #a78bfa40" : "none",
              opacity: claiming ? 0.7 : 1,
            }}
          >
            {claiming
              ? "Claiming..."
              : status?.qualified
              ? "🏆 Claim Whitelist Spot"
              : `Complete all tasks to qualify (${status?.progress ?? 0}%)`}
          </button>
          {claimMsg && (
            <div
              className="text-center text-sm font-medium py-2"
              style={{ color: claimMsg.ok ? "#a78bfa" : "#ff4d6d" }}
            >
              {claimMsg.text}
            </div>
          )}
        </div>
      ) : (
        <div
          className="w-full py-4 rounded-2xl text-center font-bold text-sm"
          style={{
            background: isMinted
              ? "linear-gradient(135deg, #00f5a020, #00f5a008)"
              : "linear-gradient(135deg, #a78bfa20, #7c3aed08)",
            border: isMinted ? "1.5px solid #00f5a040" : "1.5px solid #a78bfa40",
            color: isMinted ? "#00f5a0" : "#a78bfa",
          }}
        >
          {isMinted ? "🏆 OG NFT Minted — You're an OG!" : "✓ Whitelist confirmed — mint opens soon!"}
        </div>
      )}
    </div>
  );
}
