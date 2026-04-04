"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { useAccount, useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import {
  getActiveTournament,
  getEntryByFid,
  listEndedTournaments,
  type Tournament,
  type TournamentEntry,
} from "@/db/actions/tournament-actions";
import { ZipGrid } from "./zip-grid";
import { useZipGame } from "@/features/app/use-zip-game";
import type { Cell, PuzzleLevel } from "@/features/app/types";

const NEON_COLORS = ["#00f5a0", "#f5a623", "#ff4d6d", "#a78bfa", "#38bdf8", "#fbbf24", "#34d399", "#fb7185"];

function useCountdown(target: Date | null) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!target) { setMs(0); return; }
    const tick = () => setMs(Math.max(0, target.getTime() - Date.now()));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [target]);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return { ms, str: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` };
}

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

// ── Tournament game screen ─────────────────────────────────────────────────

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

      {solved && (
        <div className="rounded-2xl px-4 py-5 text-center space-y-2"
          style={{ background: "linear-gradient(135deg, #00f5a012, #00f5a006)", border: "1.5px solid #00f5a040" }}>
          <div className="text-2xl">🏆</div>
          <div className="text-[#00f5a0] font-black text-lg">Solved!</div>
          <div className="text-gray-300 text-sm">{fmt(elapsedMs)} · {moves} moves</div>
          <div className="text-gray-500 text-xs">Result submitted. Check rankings when the tournament ends.</div>
        </div>
      )}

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

// ── Join flow ─────────────────────────────────────────────────────────────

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

  const { sendTransaction, data: txData } = useSendTransaction();
  const { isSuccess: txConfirmed } = useWaitForTransactionReceipt({ hash: txData });

  const handlePay = async () => {
    if (!address) { setErrMsg("No wallet connected"); setStep("error"); return; }
    if (!user?.fid) { setErrMsg("Not logged in"); setStep("error"); return; }

    setStep("paying");
    try {
      // Use treasury address from tournament record, or fall back to env vars
      const serverWallet =
        tournament.treasuryAddress ||
        process.env.NEXT_PUBLIC_TREASURY_ADDRESS ||
        process.env.NEXT_PUBLIC_SERVER_WALLET_ADDRESS ||
        "";
      if (!serverWallet) { setErrMsg("Treasury address not set — admin needs to configure it in the tournament settings"); setStep("error"); return; }

      if (!isUsdc) {
        sendTransaction({ to: serverWallet as `0x${string}`, value: parseEther(tournament.entryFee) });
        return;
      } else {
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

  useEffect(() => {
    if (!txData || !user?.fid || !address) return;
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
        txHash: txData,
      }),
    }).then((r) => r.json()).then((data) => {
      if (data.success) { setStep("done"); onJoined(); }
      else { setErrMsg(data.error ?? "Join failed"); setStep("error"); }
    });
  }, [txConfirmed, txData, address, user, tournament.id, onJoined]);

  const splits = [
    { label: "🥇 Rank 1", pct: tournament.splitRank1, color: "#f5a623" },
    { label: "🥈 Rank 2", pct: tournament.splitRank2, color: "#9ca3af" },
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

      <div className="rounded-2xl p-5 text-center"
        style={{ background: "linear-gradient(135deg, #a78bfa15, #a78bfa06)", border: "1.5px solid #a78bfa50" }}>
        <div className="text-gray-400 text-xs mb-1">Entry Fee</div>
        <div className="text-4xl font-black text-white">{feeDisplay}</div>
        <div className="text-gray-500 text-xs mt-1">{tournament.currency} on Base</div>
      </div>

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
        Pay {feeDisplay} &amp; Join
      </button>
      <button onClick={onCancel} className="w-full py-2.5 rounded-2xl font-bold text-sm"
        style={{ backgroundColor: "transparent", border: "1px solid #222", color: "#555" }}>Cancel</button>
    </div>
  );
}

// ── Tournament history ─────────────────────────────────────────────────────

export function TournamentHistory() {
  const [history, setHistory] = useState<Tournament[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    listEndedTournaments(20).then((t) => { setHistory(t); setLoaded(false); setLoaded(true); });
  }, []);

  if (!loaded) return (
    <div className="space-y-3 px-4 pt-2">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-2xl animate-pulse" style={{ backgroundColor: "#141414", height: 80 }} />
      ))}
    </div>
  );

  if (history.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center gap-3">
      <div className="text-4xl">🏆</div>
      <div className="text-white font-bold text-base">No past tournaments yet</div>
      <div className="text-gray-500 text-sm">Completed tournaments will appear here with results.</div>
    </div>
  );

  return (
    <div className="space-y-3 px-4 pt-2 pb-6">
      <div className="text-xs font-bold tracking-widest text-gray-500 px-1 pt-2">PAST TOURNAMENTS</div>
      {history.map((t) => {
        const distributed = t.status === "distributed";
        const pool = parseFloat(t.totalPool).toFixed(4);
        return (
          <div key={t.id} className="rounded-2xl p-4"
            style={{ backgroundColor: "#141414", border: `1.5px solid ${distributed ? "#00f5a030" : "#222"}` }}>
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 min-w-0 mr-3">
                <div className="text-white font-bold text-sm truncate">{t.title}</div>
                <div className="text-gray-500 text-xs mt-0.5">
                  {new Date(t.startsAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                </div>
              </div>
              <div className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${distributed ? "text-[#00f5a0]" : "text-gray-500"}`}
                style={{ backgroundColor: distributed ? "#00f5a015" : "#1a1a1a", border: `1px solid ${distributed ? "#00f5a040" : "#333"}` }}>
                {distributed ? "Prizes Sent ✓" : "Ended"}
              </div>
            </div>
            <div className="flex gap-4">
              <div>
                <div className="text-white text-sm font-black">{pool}</div>
                <div className="text-gray-600 text-xs">{t.currency} pool</div>
              </div>
              <div>
                <div className="text-white text-sm font-black">{t.participantCount}</div>
                <div className="text-gray-600 text-xs">players</div>
              </div>
              <div>
                <div className="text-white text-sm font-black">{Math.floor(t.durationSeconds / 60)}m</div>
                <div className="text-gray-600 text-xs">duration</div>
              </div>
            </div>
            {/* Prize bar */}
            <div className="flex gap-0.5 mt-3 rounded-lg overflow-hidden h-2">
              {[
                { pct: t.splitRank1, color: "#f5a623" },
                { pct: t.splitRank2, color: "#9ca3af" },
                { pct: t.splitRank3, color: "#cd7f32" },
                { pct: t.splitTreasury, color: "#374151" },
              ].map(({ pct, color }, i) => (
                <div key={i} style={{ flex: pct, backgroundColor: color }} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Main tournament card ──────────────────────────────────────────────────

interface TournamentCardProps {
  onPlayTournament: (level: PuzzleLevel & { tournamentId: string }) => void;
}

export function TournamentCard({ onPlayTournament }: TournamentCardProps) {
  const { data: user } = useFarcasterUser();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [entry, setEntry] = useState<TournamentEntry | null>(null);
  const [view, setView] = useState<"card" | "join" | "game">("card");
  const [loaded, setLoaded] = useState(false);
  const autoPromotedRef = useRef(false);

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

  // Auto-promote open → live when start time passes
  useEffect(() => {
    if (!tournament || tournament.status !== "open" || autoPromotedRef.current) return;
    const startsAt = new Date(tournament.startsAt).getTime();
    const delay = startsAt - Date.now();

    if (delay <= 0) {
      // Already past start time — promote now
      autoPromotedRef.current = true;
      fetch("/api/tournament/auto-promote", { method: "POST" }).then(() => load());
    } else {
      // Schedule promotion at exact start time
      const timer = setTimeout(() => {
        autoPromotedRef.current = true;
        fetch("/api/tournament/auto-promote", { method: "POST" }).then(() => load());
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [tournament, load]);

  // ── All hooks must come before any conditional returns ──
  const now = Date.now();
  const startsAt = tournament ? new Date(tournament.startsAt).getTime() : 0;
  const endsAt = tournament ? startsAt + tournament.durationSeconds * 1000 : 0;
  // Trust DB status — admin controls state explicitly
  const isEnded = tournament ? (tournament.status === "ended" || tournament.status === "distributed") : false;
  const isLive = tournament ? tournament.status === "live" : false;
  const isOpen = tournament ? tournament.status === "open" : false;
  const isUpcoming = isOpen && now < startsAt;
  const canJoin = isOpen || isLive;
  const countdownTarget = !tournament ? null : isUpcoming ? new Date(startsAt) : isLive ? new Date(endsAt) : null;
  const countdown = useCountdown(countdownTarget);

  const hasJoined = !!entry && entry.paymentStatus === "confirmed";
  const hasSolved = !!entry?.solvedAt;

  if (!loaded) return (
    <div className="mx-4 mb-5 rounded-2xl animate-pulse" style={{ backgroundColor: "#141414", height: 120 }} />
  );
  if (!tournament) return null;

  if (view === "join") return (
    <div className="mx-4 mb-5">
      <JoinFlow tournament={tournament} onCancel={() => setView("card")}
        onJoined={() => { load(); setView("card"); }} />
    </div>
  );

  if (view === "game" && hasJoined && !hasSolved) return (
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

  const accentColor = isLive ? "#a78bfa" : isOpen ? "#00f5a0" : "#555";
  const tagLabel = isLive ? "LIVE" : isUpcoming ? "UPCOMING" : isOpen ? "OPEN" : isEnded ? "ENDED" : tournament.status.toUpperCase();
  const pool = parseFloat(tournament.totalPool).toFixed(4);

  return (
    <div className="mx-4 mb-5">
      <div className="rounded-2xl overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${accentColor}12, ${accentColor}04)`, border: `1.5px solid ${accentColor}50`, boxShadow: `0 0 24px ${accentColor}10` }}>

        {/* Top accent strip */}
        {(isLive || isOpen) && (
          <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)` }} />
        )}

        <div className="p-5">
          {/* Header row */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1 min-w-0 mr-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-black tracking-widest px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: `${accentColor}20`, color: accentColor, border: `1px solid ${accentColor}40` }}>
                  {tagLabel}
                </span>
                {isLive && (
                  <span className="flex items-center gap-1 text-xs text-[#ff4d6d]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d6d] animate-pulse inline-block" />
                    Live
                  </span>
                )}
              </div>
              <div className="text-white font-black text-base leading-tight">{tournament.title}</div>
            </div>
            {(isUpcoming || isLive) && (
              <div className="text-right shrink-0">
                <div className="text-gray-500 text-xs">{isUpcoming ? "Starts in" : "Ends in"}</div>
                <div className="font-mono text-sm font-black" style={{ color: isLive && countdown.ms < 60000 ? "#ff4d6d" : accentColor }}>
                  {countdown.str}
                </div>
              </div>
            )}
          </div>

          {/* Stats row: entry fee · participants · prize pool */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              { label: "Entry", value: `${tournament.entryFee} ${tournament.currency}` },
              { label: "Players", value: String(tournament.participantCount) },
              { label: "Prize Pool", value: `${pool} ${tournament.currency}` },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl py-2.5 px-2 text-center"
                style={{ backgroundColor: "#0d0d0d", border: "1px solid #1e1e1e" }}>
                <div className="text-white text-xs font-black leading-tight">{value}</div>
                <div className="text-gray-600 text-xs mt-0.5">{label}</div>
              </div>
            ))}
          </div>

          {/* Prize split bar */}
          <div className="mb-1 flex gap-0.5 rounded-lg overflow-hidden h-2">
            {[
              { pct: tournament.splitRank1, color: "#f5a623" },
              { pct: tournament.splitRank2, color: "#9ca3af" },
              { pct: tournament.splitRank3, color: "#cd7f32" },
              { pct: tournament.splitTreasury, color: "#374151" },
            ].map(({ pct, color }, i) => (
              <div key={i} style={{ flex: pct, backgroundColor: color }} />
            ))}
          </div>
          <div className="flex gap-3 mb-4 text-xs text-gray-600">
            <span style={{ color: "#f5a623" }}>🥇 {tournament.splitRank1}%</span>
            <span style={{ color: "#9ca3af" }}>🥈 {tournament.splitRank2}%</span>
            <span style={{ color: "#cd7f32" }}>🥉 {tournament.splitRank3}%</span>
            <span style={{ color: "#555" }}>🏦 {tournament.splitTreasury}%</span>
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
                style={{ backgroundColor: "#00f5a015", border: "1.5px solid #00f5a040", color: "#00f5a0" }}>
                ✓ Joined — puzzle unlocks soon
              </div>
            )
          ) : canJoin ? (
            <button onClick={() => setView("join")}
              className="w-full py-3.5 rounded-xl font-black text-sm transition-all active:scale-95"
              style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`, color: "#000", border: "none", boxShadow: `0 4px 16px ${accentColor}30` }}>
              Join for {tournament.entryFee} {tournament.currency}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
