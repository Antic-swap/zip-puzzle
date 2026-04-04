"use client";

import { useState, useEffect, useCallback } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import {
  listTournaments,
  getTournamentEntries,
  setTournamentStatus,
  deleteTournament,
  updateTournament,
  computeRanksAndPrizes,
  createTournament,
  type Tournament,
  type TournamentEntry,
  type TournamentCurrency,
  type DistributionMode,
} from "@/db/actions/tournament-actions";
import { getPuzzleHistory, type CustomPuzzle } from "@/db/actions/custom-puzzle-actions";

const NEON = "#a78bfa";

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

function fmtDate(d: Date | string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function statusColor(s: string) {
  return s === "distributed" ? "#00f5a0" : s === "live" ? "#f5a623" : s === "open" ? "#38bdf8" : s === "ended" ? "#ff4d6d" : "#555";
}

// ── Create Form ───────────────────────────────────────────────────────────────

function CreateForm({
  puzzles,
  onCreated,
  showToast,
}: {
  puzzles: CustomPuzzle[];
  onCreated: () => void;
  showToast: (m: string, ok: boolean) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPuzzleId, setSelectedPuzzleId] = useState<string>("none");
  const [startsAt, setStartsAt] = useState(() => {
    const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [durationHours, setDurationHours] = useState("1");
  const [entryFee, setEntryFee] = useState("1");
  const [currency, setCurrency] = useState<TournamentCurrency>("USDC");
  const [split1, setSplit1] = useState("30");
  const [split2, setSplit2] = useState("20");
  const [split3, setSplit3] = useState("20");
  const [splitT, setSplitT] = useState("30");
  const [treasury, setTreasury] = useState(process.env.NEXT_PUBLIC_TREASURY_ADDRESS ?? "");
  const [distMode, setDistMode] = useState<DistributionMode>("manual");
  const [saving, setSaving] = useState(false);

  const splitTotal = parseInt(split1) + parseInt(split2) + parseInt(split3) + parseInt(splitT);
  const splitOk = splitTotal === 100;

  const handleCreate = async () => {
    if (!title.trim()) { showToast("Enter a title", false); return; }
    if (!splitOk) { showToast(`Splits must add to 100 (currently ${splitTotal})`, false); return; }

    const puzzle = puzzles.find((p) => p.id === selectedPuzzleId);
    if (!puzzle) { showToast("Select a puzzle", false); return; }

    setSaving(true);
    const result = await createTournament({
      title: title.trim(),
      description: description.trim() || undefined,
      puzzleId: puzzle.id,
      puzzleName: puzzle.name,
      puzzleGridSize: puzzle.gridSize,
      dots: puzzle.dots,
      startsAt: new Date(startsAt + ":00"),
      durationSeconds: Math.round(parseFloat(durationHours) * 3600),
      entryFee,
      currency,
      splitRank1: parseInt(split1),
      splitRank2: parseInt(split2),
      splitRank3: parseInt(split3),
      splitTreasury: parseInt(splitT),
      treasuryAddress: treasury.trim() || undefined,
      distributionMode: distMode,
    });

    if (result.success) {
      showToast(`Tournament "${title}" created ✓`, true);
      setTitle(""); setDescription("");
      onCreated();
    } else {
      showToast(result.error ?? "Failed", false);
    }
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="text-xs font-bold tracking-widest text-gray-500">CREATE TOURNAMENT</div>

      {/* Title + description */}
      <input type="text" placeholder="Tournament title *" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60}
        className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-3 text-white text-sm outline-none" />
      <input type="text" placeholder="Short description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={120}
        className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-3 text-white text-sm outline-none" />

      {/* Puzzle picker */}
      <div>
        <div className="text-gray-500 text-xs mb-1.5 font-bold tracking-widest">PUZZLE *</div>
        <select value={selectedPuzzleId} onChange={(e) => setSelectedPuzzleId(e.target.value)}
          className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-3 text-white text-sm outline-none"
          style={{ colorScheme: "dark" }}>
          <option value="none">— select a published puzzle —</option>
          {puzzles.map((p) => (
            <option key={p.id} value={p.id}>{p.name} ({p.dots.length} dots){p.isActive ? " ★ LIVE" : ""}</option>
          ))}
        </select>
      </div>

      {/* Timing */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-gray-500 text-xs mb-1.5 font-bold tracking-widest">STARTS AT</div>
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)}
            className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm outline-none"
            style={{ colorScheme: "dark" }} />
        </div>
        <div>
          <div className="text-gray-500 text-xs mb-1.5 font-bold tracking-widest">DURATION (HRS)</div>
          <div className="flex gap-1">
            {["0.5","1","2","4","24"].map((v) => (
              <button key={v} onClick={() => setDurationHours(v)}
                className="flex-1 py-3 rounded-xl text-xs font-bold transition-all"
                style={{ backgroundColor: durationHours === v ? "#a78bfa20" : "#0a0a0a", border: durationHours === v ? "1.5px solid #a78bfa60" : "1px solid #2a2a2a", color: durationHours === v ? NEON : "#555" }}>
                {v}h
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Entry fee + currency */}
      <div>
        <div className="text-gray-500 text-xs mb-1.5 font-bold tracking-widest">ENTRY FEE</div>
        <div className="flex gap-2">
          <div className="flex rounded-xl bg-[#0a0a0a] border border-[#2a2a2a] p-1 gap-1 shrink-0">
            {(["USDC","ETH"] as TournamentCurrency[]).map((c) => (
              <button key={c} onClick={() => setCurrency(c)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                style={{ backgroundColor: currency === c ? "#a78bfa20" : "transparent", border: currency === c ? "1.5px solid #a78bfa60" : "1.5px solid transparent", color: currency === c ? NEON : "#555" }}>
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-1 flex-1">
            {(currency === "USDC" ? ["1","2","5","10"] : ["0.001","0.005","0.01","0.05"]).map((v) => (
              <button key={v} onClick={() => setEntryFee(v)}
                className="flex-1 py-2 rounded-xl text-xs font-bold transition-all"
                style={{ backgroundColor: entryFee === v ? "#a78bfa20" : "#0a0a0a", border: entryFee === v ? "1.5px solid #a78bfa60" : "1px solid #2a2a2a", color: entryFee === v ? NEON : "#555" }}>
                {v}
              </button>
            ))}
          </div>
        </div>
        <input type="text" placeholder="Custom amount" value={entryFee} onChange={(e) => setEntryFee(e.target.value)}
          className="w-full mt-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-white text-sm outline-none" />
      </div>

      {/* Prize splits */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-gray-500 text-xs font-bold tracking-widest">PRIZE SPLITS (%)</div>
          <div className={`text-xs font-bold ${splitOk ? "text-[#00f5a0]" : "text-[#ff4d6d]"}`}>
            Total: {splitTotal}/100
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "🥇 Rank 1", val: split1, set: setSplit1, color: "#f5a623" },
            { label: "🥈 Rank 2", val: split2, set: setSplit2, color: "#888" },
            { label: "🥉 Rank 3", val: split3, set: setSplit3, color: "#cd7f32" },
            { label: "🏦 Treasury", val: splitT, set: setSplitT, color: "#a78bfa" },
          ].map(({ label, val, set, color }) => (
            <div key={label}>
              <div className="text-xs mb-1 text-center" style={{ color }}>{label}</div>
              <input type="number" min="0" max="100" value={val} onChange={(e) => set(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-2 py-2.5 text-white text-sm outline-none text-center" />
            </div>
          ))}
        </div>
      </div>

      {/* Treasury address */}
      <div>
        <div className="text-gray-500 text-xs mb-1.5 font-bold tracking-widest">TREASURY WALLET</div>
        <input type="text" placeholder="0x... (your game wallet)" value={treasury} onChange={(e) => setTreasury(e.target.value)}
          className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-3 text-white text-sm outline-none font-mono" />
      </div>

      {/* Distribution mode */}
      <div>
        <div className="text-gray-500 text-xs mb-2 font-bold tracking-widest">DISTRIBUTION</div>
        <div className="flex gap-2">
          {([
            { id: "manual" as const, label: "Manual", desc: "You click Distribute" },
            { id: "auto" as const, label: "Auto", desc: "Triggers when timer ends" },
          ]).map((opt) => (
            <button key={opt.id} onClick={() => setDistMode(opt.id)}
              className="flex-1 py-3 px-3 rounded-xl text-left transition-all"
              style={{ backgroundColor: distMode === opt.id ? "#a78bfa15" : "#0a0a0a", border: distMode === opt.id ? "1.5px solid #a78bfa60" : "1.5px solid #2a2a2a" }}>
              <div className="font-bold text-xs" style={{ color: distMode === opt.id ? NEON : "#888" }}>{opt.label}</div>
              <div className="text-gray-600 text-xs mt-0.5">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <button onClick={handleCreate} disabled={saving || !title.trim() || selectedPuzzleId === "none" || !splitOk}
        className="w-full py-4 rounded-2xl font-black text-base transition-all active:scale-95"
        style={{
          background: !saving && title && selectedPuzzleId !== "none" && splitOk ? `linear-gradient(135deg, ${NEON}, #7c3aed)` : "#1a1a1a",
          color: !saving && title && selectedPuzzleId !== "none" && splitOk ? "#fff" : "#444",
          border: "none",
          boxShadow: !saving && title ? "0 4px 20px #a78bfa30" : "none",
        }}>
        {saving ? "Creating..." : "🏆 Create Tournament"}
      </button>
    </div>
  );
}

// ── Tournament Detail ─────────────────────────────────────────────────────────

function TournamentDetail({
  tournament,
  onBack,
  onRefresh,
  showToast,
}: {
  tournament: Tournament;
  onBack: () => void;
  onRefresh: () => void;
  showToast: (m: string, ok: boolean) => void;
}) {
  const { data: user } = useFarcasterUser();
  const [entries, setEntries] = useState<TournamentEntry[]>([]);
  const [ranked, setRanked] = useState<Array<{ entry: TournamentEntry; rank: number; prize: string }>>([]);
  const [totalPool, setTotalPool] = useState("0");
  const [loading, setLoading] = useState(true);
  const [distributing, setDistributing] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [e, r] = await Promise.all([
      getTournamentEntries(tournament.id),
      computeRanksAndPrizes(tournament.id),
    ]);
    setEntries(e);
    setRanked(r.ranked);
    setTotalPool(r.totalPool);
    setLoading(false);
  }, [tournament.id]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (status: Tournament["status"]) => {
    setStatusSaving(true);
    await setTournamentStatus(tournament.id, status);
    showToast(`Status → ${status}`, true);
    onRefresh();
    setStatusSaving(false);
  };

  const distribute = async () => {
    if (!confirm("Send prizes now? This cannot be undone.")) return;
    setDistributing(true);
    try {
      const res = await fetch("/api/tournament/distribute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournamentId: tournament.id, callerFid: user?.fid }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Prizes distributed ✓", true);
        onRefresh();
        load();
      } else {
        showToast(data.error ?? "Distribution failed", false);
      }
    } catch { showToast("Network error", false); }
    setDistributing(false);
  };

  const del = async () => {
    if (!confirm(`Delete "${tournament.title}"? This removes all entries.`)) return;
    await deleteTournament(tournament.id);
    showToast("Tournament deleted", true);
    onBack();
    onRefresh();
  };

  const t = tournament;
  const endsAt = new Date(t.startsAt).getTime() + t.durationSeconds * 1000;
  const now = Date.now();
  const isEnded = now > endsAt && t.status !== "distributed";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={onBack}
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: "#141414", border: "1.5px solid #222", color: "#888" }}>
          ←
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-white font-black text-base truncate">{t.title}</div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs font-bold px-2 py-0.5 rounded-full"
              style={{ backgroundColor: `${statusColor(t.status)}20`, color: statusColor(t.status) }}>
              {t.status.toUpperCase()}
            </span>
            <span className="text-gray-600 text-xs">{t.entryFee} {t.currency} entry</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Pool", value: `${parseFloat(totalPool).toFixed(4)} ${t.currency}` },
          { label: "Players", value: t.participantCount },
          { label: "Solved", value: entries.filter((e) => e.solvedAt).length },
        ].map((s) => (
          <div key={s.label} className="rounded-xl py-3 text-center" style={{ backgroundColor: "#141414", border: "1px solid #222" }}>
            <div className="text-white text-sm font-black">{s.value}</div>
            <div className="text-gray-600 text-xs">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Prize breakdown */}
      <div className="rounded-2xl p-4" style={{ backgroundColor: "#141414", border: "1px solid #222" }}>
        <div className="text-gray-500 text-xs font-bold tracking-widest mb-3">PRIZE BREAKDOWN</div>
        <div className="space-y-2">
          {[
            { label: "🥇 Rank 1", pct: t.splitRank1, color: "#f5a623" },
            { label: "🥈 Rank 2", pct: t.splitRank2, color: "#888" },
            { label: "🥉 Rank 3", pct: t.splitRank3, color: "#cd7f32" },
            { label: "🏦 Treasury", pct: t.splitTreasury, color: NEON },
          ].map(({ label, pct, color }) => {
            const amt = (parseFloat(totalPool) * pct / 100).toFixed(4);
            return (
              <div key={label} className="flex items-center justify-between">
                <span className="text-sm" style={{ color }}>{label}</span>
                <span className="text-white text-sm font-bold">{pct}% · {amt} {t.currency}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Status controls */}
      {t.status !== "distributed" && (
        <div className="rounded-2xl p-4" style={{ backgroundColor: "#141414", border: "1px solid #222" }}>
          <div className="text-gray-500 text-xs font-bold tracking-widest mb-3">STATUS CONTROL</div>
          <div className="flex flex-wrap gap-2">
            {(["draft","open","live","ended"] as const).map((s) => (
              <button key={s} onClick={() => changeStatus(s)} disabled={statusSaving || t.status === s}
                className="px-3 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                style={{
                  backgroundColor: t.status === s ? `${statusColor(s)}20` : "#0a0a0a",
                  border: `1.5px solid ${t.status === s ? statusColor(s) + "60" : "#2a2a2a"}`,
                  color: t.status === s ? statusColor(s) : "#555",
                }}>
                {s.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="text-gray-600 text-xs mt-2">
            draft → open (visible, joinable) → live (puzzle unlocked) → ended → distribute
          </div>
        </div>
      )}

      {/* Distribute prizes */}
      {["ended", "live"].includes(t.status) && t.status !== "distributed" && (
        <button onClick={distribute} disabled={distributing}
          className="w-full py-4 rounded-2xl font-black text-base transition-all active:scale-95"
          style={{
            background: distributing ? "#1a1a1a" : "linear-gradient(135deg, #00f5a0, #00c878)",
            color: distributing ? "#444" : "#000",
            border: "none",
            boxShadow: distributing ? "none" : "0 4px 20px #00f5a030",
          }}>
          {distributing ? "Sending prizes..." : `💰 Distribute ${parseFloat(totalPool).toFixed(4)} ${t.currency}`}
        </button>
      )}

      {t.status === "distributed" && (
        <div className="rounded-2xl p-4 text-center" style={{ backgroundColor: "#00f5a010", border: "1.5px solid #00f5a040" }}>
          <div className="text-[#00f5a0] font-black text-base">✓ Prizes Distributed</div>
          {t.distributedAt && <div className="text-gray-500 text-xs mt-1">{fmtDate(t.distributedAt)}</div>}
        </div>
      )}

      {/* Leaderboard */}
      <div>
        <div className="text-gray-500 text-xs font-bold tracking-widest mb-3">
          {loading ? "LOADING..." : `PARTICIPANTS (${entries.length})`}
        </div>
        <div className="space-y-2">
          {ranked.map(({ entry, rank, prize }) => (
            <div key={entry.id} className="rounded-xl p-3"
              style={{ backgroundColor: rank <= 3 ? "#00f5a008" : "#141414", border: rank <= 3 ? "1.5px solid #00f5a030" : "1.5px solid #1e1e1e" }}>
              <div className="flex items-center gap-3">
                <div className="w-7 text-center font-black text-sm" style={{ color: rank === 1 ? "#f5a623" : rank === 2 ? "#888" : rank === 3 ? "#cd7f32" : "#555" }}>
                  {rank <= 3 ? ["🥇","🥈","🥉"][rank-1] : `#${rank}`}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-semibold truncate">{entry.displayName}</div>
                  <div className="text-gray-600 text-xs">
                    {entry.solvedAt ? `✓ ${fmt(entry.elapsedMs ?? 0)} · ${entry.moves} moves` : entry.paymentStatus === "confirmed" ? "joined, not solved" : "payment pending"}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {rank <= 3 && parseFloat(prize) > 0 && (
                    <div className="text-xs font-bold" style={{ color: "#00f5a0" }}>{parseFloat(prize).toFixed(4)} {t.currency}</div>
                  )}
                  <div className={`text-xs font-bold ${entry.payoutStatus === "sent" ? "text-[#00f5a0]" : "text-gray-600"}`}>
                    {entry.payoutStatus === "sent" ? "paid" : entry.payoutStatus === "pending" ? "⏳" : ""}
                  </div>
                </div>
              </div>
            </div>
          ))}
          {!loading && entries.length === 0 && (
            <div className="text-center py-8 text-gray-600 text-sm">No participants yet</div>
          )}
        </div>
      </div>

      {/* Danger zone */}
      {["draft", "open"].includes(t.status) && (
        <button onClick={del}
          className="w-full py-3 rounded-2xl font-bold text-sm transition-all active:scale-95"
          style={{ backgroundColor: "#ff4d6d10", border: "1.5px solid #ff4d6d30", color: "#ff4d6d" }}>
          🗑 Delete Tournament
        </button>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function TournamentAdmin({ showToast }: { showToast: (m: string, ok: boolean) => void }) {
  const [view, setView] = useState<"list" | "create" | "detail">("list");
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [puzzles, setPuzzles] = useState<CustomPuzzle[]>([]);
  const [selected, setSelected] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [ts, ps] = await Promise.all([listTournaments(30), getPuzzleHistory(30)]);
    setTournaments(ts);
    setPuzzles(ps);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  if (view === "create") return (
    <CreateForm puzzles={puzzles} showToast={showToast}
      onCreated={() => { load(); setView("list"); }} />
  );

  if (view === "detail" && selected) return (
    <TournamentDetail tournament={selected} showToast={showToast}
      onBack={() => setView("list")}
      onRefresh={() => load()} />
  );

  // List view
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-bold tracking-widest text-gray-500">TOURNAMENTS</div>
        <button onClick={() => setView("create")}
          className="px-4 py-2 rounded-xl text-xs font-black transition-all active:scale-95"
          style={{ background: `linear-gradient(135deg, ${NEON}, #7c3aed)`, color: "#fff", border: "none", boxShadow: "0 2px 12px #a78bfa40" }}>
          + New
        </button>
      </div>

      {loading && <div className="text-gray-600 text-sm text-center py-8">Loading...</div>}
      {!loading && tournaments.length === 0 && (
        <div className="text-center py-12 text-gray-600 text-sm">
          No tournaments yet. Create your first one!
        </div>
      )}

      {tournaments.map((t) => {
        const endsAt = new Date(t.startsAt).getTime() + t.durationSeconds * 1000;
        const now = Date.now();
        const timeStr = now < new Date(t.startsAt).getTime()
          ? `Starts ${fmtDate(t.startsAt)}`
          : now < endsAt ? `Ends ${fmtDate(new Date(endsAt))}`
          : `Ended ${fmtDate(new Date(endsAt))}`;
        return (
          <button key={t.id} onClick={() => { setSelected(t); setView("detail"); }}
            className="w-full rounded-2xl p-4 text-left transition-all active:scale-95"
            style={{ backgroundColor: "#141414", border: `1.5px solid ${statusColor(t.status)}40` }}>
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex-1 min-w-0">
                <div className="text-white font-bold text-sm truncate">{t.title}</div>
                <div className="text-gray-600 text-xs mt-0.5">{timeStr}</div>
              </div>
              <span className="shrink-0 text-xs font-bold px-2 py-1 rounded-full"
                style={{ backgroundColor: `${statusColor(t.status)}20`, color: statusColor(t.status) }}>
                {t.status.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span>{t.entryFee} {t.currency}</span>
              <span>{t.participantCount} players</span>
              <span>{parseFloat(t.totalPool).toFixed(4)} {t.currency} pool</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
