"use client";

import { useEffect, useState, useCallback } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import {
  getWeeklyLeaderboard,
  getRewardHistory,
  getAllPlayers,
  isZipDistributionActive,
  setAppConfig,
} from "@/db/actions/reward-actions";
import { getWhitelistEntries, updateWhitelistStatus } from "@/db/actions/whitelist-actions";
import {
  getMintConfig,
  setMintStatus,
  setMintPrices,
  setMintDate,
  type MintConfig,
} from "@/db/actions/mint-config-actions";
import {
  getTokenInfo,
  saveTokenInfo,
  type TokenInfo,
  type RoadmapPhase,
  type ExchangeListing,
} from "@/db/actions/token-info-actions";
import {
  DEFAULT_ROADMAP,
  DEFAULT_LISTINGS,
} from "@/db/actions/token-info-defaults";
import { getWeekKey } from "@/features/app/token-config";
import { SOCIAL } from "@/features/app/token-config";
import { getAllDailyPuzzles, getTodayKey, getDailyPuzzle } from "@/features/app/daily-puzzle";
import type { Cell, PuzzleLevel } from "@/features/app/types";

type Tab = "weekly" | "players" | "rewards" | "send" | "whitelist" | "nft" | "zip" | "puzzles";

interface Player {
  fid: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  currentStreak: number;
  bestStreak: number;
  lastDateKey: string;
}

interface WeeklyRow {
  fid: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  score: number;
  streakDays: number;
  avgElapsedMs: number;
  taskPoints: number;
  reputationPoints: number;
}

interface RewardRow {
  id: string;
  fid: number;
  username: string;
  displayName: string;
  rewardType: string;
  amount: string | null;
  txHash: string | null;
  weekKey: string | null;
  note: string | null;
  status: string;
  createdAt: Date;
}

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}:${String(s % 60).padStart(2, "0")}` : `${s}s`;
}

function getRankBadge(rank: number) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
}

export default function AdminPanel() {
  const { data: user } = useFarcasterUser();
  const creatorFid = parseInt(process.env.NEXT_PUBLIC_USER_FID ?? "0");
  const isCreator = user?.fid === creatorFid;

  const [tab, setTab] = useState<Tab>("weekly");
  const [weeklyRows, setWeeklyRows] = useState<WeeklyRow[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [rewards, setRewards] = useState<RewardRow[]>([]);
  const [whitelist, setWhitelist] = useState<{fid:number;username:string;displayName:string;qualifiedAt:Date|null;status:string}[]>([]);
  const [zipActive, setZipActive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // NFT mint config state
  const [mintConfig, setMintConfig] = useState<MintConfig>({
    mintStatus: "closed",
    wlPriceEth: 0.0005,
    publicPriceEth: 0.002,
    mintDateIso: "2026-04-19T18:00:00Z",
  });
  const [mintSaving, setMintSaving] = useState(false);
  const [wlPriceInput, setWlPriceInput] = useState("0.0005");
  const [pubPriceInput, setPubPriceInput] = useState("0.002");
  const [mintDateInput, setMintDateInput] = useState("2026-04-19T18:00");

  // ZIP token info state
  const [tokenInfo, setTokenInfo] = useState<TokenInfo | null>(null);
  const [tokenSaving, setTokenSaving] = useState(false);
  const [tInput, setTInput] = useState({
    tokenPrice: "TBA",
    tgeDate: "TBA",
    circulatingSupply: "TBA",
    contractAddress: "TBA",
  });
  const [roadmap, setRoadmap] = useState<RoadmapPhase[]>(DEFAULT_ROADMAP);
  const [listings, setListings] = useState<ExchangeListing[]>(DEFAULT_LISTINGS);

  // Send USDC form
  const [selectedFid, setSelectedFid] = useState<number | null>(null);
  const [selectedName, setSelectedName] = useState("");
  const [usdcAmount, setUsdcAmount] = useState("");
  const [usdcNote, setUsdcNote] = useState("");
  // Send ZIP form
  const [zipFid, setZipFid] = useState<number | null>(null);
  const [zipName, setZipName] = useState("");
  const [zipAmount, setZipAmount] = useState("1000");

  const weekKey = getWeekKey();

  const showToast = (msg: string, ok: boolean) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    const [wb, pb, rb, zipStatus, wl, mc] = await Promise.all([
      getWeeklyLeaderboard(weekKey, 20),
      getAllPlayers(100),
      getRewardHistory(50),
      isZipDistributionActive(),
      getWhitelistEntries(200),
      getMintConfig(),
    ]);
    setWeeklyRows(wb as WeeklyRow[]);
    setPlayers(pb as Player[]);
    setRewards(rb as RewardRow[]);
    setZipActive(zipStatus);
    setWhitelist(wl as typeof whitelist);
    setMintConfig(mc);
    setWlPriceInput(mc.wlPriceEth.toString());
    setPubPriceInput(mc.publicPriceEth.toString());
    setMintDateInput(mc.mintDateIso.slice(0, 16));

    const ti = await getTokenInfo();
    setTokenInfo(ti);
    setTInput({
      tokenPrice: ti.tokenPrice,
      tgeDate: ti.tgeDate,
      circulatingSupply: ti.circulatingSupply,
      contractAddress: ti.contractAddress,
    });
    setRoadmap(ti.roadmapJson ? JSON.parse(ti.roadmapJson) : DEFAULT_ROADMAP);
    setListings(ti.listingsJson ? JSON.parse(ti.listingsJson) : DEFAULT_LISTINGS);

    setLoading(false);
  }, [weekKey]);

  const saveToken = async () => {
    setTokenSaving(true);
    try {
      await saveTokenInfo({
        tokenPrice: tInput.tokenPrice,
        tgeDate: tInput.tgeDate,
        circulatingSupply: tInput.circulatingSupply,
        contractAddress: tInput.contractAddress,
        roadmapJson: JSON.stringify(roadmap),
        listingsJson: JSON.stringify(listings),
      });
      showToast("ZIP token info saved ✓", true);
    } catch {
      showToast("Failed to save token info", false);
    }
    setTokenSaving(false);
  };

  const cycleListingStatus = (idx: number) => {
    const order: ExchangeListing["status"][] = ["tba", "announced", "live"];
    setListings((prev) => prev.map((l, i) => i === idx
      ? { ...l, status: order[(order.indexOf(l.status) + 1) % order.length] }
      : l
    ));
  };

  const cycleRoadmapStatus = (idx: number) => {
    const order: RoadmapPhase["status"][] = ["upcoming", "active", "done"];
    setRoadmap((prev) => prev.map((p, i) => i === idx
      ? { ...p, status: order[(order.indexOf(p.status) + 1) % order.length] }
      : p
    ));
  };

  const saveMintConfig = async () => {
    setMintSaving(true);
    try {
      const wl = parseFloat(wlPriceInput);
      const pub = parseFloat(pubPriceInput);
      const dateIso = new Date(mintDateInput + ":00Z").toISOString();
      await Promise.all([
        setMintPrices(wl, pub),
        setMintDate(dateIso),
      ]);
      setMintConfig((prev) => ({ ...prev, wlPriceEth: wl, publicPriceEth: pub, mintDateIso: dateIso }));
      showToast("Mint config saved ✓", true);
    } catch {
      showToast("Failed to save config", false);
    }
    setMintSaving(false);
  };

  const updateMintStatus = async (status: MintConfig["mintStatus"]) => {
    setMintConfig((prev) => ({ ...prev, mintStatus: status }));
    await setMintStatus(status);
    showToast(
      status === "closed" ? "Mint closed" :
      status === "whitelist" ? "Mint open for WL only" :
      "Mint open to public",
      true
    );
  };

  useEffect(() => { if (isCreator) loadData(); }, [isCreator, loadData]);

  const toggleZip = async () => {
    const newVal = !zipActive;
    setZipActive(newVal);
    await setAppConfig("zip_distribution_active", newVal ? "true" : "false");
    showToast(`Daily ZIP distribution ${newVal ? "resumed" : "paused"}`, true);
  };

  const sendUsdc = async () => {
    if (!selectedFid || !usdcAmount) return;
    setSending("usdc");
    try {
      const res = await fetch("/api/admin/send-usdc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientFid: selectedFid,
          amountUsdc: parseFloat(usdcAmount),
          note: usdcNote || null,
          callerFid: user?.fid,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Sent ${usdcAmount} USDC to ${selectedName} ✓`, true);
        setSelectedFid(null); setSelectedName(""); setUsdcAmount(""); setUsdcNote("");
        loadData();
      } else {
        showToast(data.error ?? "Send failed", false);
      }
    } catch { showToast("Network error", false); }
    setSending(null);
  };

  const sendZip = async () => {
    if (!zipFid || !zipAmount) return;
    setSending("zip");
    try {
      const res = await fetch("/api/admin/send-zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientFid: zipFid,
          amount: parseInt(zipAmount),
          rewardType: "zip_custom",
          weekKey,
          callerFid: user?.fid,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Sent ${zipAmount} ZIP to ${zipName} ✓`, true);
        setZipFid(null); setZipName(""); setZipAmount("1000");
        loadData();
      } else {
        showToast(data.error ?? "Send failed", false);
      }
    } catch { showToast("Network error", false); }
    setSending(null);
  };

  const sendNft = async (recipientFid: number, rank: number) => {
    setSending(`nft-${recipientFid}`);
    try {
      const res = await fetch("/api/admin/send-nft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientFid, rank, weekKey, callerFid: user?.fid }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`OG NFT sent to rank #${rank} ✓`, true);
        loadData();
      } else if (data.manual) {
        showToast(`NFT queued as pending — send manually to ${data.recipientAddress}`, false);
      } else {
        showToast(data.error ?? "NFT send failed", false);
      }
    } catch { showToast("Network error", false); }
    setSending(null);
  };

  // ─── Access guard ─────────────────────────────────────────────────────────

  if (!user) {
    return (
      <div className="flex items-center justify-center h-dvh bg-[#0a0a0a]">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  if (!isCreator) {
    return (
      <div className="flex flex-col items-center justify-center h-dvh bg-[#0a0a0a] gap-4">
        <div className="text-4xl">🔒</div>
        <div className="text-white font-bold text-lg">Creator Only</div>
        <div className="text-gray-500 text-sm">This panel is restricted to the app creator.</div>
      </div>
    );
  }

  // ─── Dashboard ────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-dvh bg-[#0a0a0a] text-white overflow-hidden">
      {/* Toast */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xl"
          style={{ backgroundColor: toast.ok ? "#00f5a0" : "#ff4d4d", color: "#000", minWidth: 200, textAlign: "center" }}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="px-5 pt-6 pb-4 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black" style={{ textShadow: "0 0 16px #00f5a060" }}>
              ZIP Control Panel
            </h1>
            <p className="text-gray-500 text-xs mt-0.5">{weekKey}</p>
          </div>
          <button
            onClick={toggleZip}
            className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all"
            style={{
              backgroundColor: zipActive ? "#00f5a020" : "#ff4d6d20",
              border: zipActive ? "1.5px solid #00f5a050" : "1.5px solid #ff4d6d50",
              color: zipActive ? "#00f5a0" : "#ff4d6d",
            }}
          >
            {zipActive ? "⚡ ZIP Active" : "⏸ ZIP Paused"}
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2 mt-4">
          {[
            { label: "Players", value: players.length },
            { label: "Weekly Top", value: weeklyRows.length },
            { label: "Rewards Sent", value: rewards.filter((r) => r.status === "sent").length },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-[#141414] border border-[#222] py-2 text-center">
              <div className="text-lg font-black text-white">{s.value}</div>
              <div className="text-xs text-gray-500">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-5 pb-3 shrink-0 overflow-x-auto">
        {([
          { id: "weekly", label: "Weekly" },
          { id: "players", label: "Players" },
          { id: "send", label: "Send" },
          { id: "rewards", label: "History" },
          { id: "whitelist", label: `WL (${whitelist.length})` },
          { id: "nft", label: "💎 NFT Mint" },
          { id: "zip", label: "⚡ ZIP Token" },
          { id: "puzzles", label: "🧩 Puzzles" },
        ] as { id: Tab; label: string }[]).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="shrink-0 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
            style={{
              backgroundColor: tab === t.id ? "#a78bfa20" : "#141414",
              border: tab === t.id ? "1.5px solid #a78bfa50" : "1.5px solid #222",
              color: tab === t.id ? "#a78bfa" : "#666",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 pb-6">

        {/* ── Weekly leaderboard ── */}
        {tab === "weekly" && (
          <div className="space-y-2">
            {loading && <div className="text-gray-600 text-sm text-center py-8">Loading...</div>}
            {!loading && weeklyRows.length === 0 && (
              <div className="text-center py-12 text-gray-600 text-sm">No scores this week yet.</div>
            )}
            {weeklyRows.map((row, i) => (
              <div
                key={row.fid}
                className="rounded-2xl p-4"
                style={{
                  backgroundColor: i < 3 ? "#00f5a008" : "#141414",
                  border: i < 3 ? "1.5px solid #00f5a030" : "1.5px solid #1e1e1e",
                }}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="text-xl w-8 text-center font-black">{getRankBadge(i + 1)}</div>
                  {row.avatarUrl && (
                    <img src={row.avatarUrl} className="w-9 h-9 rounded-full object-cover" alt="" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-semibold text-sm truncate">{row.displayName}</div>
                    <div className="text-gray-500 text-xs">@{row.username}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[#00f5a0] font-black text-base">{row.score}</div>
                    <div className="text-gray-600 text-xs">pts</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="bg-[#0a0a0a] rounded-lg py-1.5 text-center">
                    <div className="text-white text-xs font-bold">{row.streakDays}d</div>
                    <div className="text-gray-600 text-xs">streak</div>
                  </div>
                  <div className="bg-[#0a0a0a] rounded-lg py-1.5 text-center">
                    <div className="text-white text-xs font-bold">{formatTime(row.avgElapsedMs)}</div>
                    <div className="text-gray-600 text-xs">avg time</div>
                  </div>
                  <div className="bg-[#0a0a0a] rounded-lg py-1.5 text-center">
                    <div className="text-white text-xs font-bold">{row.taskPoints}</div>
                    <div className="text-gray-600 text-xs">tasks</div>
                  </div>
                </div>

                {/* Action buttons for top 3 */}
                {i < 3 && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => sendNft(row.fid, i + 1)}
                      disabled={sending === `nft-${row.fid}`}
                      className="flex-1 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                      style={{ backgroundColor: "#a78bfa20", border: "1px solid #a78bfa50", color: "#a78bfa" }}
                    >
                      {sending === `nft-${row.fid}` ? "Sending..." : "🏆 Send NFT"}
                    </button>
                    <button
                      onClick={() => { setSelectedFid(row.fid); setSelectedName(row.displayName); setTab("send"); }}
                      className="flex-1 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                      style={{ backgroundColor: "#00f5a020", border: "1px solid #00f5a050", color: "#00f5a0" }}
                    >
                      💰 Send USDC
                    </button>
                    <button
                      onClick={() => { setZipFid(row.fid); setZipName(row.displayName); setTab("send"); }}
                      className="flex-1 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                      style={{ backgroundColor: "#f5a62320", border: "1px solid #f5a62350", color: "#f5a623" }}
                    >
                      ⚡ Send ZIP
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── All players ── */}
        {tab === "players" && (
          <div className="space-y-2">
            {loading && <div className="text-gray-600 text-sm text-center py-8">Loading...</div>}
            {players.map((p) => (
              <div
                key={p.fid}
                className="flex items-center gap-3 p-3 rounded-2xl"
                style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
              >
                {p.avatarUrl ? (
                  <img src={p.avatarUrl} className="w-10 h-10 rounded-full object-cover shrink-0" alt="" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#222] flex items-center justify-center text-sm font-bold text-gray-400 shrink-0">
                    {p.displayName[0]?.toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-semibold truncate">{p.displayName}</div>
                  <div className="text-gray-500 text-xs">@{p.username} · FID {p.fid}</div>
                  <div className="text-gray-600 text-xs mt-0.5">
                    ⚡ {p.currentStreak} day streak · Best {p.bestStreak}
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    onClick={() => { setSelectedFid(p.fid); setSelectedName(p.displayName); setTab("send"); }}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold"
                    style={{ backgroundColor: "#00f5a015", border: "1px solid #00f5a040", color: "#00f5a0" }}
                  >
                    USDC
                  </button>
                  <button
                    onClick={() => { setZipFid(p.fid); setZipName(p.displayName); setTab("send"); }}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold"
                    style={{ backgroundColor: "#f5a62315", border: "1px solid #f5a62340", color: "#f5a623" }}
                  >
                    ZIP
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Send rewards ── */}
        {tab === "send" && (
          <div className="space-y-5">
            {/* Send USDC */}
            <div className="rounded-2xl p-5" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-[#00f5a0] font-bold text-sm mb-4 tracking-widest">SEND USDC (1–100)</div>

              {selectedFid ? (
                <div className="flex items-center gap-3 mb-3 p-3 rounded-xl" style={{ backgroundColor: "#0a0a0a", border: "1px solid #2a2a2a" }}>
                  <div className="text-white text-sm font-semibold">{selectedName}</div>
                  <div className="text-gray-500 text-xs ml-auto">FID {selectedFid}</div>
                  <button onClick={() => { setSelectedFid(null); setSelectedName(""); }} className="text-gray-600 text-xs">✕</button>
                </div>
              ) : (
                <input
                  type="number"
                  placeholder="Recipient FID"
                  className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm mb-3 outline-none"
                  onChange={(e) => setSelectedFid(parseInt(e.target.value) || null)}
                />
              )}

              <div className="flex gap-2 mb-3">
                {[5, 10, 20, 50, 100].map((v) => (
                  <button
                    key={v}
                    onClick={() => setUsdcAmount(v.toString())}
                    className="flex-1 py-2 rounded-xl text-xs font-bold transition-all"
                    style={{
                      backgroundColor: usdcAmount === v.toString() ? "#00f5a030" : "#0a0a0a",
                      border: usdcAmount === v.toString() ? "1.5px solid #00f5a060" : "1px solid #2a2a2a",
                      color: usdcAmount === v.toString() ? "#00f5a0" : "#555",
                    }}
                  >
                    ${v}
                  </button>
                ))}
              </div>

              <input
                type="number"
                placeholder="Custom amount (1–100)"
                value={usdcAmount}
                onChange={(e) => setUsdcAmount(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm mb-3 outline-none"
              />

              <input
                type="text"
                placeholder="Note (optional — e.g. 'Random winner April 4')"
                value={usdcNote}
                onChange={(e) => setUsdcNote(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm mb-4 outline-none"
              />

              <button
                onClick={sendUsdc}
                disabled={!selectedFid || !usdcAmount || sending === "usdc"}
                className="w-full py-3.5 rounded-xl font-bold text-sm transition-all active:scale-95"
                style={{
                  background: selectedFid && usdcAmount ? "linear-gradient(135deg, #00f5a0, #00f5a0cc)" : "#1a1a1a",
                  color: selectedFid && usdcAmount ? "#000" : "#444",
                  border: "none",
                  opacity: sending === "usdc" ? 0.7 : 1,
                }}
              >
                {sending === "usdc" ? "Sending..." : `Send ${usdcAmount ? `$${usdcAmount}` : ""} USDC`}
              </button>
            </div>

            {/* Send ZIP */}
            <div className="rounded-2xl p-5" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-[#f5a623] font-bold text-sm mb-4 tracking-widest">SEND ZIP TOKENS</div>

              {zipFid ? (
                <div className="flex items-center gap-3 mb-3 p-3 rounded-xl" style={{ backgroundColor: "#0a0a0a", border: "1px solid #2a2a2a" }}>
                  <div className="text-white text-sm font-semibold">{zipName}</div>
                  <div className="text-gray-500 text-xs ml-auto">FID {zipFid}</div>
                  <button onClick={() => { setZipFid(null); setZipName(""); }} className="text-gray-600 text-xs">✕</button>
                </div>
              ) : (
                <input
                  type="number"
                  placeholder="Recipient FID"
                  className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm mb-3 outline-none"
                  onChange={(e) => setZipFid(parseInt(e.target.value) || null)}
                />
              )}

              <div className="flex gap-2 mb-3">
                {[500, 1000, 2000, 3000].map((v) => (
                  <button
                    key={v}
                    onClick={() => setZipAmount(v.toString())}
                    className="flex-1 py-2 rounded-xl text-xs font-bold transition-all"
                    style={{
                      backgroundColor: zipAmount === v.toString() ? "#f5a62330" : "#0a0a0a",
                      border: zipAmount === v.toString() ? "1.5px solid #f5a62360" : "1px solid #2a2a2a",
                      color: zipAmount === v.toString() ? "#f5a623" : "#555",
                    }}
                  >
                    {v >= 1000 ? `${v / 1000}k` : v}
                  </button>
                ))}
              </div>

              <input
                type="number"
                placeholder="ZIP amount"
                value={zipAmount}
                onChange={(e) => setZipAmount(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm mb-4 outline-none"
              />

              <button
                onClick={sendZip}
                disabled={!zipFid || !zipAmount || sending === "zip"}
                className="w-full py-3.5 rounded-xl font-bold text-sm transition-all active:scale-95"
                style={{
                  background: zipFid && zipAmount ? "linear-gradient(135deg, #f5a623, #f5a623cc)" : "#1a1a1a",
                  color: zipFid && zipAmount ? "#000" : "#444",
                  border: "none",
                  opacity: sending === "zip" ? 0.7 : 1,
                }}
              >
                {sending === "zip" ? "Sending..." : `Send ${zipAmount} ZIP`}
              </button>
            </div>

            {/* Setup status */}
            <div className="rounded-2xl p-4" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-gray-400 font-bold text-xs mb-3 tracking-widest">CONTRACT STATUS</div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">ZIP Token</span>
                  <span style={{ color: process.env.NEXT_PUBLIC_ZIP_TOKEN_ADDRESS ? "#00f5a0" : "#f5a623" }}>
                    {process.env.NEXT_PUBLIC_ZIP_TOKEN_ADDRESS ? "✓ Deployed" : "⚠ Not set"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">OG NFT</span>
                  <span style={{ color: process.env.NEXT_PUBLIC_OG_NFT_ADDRESS ? "#00f5a0" : "#f5a623" }}>
                    {process.env.NEXT_PUBLIC_OG_NFT_ADDRESS ? "✓ Deployed" : "⚠ Not set"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">X Handle</span>
                  <span className="text-gray-300">@{SOCIAL.xHandle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Farcaster</span>
                  <span className="text-gray-300">@{SOCIAL.farcasterHandle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Telegram</span>
                  <span className="text-gray-300">@{SOCIAL.telegramHandle}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Reward history ── */}
        {tab === "rewards" && (
          <div className="space-y-2">
            {loading && <div className="text-gray-600 text-sm text-center py-8">Loading...</div>}
            {!loading && rewards.length === 0 && (
              <div className="text-center py-12 text-gray-600 text-sm">No rewards sent yet.</div>
            )}
            {rewards.map((r) => {
              const typeColor: Record<string, string> = {
                usdc_custom: "#00f5a0",
                zip_daily: "#f5a623",
                zip_weekly: "#f5a623",
                zip_custom: "#f5a623",
                nft_weekly: "#a78bfa",
              };
              const color = typeColor[r.rewardType] ?? "#888";
              return (
                <div
                  key={r.id}
                  className="rounded-xl p-3"
                  style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="text-white text-sm font-semibold">{r.displayName}</div>
                    <div
                      className="text-xs font-bold px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: `${color}20`, color }}
                    >
                      {r.rewardType.replace("_", " ").toUpperCase()}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-gray-500 text-xs">
                      {r.amount && <span className="text-gray-300 font-bold mr-2">{r.amount} {r.rewardType.includes("usdc") ? "USDC" : "ZIP"}</span>}
                      {r.note && <span className="text-gray-600">"{r.note}"</span>}
                    </div>
                    <div
                      className="text-xs font-semibold"
                      style={{ color: r.status === "sent" ? "#00f5a0" : r.status === "failed" ? "#ff4d6d" : "#888" }}
                    >
                      {r.status === "sent" ? "✓ Sent" : r.status === "failed" ? "✗ Failed" : "⏳ Pending"}
                    </div>
                  </div>
                  {r.txHash && (
                    <div className="text-gray-700 text-xs mt-1 font-mono truncate">
                      {r.txHash.slice(0, 20)}...
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Whitelist ── */}
        {tab === "whitelist" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-1">
              <div className="text-xs font-bold tracking-widest text-gray-500">OG NFT WHITELIST</div>
              <div
                className="text-xs px-2 py-1 rounded-lg font-bold"
                style={{ backgroundColor: "#a78bfa20", color: "#a78bfa", border: "1px solid #a78bfa40" }}
              >
                {whitelist.length} spots claimed
              </div>
            </div>
            {loading && <div className="text-gray-600 text-sm text-center py-8">Loading...</div>}
            {!loading && whitelist.length === 0 && (
              <div className="text-center py-12 text-gray-600 text-sm">No whitelist entries yet.</div>
            )}
            {whitelist.map((entry, i) => (
              <div
                key={entry.fid}
                className="flex items-center gap-3 p-3 rounded-xl"
                style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
              >
                <div className="text-gray-600 text-xs w-5 text-center">{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-semibold truncate">{entry.displayName}</div>
                  <div className="text-gray-600 text-xs">@{entry.username} · FID {entry.fid}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="text-xs px-2 py-1 rounded-lg font-bold"
                    style={{
                      backgroundColor: entry.status === "minted" ? "#00f5a020" : "#a78bfa20",
                      color: entry.status === "minted" ? "#00f5a0" : "#a78bfa",
                      border: `1px solid ${entry.status === "minted" ? "#00f5a040" : "#a78bfa40"}`,
                    }}
                  >
                    {entry.status === "minted" ? "Minted" : "Confirmed"}
                  </div>
                  {entry.status !== "minted" && (
                    <button
                      onClick={async () => {
                        await updateWhitelistStatus(entry.fid, "minted");
                        setWhitelist((prev) =>
                          prev.map((e) => e.fid === entry.fid ? { ...e, status: "minted" } : e)
                        );
                        showToast(`Marked ${entry.displayName} as minted`, true);
                      }}
                      className="text-xs px-2 py-1 rounded-lg font-bold transition-all active:scale-95"
                      style={{ backgroundColor: "#00f5a010", color: "#00f5a0", border: "1px solid #00f5a030" }}
                    >
                      Mark Minted
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {/* ── NFT Mint Control ── */}
        {tab === "nft" && (
          <div className="space-y-5">

            {/* Mint status toggle */}
            <div className="rounded-2xl p-5" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-xs font-bold tracking-widest text-gray-500 mb-4">MINT STATUS</div>
              <div className="flex flex-col gap-2">
                {([
                  { status: "closed" as const, label: "🔒 Closed", desc: "No one can mint", color: "#ff4d6d" },
                  { status: "whitelist" as const, label: "⭐ Whitelist Only", desc: "Only WL wallets can mint", color: "#a78bfa" },
                  { status: "public" as const, label: "🌐 Public Open", desc: "Everyone can mint", color: "#00c878" },
                ]).map((opt) => (
                  <button
                    key={opt.status}
                    onClick={() => updateMintStatus(opt.status)}
                    className="flex items-center gap-3 px-4 py-3.5 rounded-xl text-left transition-all active:scale-95"
                    style={{
                      backgroundColor: mintConfig.mintStatus === opt.status ? `${opt.color}15` : "#0a0a0a",
                      border: mintConfig.mintStatus === opt.status ? `2px solid ${opt.color}60` : "1.5px solid #1e1e1e",
                    }}
                  >
                    <div
                      className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center"
                      style={{
                        border: `2px solid ${opt.color}`,
                        backgroundColor: mintConfig.mintStatus === opt.status ? opt.color : "transparent",
                      }}
                    />
                    <div className="flex-1">
                      <div className="font-bold text-sm" style={{ color: mintConfig.mintStatus === opt.status ? opt.color : "#888" }}>
                        {opt.label}
                      </div>
                      <div className="text-gray-600 text-xs mt-0.5">{opt.desc}</div>
                    </div>
                    {mintConfig.mintStatus === opt.status && (
                      <div className="text-xs font-bold px-2 py-0.5 rounded-lg" style={{ backgroundColor: `${opt.color}20`, color: opt.color }}>
                        ACTIVE
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Mint date control */}
            <div className="rounded-2xl p-5" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-xs font-bold tracking-widest text-gray-500 mb-4">MINT DATE</div>
              <div className="space-y-3">
                <div>
                  <div className="text-gray-500 text-xs mb-1.5">Countdown target date & time (UTC)</div>
                  <input
                    type="datetime-local"
                    value={mintDateInput}
                    onChange={(e) => setMintDateInput(e.target.value)}
                    className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm outline-none"
                    style={{ colorScheme: "dark" }}
                  />
                </div>
                <div className="text-gray-600 text-xs">
                  Current: {new Date(mintConfig.mintDateIso).toLocaleDateString("en-US", {
                    month: "long", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC"
                  })} UTC
                </div>

                {/* Quick presets */}
                <div className="text-gray-500 text-xs mb-1">Quick presets</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "+7 days", days: 7 },
                    { label: "+14 days", days: 14 },
                    { label: "+30 days", days: 30 },
                  ].map((p) => (
                    <button
                      key={p.days}
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + p.days);
                        d.setHours(18, 0, 0, 0);
                        setMintDateInput(d.toISOString().slice(0, 16));
                      }}
                      className="py-2 rounded-xl text-xs font-semibold transition-all active:scale-95"
                      style={{ backgroundColor: "#0a0a0a", border: "1px solid #2a2a2a", color: "#888" }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Mint price control */}
            <div className="rounded-2xl p-5" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-xs font-bold tracking-widest text-gray-500 mb-4">MINT PRICES (ETH)</div>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="text-gray-400 text-sm font-medium">⭐ Whitelist Price</div>
                    <div className="text-gray-600 text-xs">~${(parseFloat(wlPriceInput || "0") * 3000).toFixed(2)}</div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.0001"
                      min="0"
                      value={wlPriceInput}
                      onChange={(e) => setWlPriceInput(e.target.value)}
                      className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm outline-none font-mono"
                      placeholder="0.0005"
                    />
                    <span className="flex items-center text-gray-500 text-sm font-mono pr-1">ETH</span>
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    {[0.0001, 0.0005, 0.001, 0.002].map((v) => (
                      <button key={v} onClick={() => setWlPriceInput(v.toString())}
                        className="flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all"
                        style={{
                          backgroundColor: wlPriceInput === v.toString() ? "#a78bfa20" : "#0a0a0a",
                          border: wlPriceInput === v.toString() ? "1px solid #a78bfa50" : "1px solid #222",
                          color: wlPriceInput === v.toString() ? "#a78bfa" : "#555",
                        }}>
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="text-gray-400 text-sm font-medium">🌐 Public Price</div>
                    <div className="text-gray-600 text-xs">~${(parseFloat(pubPriceInput || "0") * 3000).toFixed(2)}</div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.0001"
                      min="0"
                      value={pubPriceInput}
                      onChange={(e) => setPubPriceInput(e.target.value)}
                      className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm outline-none font-mono"
                      placeholder="0.002"
                    />
                    <span className="flex items-center text-gray-500 text-sm font-mono pr-1">ETH</span>
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    {[0.001, 0.002, 0.005, 0.01].map((v) => (
                      <button key={v} onClick={() => setPubPriceInput(v.toString())}
                        className="flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all"
                        style={{
                          backgroundColor: pubPriceInput === v.toString() ? "#00c87820" : "#0a0a0a",
                          border: pubPriceInput === v.toString() ? "1px solid #00c87850" : "1px solid #222",
                          color: pubPriceInput === v.toString() ? "#00c878" : "#555",
                        }}>
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Save button */}
            <button
              onClick={saveMintConfig}
              disabled={mintSaving}
              className="w-full py-4 rounded-2xl font-black text-base transition-all active:scale-95"
              style={{
                background: mintSaving ? "#1a1a1a" : "linear-gradient(135deg, #a78bfa, #7c3aed)",
                color: mintSaving ? "#444" : "#fff",
                border: "none",
                boxShadow: mintSaving ? "none" : "0 4px 20px #a78bfa40",
                opacity: mintSaving ? 0.7 : 1,
              }}
            >
              {mintSaving ? "Saving..." : "💾 Save Mint Config"}
            </button>

            {/* Current config summary */}
            <div className="rounded-2xl p-4" style={{ backgroundColor: "#0a0a0a", border: "1px solid #1a1a1a" }}>
              <div className="text-xs font-bold tracking-widest text-gray-600 mb-3">LIVE CONFIG SUMMARY</div>
              <div className="space-y-2 text-xs">
                {[
                  { label: "Status", value: mintConfig.mintStatus.toUpperCase(), color: mintConfig.mintStatus === "closed" ? "#ff4d6d" : mintConfig.mintStatus === "whitelist" ? "#a78bfa" : "#00c878" },
                  { label: "WL Price", value: `${mintConfig.wlPriceEth} ETH`, color: "#888" },
                  { label: "Public Price", value: `${mintConfig.publicPriceEth} ETH`, color: "#888" },
                  { label: "Mint Date", value: new Date(mintConfig.mintDateIso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }), color: "#888" },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between">
                    <span className="text-gray-600">{item.label}</span>
                    <span className="font-bold" style={{ color: item.color }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ── ZIP Token Control ── */}
        {tab === "zip" && (
          <div className="space-y-5">

            {/* Key metrics */}
            <div className="rounded-2xl p-5" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-xs font-bold tracking-widest text-gray-500 mb-4">TOKEN METRICS</div>
              <div className="space-y-3">
                {([
                  { key: "tokenPrice",        label: "Token Price",          placeholder: "e.g. $0.001 or TBA" },
                  { key: "tgeDate",           label: "TGE Date",             placeholder: "e.g. Q3 2026 or TBA" },
                  { key: "circulatingSupply", label: "Circulating Supply",   placeholder: "e.g. 10,000,000 or TBA" },
                  { key: "contractAddress",   label: "Contract Address",     placeholder: "0x... or TBA" },
                ] as { key: keyof typeof tInput; label: string; placeholder: string }[]).map((f) => (
                  <div key={f.key}>
                    <div className="text-gray-500 text-xs mb-1.5">{f.label}</div>
                    <input
                      type="text"
                      value={tInput[f.key]}
                      onChange={(e) => setTInput((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Exchange listings */}
            <div className="rounded-2xl p-5" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-xs font-bold tracking-widest text-gray-500 mb-3">EXCHANGE LISTINGS</div>
              <div className="text-gray-600 text-xs mb-3">Tap status to cycle: TBA → Announced → Live</div>
              <div className="space-y-2">
                {listings.map((ex, i) => {
                  const statusColor = ex.status === "live" ? "#00f5a0" : ex.status === "announced" ? "#f5a623" : "#555";
                  const statusBg = ex.status === "live" ? "#00f5a015" : ex.status === "announced" ? "#f5a62315" : "#ffffff08";
                  return (
                    <div key={ex.name} className="flex items-center gap-3 px-3 py-3 rounded-xl" style={{ backgroundColor: "#0a0a0a", border: "1px solid #1e1e1e" }}>
                      <div className="w-8 h-8 rounded-lg bg-[#141414] border border-[#222] flex items-center justify-center text-xs font-black text-gray-500 shrink-0">
                        {ex.name.slice(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-white text-sm font-semibold">{ex.name}</div>
                        <div className="text-gray-600 text-xs">{ex.type}</div>
                      </div>
                      <button
                        onClick={() => cycleListingStatus(i)}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 shrink-0"
                        style={{ backgroundColor: statusBg, border: `1px solid ${statusColor}40`, color: statusColor }}
                      >
                        {ex.status === "live" ? "Live" : ex.status === "announced" ? "Announced" : "TBA"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Roadmap phase status */}
            <div className="rounded-2xl p-5" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
              <div className="text-xs font-bold tracking-widest text-gray-500 mb-3">ROADMAP STATUS</div>
              <div className="text-gray-600 text-xs mb-3">Tap status to cycle: Upcoming → Active → Done</div>
              <div className="space-y-2">
                {roadmap.map((phase, i) => {
                  const statusMap = {
                    done:     { label: "Done",   color: "#00f5a0", bg: "#00f5a015" },
                    active:   { label: "Active", color: "#f5a623", bg: "#f5a62315" },
                    upcoming: { label: "Soon",   color: "#555",    bg: "#ffffff08" },
                  };
                  const s = statusMap[phase.status];
                  return (
                    <div key={i} className="flex items-center gap-3 px-3 py-3 rounded-xl" style={{ backgroundColor: "#0a0a0a", border: "1px solid #1e1e1e" }}>
                      <div className="flex-1 min-w-0">
                        <div className="text-gray-500 text-xs">{phase.phase}</div>
                        <div className="text-white text-sm font-semibold truncate">{phase.title}</div>
                      </div>
                      <button
                        onClick={() => cycleRoadmapStatus(i)}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 shrink-0"
                        style={{ backgroundColor: s.bg, border: `1px solid ${s.color}40`, color: s.color }}
                      >
                        {s.label}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Save */}
            <button
              onClick={saveToken}
              disabled={tokenSaving}
              className="w-full py-4 rounded-2xl font-black text-base transition-all active:scale-95"
              style={{
                background: tokenSaving ? "#1a1a1a" : "linear-gradient(135deg, #00f5a0, #00c878)",
                color: tokenSaving ? "#444" : "#000",
                border: "none",
                boxShadow: tokenSaving ? "none" : "0 4px 20px #00f5a030",
                opacity: tokenSaving ? 0.7 : 1,
              }}
            >
              {tokenSaving ? "Saving..." : "💾 Save ZIP Token Info"}
            </button>

            {/* Live summary */}
            {tokenInfo && (
              <div className="rounded-2xl p-4" style={{ backgroundColor: "#0a0a0a", border: "1px solid #1a1a1a" }}>
                <div className="text-xs font-bold tracking-widest text-gray-600 mb-3">CURRENTLY LIVE</div>
                <div className="space-y-2 text-xs">
                  {[
                    { label: "Price",    value: tokenInfo.tokenPrice },
                    { label: "TGE",      value: tokenInfo.tgeDate },
                    { label: "Supply",   value: tokenInfo.circulatingSupply },
                    { label: "Contract", value: tokenInfo.contractAddress === "TBA" ? "TBA" : `${tokenInfo.contractAddress.slice(0,8)}...` },
                  ].map((item) => (
                    <div key={item.label} className="flex justify-between">
                      <span className="text-gray-600">{item.label}</span>
                      <span className="font-bold" style={{ color: item.value === "TBA" ? "#f5a623" : "#00f5a0" }}>
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {/* ── Puzzles ── */}
        {tab === "puzzles" && (
          <PuzzlesTab />
        )}

      </div>
    </div>
  );
}

// ── Puzzles Tab Component ──────────────────────────────────────────────────────

const NEON_COLORS = [
  "#00f5a0","#f5a623","#ff4d6d","#a78bfa","#38bdf8","#fbbf24","#34d399","#fb7185",
];

function MiniGrid({ puzzle, solution }: { puzzle: PuzzleLevel & { solution: Cell[] }; solution: Cell[] }) {
  const [revealed, setRevealed] = useState(false);

  const dotMap = new Map(puzzle.dots.map((d) => [`${d.row},${d.col}`, d.number]));
  const pathSet = revealed ? new Set(solution.map((c) => `${c.row},${c.col}`)) : new Set<string>();

  const getColor = (r: number, c: number) => {
    if (!revealed) return null;
    const idx = solution.findIndex((s) => s.row === r && s.col === c);
    if (idx === -1) return null;
    // Find which segment color — based on dot number encountered so far
    const dots = [...puzzle.dots].sort((a, b) => a.number - b.number);
    let seg = 0;
    for (let i = 0; i <= idx; i++) {
      const cell = solution[i];
      const num = dotMap.get(`${cell.row},${cell.col}`);
      if (num !== undefined) seg = num - 1;
    }
    return NEON_COLORS[seg % NEON_COLORS.length];
  };

  return (
    <div>
      <div
        className="select-none"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 2,
          width: "100%",
        }}
      >
        {Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 7 }, (_, c) => {
            const dotNum = dotMap.get(`${r},${c}`);
            const inPath = pathSet.has(`${r},${c}`);
            const color = getColor(r, c);
            return (
              <div
                key={`${r}-${c}`}
                style={{
                  aspectRatio: "1",
                  borderRadius: 3,
                  backgroundColor: inPath ? `${color}25` : "#1a1a1a",
                  border: `1px solid ${inPath ? `${color}50` : "#2a2a2a"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 8,
                  fontWeight: "bold",
                  color: "#000",
                  position: "relative",
                }}
              >
                {dotNum != null && (
                  <div
                    style={{
                      width: "70%",
                      height: "70%",
                      borderRadius: "50%",
                      backgroundColor: NEON_COLORS[(dotNum - 1) % NEON_COLORS.length],
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 7,
                      fontWeight: "bold",
                      color: "#000",
                    }}
                  >
                    {dotNum}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      <button
        onClick={() => setRevealed((v) => !v)}
        className="mt-2 w-full py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95"
        style={{
          backgroundColor: revealed ? "#00f5a020" : "#141414",
          border: revealed ? "1px solid #00f5a050" : "1px solid #2a2a2a",
          color: revealed ? "#00f5a0" : "#666",
        }}
      >
        {revealed ? "Hide Solution" : "Show Solution"}
      </button>
    </div>
  );
}

function PuzzlesTab() {
  const allPuzzles = getAllDailyPuzzles();
  const todayPuzzle = getDailyPuzzle();
  const todayBaseId = todayPuzzle.id.replace(`daily-${getTodayKey()}`, "").replace("daily-", "");
  // Find today's puzzle in pool by matching name
  const todayName = todayPuzzle.name;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-1">
        <div className="text-xs font-bold tracking-widest text-gray-500">ALL 14 DAILY PUZZLES</div>
        <div
          className="text-xs px-2 py-1 rounded-lg font-bold"
          style={{ backgroundColor: "#00f5a020", color: "#00f5a0", border: "1px solid #00f5a040" }}
        >
          Today: {todayName}
        </div>
      </div>
      <div className="text-gray-600 text-xs mb-3">
        Each puzzle has a verified Hamiltonian path solution. Tap "Show Solution" to reveal the full path.
      </div>

      <div className="grid grid-cols-2 gap-3">
        {allPuzzles.map((puzzle) => {
          const isToday = puzzle.name === todayName;
          return (
            <div
              key={puzzle.id}
              className="rounded-2xl p-3"
              style={{
                backgroundColor: isToday ? "#00f5a008" : "#141414",
                border: isToday ? "1.5px solid #00f5a040" : "1.5px solid #1e1e1e",
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="text-white text-xs font-bold">{puzzle.name}</div>
                {isToday && (
                  <div
                    className="text-xs px-1.5 py-0.5 rounded font-bold"
                    style={{ backgroundColor: "#00f5a020", color: "#00f5a0", fontSize: 9 }}
                  >
                    TODAY
                  </div>
                )}
              </div>
              <div className="text-gray-600 text-xs mb-2">
                {puzzle.dots.length} dots · {puzzle.gridSize}×{puzzle.gridSize}
              </div>
              <MiniGrid puzzle={puzzle} solution={puzzle.solution} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
