"use client";

import { useEffect, useState, useCallback } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { useAccount, useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { getActiveTournament, getEntryByFid, type Tournament, type TournamentEntry } from "@/db/actions/tournament-actions";
import { ZipGrid } from "./zip-grid";
import { useZipGame } from "@/features/app/use-zip-game";
import type { Cell, PuzzleLevel } from "@/features/app/types";

const NEON_COLORS = ["#00f5a0","#f5a623","#ff4d6d","#a78bfa","#38bdf8","#fbbf24","#34d399","#fb7185"];
const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

function useCountdown(target: Date | null) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!target) return;
    const tick = () => setMs(Math.max(0, target.getTime() - Date.now()));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [target]);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return { ms, str: `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}` };
}

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

// ── Tournament game screen ────────────────────────────────────────────────────

function TournamentGame({
  tournament,
  onSolved,
  onBack,
}: {
  tournament: Tournament;
  onSolved: (elapsedMs: number, moves: number) => void;
  onBack: () => void;
}) {
  const level: PuzzleLevel = {
    id: `tournament-${tournament.id}`,
    name: tournament.puzzleName,
    difficulty: "HARD",
    gridSize: tournament.puzzleGridSize,
    dots: tournament.dots,
  };

  const { path, pathSet, phase, moves, elapsedMs, startDrag, continueDrag, endDrag, undo, reset } = useZipGame(level);
  const handleDown = useCallback((cell: Cell) => startDrag(cell), [startDrag]);
  const handleEnter = useCallback((cell: Cell) => continueDrag(cell), [continueDrag]);

  const endsAt = new Date(tournament.startsAt).getTime() + tournament.durationSeconds * 1000;
  const timeLeft = useCountdown(new Date(endsAt));
  const solved = phase === "solved";
  const total = tournament.puzzleGridSize * tournament.puzzleGridSize;

  useEffect(() => {
    if (solved) onSolved(elapsedMs, moves);
  }, [solved, elapsedMs, moves, onSolved]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack}
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: "#141414", border: "1.5px solid #2a2a2a", color: "#888" }}>←</button>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold tracking-widest" style={{ color: NEON_COLORS[3] }}>TOURNAMENT</div>
          <div className="text-white text-sm font-bold truncate">{tournament.title}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xs text-gray-500">Time left</div>
          <div className="font-mono text-sm font-bold" style={{ color: timeLeft.ms < 60000 ? "#ff4d6d" : "#00f5a0" }}>{timeLeft.str}</div>
        </div>
      </div>

      {/* Progress */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Filled", value: `${path.length}/${total}` },
          { label: "Moves", value: moves },
          { label: "Time", value: fmt(elapsedMs) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl py-2.5 text-center" style={{ backgroundColor: "#141414", border: "1px solid #222" }}>
            <div className="text-white text-sm font-black">{s.value}</div>
            <div className="text-gray-600 text-xs">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Solved banner */}
      {solved && (
        <div className="rounded-2xl px-4 py-5 text-center space-y-2"
          style={{ background: "linear-gradient(135deg, #00f5a012, #00f5a006)", border: "1.5px solid #00f5a040" }}>
          <div className="text-2xl">🏆</div>
          <div className="text-[#00f5a0] font-black text-lg">Solved!</div>
          <div className="text-gray-300 text-sm">{fmt(elapsedMs)} · {moves} moves</div>
          <div className="text-gray-500 text-xs">Result submitted. Check rankings when the tournament ends.</div>
        </div>
      )}

      {/* Grid */}
      {!solved && (
        <>
          <div className="rounded-2xl p-3" style={{ backgroundColor: "#141414", border: "1.5px solid #222" }}>
            <ZipGrid level={level} path={path} pathSet={pathSet}
              onCellPointerDown={handleDown} onCellPointerEnter={handleEnter} onPointerUp={endDrag} />
          </div>
          <div className="flex gap-2">
            <button onClick={undo} disabled={path.length === 0}
              className="flex-1 py-3 rounded-xl text-sm font-bold transition-all active:scale-95"
              style={{ backgroundColor: "#141414", border: "1.5px solid #222", color: path.length > 0 ? "#888" : "#333" }}>
              ↩ Undo
            </button>
            <button onClick={reset}
              className="flex-1 py-3 rounded-xl text-sm font-bold transition-all active:scale-95"
              style={{ backgroundColor: "#141414", border: "1.5px solid #222", color: "#888" }}>
              ↺ Reset
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ── Join flow (pay entry fee) ─────────────────────────────────────────────────

function JoinFlow({
  tournament,
  onJoined,
  onCancel,
}: {
  tournament: Tournament;
  onJoined: () => void;
  onCancel: () => void;
}) {
  const { data: user } = useFarcasterUser();
  const { address } = useAccount();
  const [step, setStep] = useState<"confirm" | "paying" | "done" | "error">("confirm");
  const [errMsg, setErrMsg] = useState("");

  const isUsdc = tournament.currency === "USDC";
  const feeDisplay = `${tournament.entryFee} ${tournament.currency}`;

  // ETH payment via wagmi
  const { sendTransaction, data: txData } = useSendTransaction();
  const { isSuccess: txConfirmed } = useWaitForTransactionReceipt({ hash: txData });

  // For ETH: send native tx; for USDC: guide user to approve manually (simple flow)
  const handlePay = async () => {
    if (!address) { setErrMsg("No wallet connected"); setStep("error"); return; }
    if (!user?.fid) { setErrMsg("Not logged in"); setStep("error"); return; }

    setStep("paying");
    try {
      const serverWallet = process.env.NEXT_PUBLIC_TREASURY_ADDRESS ?? process.env.NEXT_PUBLIC_SERVER_WALLET_ADDRESS ?? "";
      if (!serverWallet) { setErrMsg("Treasury address not configured"); setStep("error"); return; }

      let txHash: string | undefined;

      if (!isUsdc) {
        // ETH payment
        sendTransaction({
          to: serverWallet as `0x${string}`,
          value: parseEther(tournament.entryFee),
        });
        // tx hash comes async — handle in useEffect below
        return;
      } else {
        // USDC: direct API join (user must have approved manually or we record as pending)
        const res = await fetch("/api/tournament/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tournamentId: tournament.id,
            fid: user.fid,
            username: user.username,
            displayName: user.displayName,
            avatarUrl: user.pfpUrl,
            walletAddress: address,
            txHash: undefined,
          }),
        });
        const data = await res.json();
        if (data.success) { setStep("done"); onJoined(); }
        else { setErrMsg(data.error ?? "Join failed"); setStep("error"); }
      }
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "Payment failed");
      setStep("error");
    }
  };

  // Watch for ETH tx confirmation
  useEffect(() => {
    if (!txData || !user?.fid || !address) return;
    const hash = txData;
    // Register join with tx hash
    fetch("/api/tournament/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tournamentId: tournament.id,
        fid: user.fid,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.pfpUrl,
        walletAddress: address,
        txHash: hash,
      }),
    }).then((r) => r.json()).then((data) => {
      if (data.success) { setStep("done"); onJoined(); }
      else { setErrMsg(data.error ?? "Join failed"); setStep("error"); }
    });
  }, [txConfirmed, txData, address, user, tournament.id, onJoined]);

  const splits = [
    { label: "🥇 Rank 1", pct: tournament.splitRank1, color: "#f5a623" },
    { label: "🥈 Rank 2", pct: tournament.splitRank2, color: "#888" },
    { label: "🥉 Rank 3", pct: tournament.splitRank3, color: "#cd7f32" },
    { label: "🏦 Treasury", pct: tournament.splitTreasury, color: NEON_COLORS[3] },
  ];

  if (step === "error") return (
    <div className="space-y-4">
      <div className="rounded-2xl p-5 text-center" style={{ backgroundColor: "#ff4d6d10", border: "1.5px solid #ff4d6d40" }}>
        <div className="text-2xl mb-2">⚠️</div>
        <div className="text-[#ff4d6d] font-bold text-sm">{errMsg}</div>
      </div>
      <button onClick={() => setStep("confirm")} className="w-full py-3 rounded-2xl font-bold text-sm"
        style={{ backgroundColor: "#141414", border: "1.5px solid #333", color: "#888" }}>Try Again</button>
      <button onClick={onCancel} className="w-full py-3 rounded-2xl font-bold text-sm"
        style={{ backgroundColor: "#0a0a0a", border: "1px solid #222", color: "#555" }}>Cancel</button>
    </div>
  );

  if (step === "paying") return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <div className="w-12 h-12 rounded-full border-2 border-[#a78bfa] border-t-transparent animate-spin" />
      <div className="text-white font-bold">Processing payment...</div>
      <div className="text-gray-500 text-sm">Approve the transaction in your wallet</div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={onCancel} className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: "#141414", border: "1.5px solid #222", color: "#888" }}>←</button>
        <div>
          <div className="text-xs font-bold tracking-widest text-[#a78bfa]">JOIN TOURNAMENT</div>
          <div className="text-white text-sm font-bold">{tournament.title}</div>
        </div>
      </div>

      {/* Fee highlight */}
      <div className="rounded-2xl p-5 text-center"
        style={{ background: "linear-gradient(135deg, #a78bfa15, #a78bfa06)", border: "1.5px solid #a78bfa50" }}>
        <div className="text-gray-400 text-xs mb-1">Entry Fee</div>
        <div className="text-4xl font-black text-white">{feeDisplay}</div>
        <div className="text-gray-500 text-xs mt-1">{tournament.currency} on Base</div>
      </div>

      {/* Prize pool */}
      <div className="rounded-2xl p-4" style={{ backgroundColor: "#141414", border: "1px solid #222" }}>
        <div className="text-gray-500 text-xs font-bold tracking-widest mb-3">PRIZE DISTRIBUTION</div>
        <div className="space-y-2">
          {splits.map(({ label, pct, color }) => (
            <div key={label} className="flex justify-between items-center">
              <span className="text-sm" style={{ color }}>{label}</span>
              <span className="text-white text-sm font-bold">{pct}% of pool</span>
            </div>
          ))}
        </div>
      </div>

      {/* Rules */}
      <div className="rounded-xl px-4 py-3" style={{ backgroundColor: "#141414", border: "1px solid #222" }}>
        <div className="text-gray-400 text-xs leading-relaxed space-y-1">
          <div>• Solve the puzzle as fast as possible</div>
          <div>• Ranked by solve time (fastest wins)</div>
          <div>• Puzzle unlocks at start time</div>
          <div>• {tournament.distributionMode === "auto" ? "Prizes auto-distribute when time ends" : "Creator distributes prizes after event"}</div>
        </div>
      </div>

      <button onClick={handlePay}
        className="w-full py-4 rounded-2xl font-black text-base transition-all active:scale-95"
        style={{ background: "linear-gradient(135deg, #a78bfa, #7c3aed)", color: "#fff", border: "none", boxShadow: "0 4px 20px #a78bfa40" }}>
        💳 Pay {feeDisplay} &amp; Join
      </button>
      <button onClick={onCancel} className="w-full py-2.5 rounded-2xl font-bold text-sm"
        style={{ backgroundColor: "transparent", border: "1px solid #222", color: "#555" }}>Cancel</button>
    </div>
  );
}

// ── Main tournament card ──────────────────────────────────────────────────────

interface TournamentCardProps {
  onPlayTournament: (level: PuzzleLevel & { tournamentId: string }) => void;
}

export function TournamentCard({ onPlayTournament }: TournamentCardProps) {
  const { data: user } = useFarcasterUser();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [entry, setEntry] = useState<TournamentEntry | null>(null);
  const [view, setView] = useState<"card" | "join" | "game">("card");
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const t = await getActiveTournament();
    setTournament(t);
    if (t && user?.fid) {
      const e = await getEntryByFid(t.id, user.fid);
      setEntry(e);
    }
    setLoaded(true);
  }, [user?.fid]);

  useEffect(() => { load(); }, [load]);

  // ── All hooks must come before any conditional returns ──
  const now = Date.now();
  const startsAt = tournament ? new Date(tournament.startsAt).getTime() : 0;
  const endsAt = tournament ? startsAt + tournament.durationSeconds * 1000 : 0;
  // Status-first logic: trust DB status over raw time calculations
  // This prevents showing "ended" when admin hasn't explicitly closed the tournament
  const isEnded = tournament ? (tournament.status === "ended" || tournament.status === "distributed") : false;
  const isLive = tournament ? (tournament.status === "live") : false;
  const isUpcoming = tournament && !isLive && !isEnded ? now < startsAt : false;
  const hasJoined = !!entry && entry.paymentStatus === "confirmed";
  const hasSolved = !!entry?.solvedAt;
  const countdownTarget = !tournament ? null : isUpcoming ? new Date(startsAt) : isLive ? new Date(endsAt) : null;
  const countdown = useCountdown(countdownTarget);

  if (!loaded) return (
    <div className="mx-4 mb-5 rounded-2xl animate-pulse" style={{ backgroundColor: "#141414", height: 100 }} />
  );
  if (!tournament) return null;

  if (view === "join" && tournament) return (
    <div className="mx-4 mb-5">
      <JoinFlow tournament={tournament} onCancel={() => setView("card")}
        onJoined={() => { load(); setView("card"); }} />
    </div>
  );

  if (view === "game" && tournament && hasJoined && !hasSolved) return (
    <div className="mx-4 mb-5">
      <TournamentGame tournament={tournament}
        onBack={() => setView("card")}
        onSolved={async (elapsedMs, moves) => {
          if (user?.fid) {
            await fetch("/api/tournament/solve", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ tournamentId: tournament.id, fid: user.fid, elapsedMs, moves }),
            });
            await load();
          }
          setView("card");
        }} />
    </div>
  );

  const borderColor = isLive ? "#a78bfa" : isUpcoming ? "#38bdf8" : "#555";
  const tagColor = isLive ? "#a78bfa" : isUpcoming ? "#38bdf8" : "#555";
  const tagLabel = isLive ? "LIVE" : isUpcoming ? "UPCOMING" : isEnded ? "ENDED" : tournament.status.toUpperCase();

  return (
    <div className="mx-4 mb-5">
      <div className="rounded-2xl p-5"
        style={{ background: `linear-gradient(135deg, ${borderColor}12, ${borderColor}05)`, border: `1.5px solid ${borderColor}50`, boxShadow: `0 0 24px ${borderColor}15` }}>

        {/* Tag + title */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="text-xs font-bold tracking-widest mb-0.5" style={{ color: tagColor }}>🏆 {tagLabel} TOURNAMENT</div>
            <div className="text-white font-bold text-base">{tournament.title}</div>
            <div className="text-gray-500 text-xs mt-0.5">
              {tournament.entryFee} {tournament.currency} entry · {tournament.participantCount} players
            </div>
          </div>
          {(isUpcoming || isLive) && (
            <div className="text-right shrink-0 ml-3">
              <div className="text-gray-500 text-xs">{isUpcoming ? "Starts in" : "Ends in"}</div>
              <div className="font-mono text-sm font-black" style={{ color: isLive && countdown.ms < 60000 ? "#ff4d6d" : tagColor }}>
                {countdown.str}
              </div>
            </div>
          )}
        </div>

        {/* Prize pool bar */}
        <div className="flex gap-1 mb-4">
          {[
            { pct: tournament.splitRank1, color: "#f5a623", label: `🥇 ${tournament.splitRank1}%` },
            { pct: tournament.splitRank2, color: "#9ca3af", label: `🥈 ${tournament.splitRank2}%` },
            { pct: tournament.splitRank3, color: "#cd7f32", label: `🥉 ${tournament.splitRank3}%` },
            { pct: tournament.splitTreasury, color: "#374151", label: `🏦 ${tournament.splitTreasury}%` },
          ].map(({ pct, color, label }) => (
            <div key={label} className="flex items-center justify-center rounded-lg text-xs font-bold text-white py-1.5"
              style={{ flex: pct, backgroundColor: color, fontSize: 9 }}>
              {pct >= 15 ? label : ""}
            </div>
          ))}
        </div>

        {/* Pool */}
        <div className="flex items-center justify-between mb-4 px-1">
          <div className="text-gray-500 text-xs">Prize Pool</div>
          <div className="font-black text-white text-sm">{parseFloat(tournament.totalPool).toFixed(4)} {tournament.currency}</div>
        </div>

        {/* CTA */}
        {isEnded ? (
          <div className="py-3 rounded-xl text-sm font-bold text-center"
            style={{ backgroundColor: "#141414", border: "1px solid #333", color: "#555" }}>
            {tournament.status === "distributed" ? "Prizes distributed ✓" : "Tournament ended"}
          </div>
        ) : hasJoined ? (
          hasSolved ? (
            <div className="py-3 rounded-xl text-sm font-bold text-center"
              style={{ backgroundColor: "#00f5a015", border: "1.5px solid #00f5a040", color: "#00f5a0" }}>
              ✓ Solved! Waiting for results...
            </div>
          ) : isLive ? (
            <button onClick={() => setView("game")}
              className="w-full py-3.5 rounded-xl font-black text-sm transition-all active:scale-95"
              style={{ background: "linear-gradient(135deg, #a78bfa, #7c3aed)", color: "#fff", border: "none", boxShadow: "0 4px 16px #a78bfa40" }}>
              ▶ Solve Now
            </button>
          ) : (
            <div className="py-3 rounded-xl text-sm font-bold text-center"
              style={{ backgroundColor: "#38bdf815", border: "1.5px solid #38bdf840", color: "#38bdf8" }}>
              ✓ Joined — puzzle unlocks {new Date(startsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </div>
          )
        ) : isLive || isUpcoming ? (
          <button onClick={() => setView("join")}
            className="w-full py-3.5 rounded-xl font-black text-sm transition-all active:scale-95"
            style={{ background: `linear-gradient(135deg, ${tagColor}, ${tagColor}cc)`, color: "#000", border: "none" }}>
            Join for {tournament.entryFee} {tournament.currency}
          </button>
        ) : null}
      </div>
    </div>
  );
}
