"use server";

import { db } from "@/neynar-db-sdk/db";
import { tournaments, tournamentEntries } from "@/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import type { DotCell } from "@/features/app/types";

export type TournamentStatus = "draft" | "open" | "live" | "ended" | "distributed";
export type TournamentCurrency = "USDC" | "ETH";
export type DistributionMode = "manual" | "auto";

export interface Tournament {
  id: string;
  title: string;
  description: string | null;
  puzzleId: string | null;
  puzzleName: string;
  puzzleGridSize: number;
  dots: DotCell[];
  startsAt: Date;
  durationSeconds: number;
  entryFee: string;
  currency: TournamentCurrency;
  splitRank1: number;
  splitRank2: number;
  splitRank3: number;
  splitTreasury: number;
  treasuryAddress: string | null;
  distributionMode: DistributionMode;
  distributedAt: Date | null;
  distributionTxJson: string | null;
  status: TournamentStatus;
  totalPool: string;
  participantCount: number;
  createdAt: Date;
}

export interface TournamentEntry {
  id: string;
  tournamentId: string;
  fid: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  walletAddress: string;
  txHash: string | null;
  amountPaid: string | null;
  paymentStatus: string;
  solvedAt: Date | null;
  elapsedMs: number | null;
  moves: number | null;
  rank: number | null;
  prizeAmount: string | null;
  payoutTxHash: string | null;
  payoutStatus: string;
  joinedAt: Date;
}

async function ensureTables() {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS tournaments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        description TEXT,
        puzzle_id TEXT,
        puzzle_name TEXT NOT NULL,
        puzzle_grid_size INTEGER NOT NULL DEFAULT 7,
        puzzle_dots_json TEXT NOT NULL,
        starts_at TIMESTAMP NOT NULL,
        duration_seconds INTEGER NOT NULL DEFAULT 3600,
        entry_fee NUMERIC(18,6) NOT NULL,
        currency TEXT NOT NULL DEFAULT 'USDC',
        split_rank1 INTEGER NOT NULL DEFAULT 30,
        split_rank2 INTEGER NOT NULL DEFAULT 20,
        split_rank3 INTEGER NOT NULL DEFAULT 20,
        split_treasury INTEGER NOT NULL DEFAULT 30,
        treasury_address TEXT,
        distribution_mode TEXT NOT NULL DEFAULT 'manual',
        distributed_at TIMESTAMP,
        distribution_tx_json TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        total_pool_raw NUMERIC(18,6) NOT NULL DEFAULT 0,
        participant_count INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS tournament_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tournament_id UUID NOT NULL,
        fid INTEGER NOT NULL,
        username TEXT NOT NULL,
        display_name TEXT NOT NULL,
        avatar_url TEXT,
        wallet_address TEXT NOT NULL,
        tx_hash TEXT,
        amount_paid NUMERIC(18,6),
        payment_status TEXT NOT NULL DEFAULT 'pending',
        solved_at TIMESTAMP,
        elapsed_ms INTEGER,
        moves INTEGER,
        rank INTEGER,
        prize_amount NUMERIC(18,6),
        payout_tx_hash TEXT,
        payout_status TEXT NOT NULL DEFAULT 'none',
        joined_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
  } catch { /* already exists */ }
}

function toTournament(row: typeof tournaments.$inferSelect): Tournament {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? null,
    puzzleId: row.puzzleId ?? null,
    puzzleName: row.puzzleName,
    puzzleGridSize: row.puzzleGridSize,
    dots: JSON.parse(row.puzzleDotsJson) as DotCell[],
    startsAt: row.startsAt,
    durationSeconds: row.durationSeconds,
    entryFee: row.entryFee?.toString() ?? "0",
    currency: (row.currency as TournamentCurrency) ?? "USDC",
    splitRank1: row.splitRank1,
    splitRank2: row.splitRank2,
    splitRank3: row.splitRank3,
    splitTreasury: row.splitTreasury,
    treasuryAddress: row.treasuryAddress ?? null,
    distributionMode: (row.distributionMode as DistributionMode) ?? "manual",
    distributedAt: row.distributedAt ?? null,
    distributionTxJson: row.distributionTxJson ?? null,
    status: (row.status as TournamentStatus) ?? "draft",
    totalPool: row.totalPoolRaw?.toString() ?? "0",
    participantCount: row.participantCount,
    createdAt: row.createdAt,
  };
}

function toEntry(row: typeof tournamentEntries.$inferSelect): TournamentEntry {
  return {
    id: row.id,
    tournamentId: row.tournamentId,
    fid: row.fid,
    username: row.username,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl ?? null,
    walletAddress: row.walletAddress,
    txHash: row.txHash ?? null,
    amountPaid: row.amountPaid?.toString() ?? null,
    paymentStatus: row.paymentStatus,
    solvedAt: row.solvedAt ?? null,
    elapsedMs: row.elapsedMs ?? null,
    moves: row.moves ?? null,
    rank: row.rank ?? null,
    prizeAmount: row.prizeAmount?.toString() ?? null,
    payoutTxHash: row.payoutTxHash ?? null,
    payoutStatus: row.payoutStatus,
    joinedAt: row.joinedAt,
  };
}

// ── Admin: create tournament ─────────────────────────────────────────────────

export async function createTournament(params: {
  title: string;
  description?: string;
  puzzleId?: string;
  puzzleName: string;
  puzzleGridSize: number;
  dots: DotCell[];
  startsAt: Date;
  durationSeconds: number;
  entryFee: string;
  currency: TournamentCurrency;
  splitRank1: number;
  splitRank2: number;
  splitRank3: number;
  splitTreasury: number;
  treasuryAddress?: string;
  distributionMode: DistributionMode;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  await ensureTables();
  try {
    const rows = await db.insert(tournaments).values({
      title: params.title,
      description: params.description ?? null,
      puzzleId: params.puzzleId ?? null,
      puzzleName: params.puzzleName,
      puzzleGridSize: params.puzzleGridSize,
      puzzleDotsJson: JSON.stringify(params.dots),
      startsAt: params.startsAt,
      durationSeconds: params.durationSeconds,
      entryFee: params.entryFee,
      currency: params.currency,
      splitRank1: params.splitRank1,
      splitRank2: params.splitRank2,
      splitRank3: params.splitRank3,
      splitTreasury: params.splitTreasury,
      treasuryAddress: params.treasuryAddress ?? null,
      distributionMode: params.distributionMode,
      status: "draft",
    }).returning({ id: tournaments.id });
    return { success: true, id: rows[0]?.id };
  } catch (e) {
    console.error("createTournament:", e);
    return { success: false, error: "Failed to create tournament" };
  }
}

// ── Admin: update status ─────────────────────────────────────────────────────

export async function setTournamentStatus(
  id: string,
  status: TournamentStatus
): Promise<void> {
  await ensureTables();
  await db.update(tournaments)
    .set({ status, updatedAt: new Date() })
    .where(eq(tournaments.id, id));
}

// ── Admin: update tournament ─────────────────────────────────────────────────

export async function updateTournament(
  id: string,
  patch: Partial<{
    title: string;
    description: string;
    startsAt: Date;
    durationSeconds: number;
    entryFee: string;
    currency: TournamentCurrency;
    splitRank1: number;
    splitRank2: number;
    splitRank3: number;
    splitTreasury: number;
    treasuryAddress: string;
    distributionMode: DistributionMode;
    status: TournamentStatus;
  }>
): Promise<void> {
  await ensureTables();
  await db.update(tournaments)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(tournaments.id, id));
}

// ── Admin: delete tournament ─────────────────────────────────────────────────

export async function deleteTournament(id: string): Promise<void> {
  await ensureTables();
  await db.delete(tournamentEntries).where(eq(tournamentEntries.tournamentId, id));
  await db.delete(tournaments).where(eq(tournaments.id, id));
}

// ── List tournaments ─────────────────────────────────────────────────────────

export async function listTournaments(limit = 20): Promise<Tournament[]> {
  await ensureTables();
  try {
    const rows = await db.select().from(tournaments)
      .orderBy(desc(tournaments.createdAt)).limit(limit);
    return rows.map(toTournament);
  } catch { return []; }
}

export async function getTournament(id: string): Promise<Tournament | null> {
  await ensureTables();
  try {
    const rows = await db.select().from(tournaments).where(eq(tournaments.id, id)).limit(1);
    return rows[0] ? toTournament(rows[0]) : null;
  } catch { return null; }
}

// Active = open or live, most recently started
export async function getActiveTournament(): Promise<Tournament | null> {
  await ensureTables();
  try {
    const rows = await db.select().from(tournaments)
      .where(sql`status IN ('open', 'live')`)
      .orderBy(desc(tournaments.startsAt))
      .limit(1);
    return rows[0] ? toTournament(rows[0]) : null;
  } catch { return null; }
}

// Ended / distributed tournaments for history
export async function listEndedTournaments(limit = 10): Promise<Tournament[]> {
  await ensureTables();
  try {
    const rows = await db.select().from(tournaments)
      .where(sql`status IN ('ended', 'distributed')`)
      .orderBy(desc(tournaments.startsAt))
      .limit(limit);
    return rows.map(toTournament);
  } catch { return []; }
}

// Auto-promote open tournament to live when start time has passed
export async function autoPromoteToLive(): Promise<{ promoted: boolean; id?: string }> {
  await ensureTables();
  try {
    const rows = await db.update(tournaments)
      .set({ status: "live", updatedAt: new Date() })
      .where(sql`status = 'open' AND starts_at <= NOW()`)
      .returning({ id: tournaments.id });
    return rows[0] ? { promoted: true, id: rows[0].id } : { promoted: false };
  } catch { return { promoted: false }; }
}

// ── Entry management ─────────────────────────────────────────────────────────

export async function getTournamentEntries(tournamentId: string): Promise<TournamentEntry[]> {
  await ensureTables();
  try {
    const rows = await db.select().from(tournamentEntries)
      .where(eq(tournamentEntries.tournamentId, tournamentId))
      .orderBy(tournamentEntries.joinedAt);
    return rows.map(toEntry);
  } catch { return []; }
}

export async function getEntryByFid(tournamentId: string, fid: number): Promise<TournamentEntry | null> {
  await ensureTables();
  try {
    const rows = await db.select().from(tournamentEntries)
      .where(and(
        eq(tournamentEntries.tournamentId, tournamentId),
        eq(tournamentEntries.fid, fid)
      )).limit(1);
    return rows[0] ? toEntry(rows[0]) : null;
  } catch { return null; }
}

export async function createEntry(params: {
  tournamentId: string;
  fid: number;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  walletAddress: string;
  txHash?: string;
  amountPaid: string;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  await ensureTables();
  try {
    // Prevent duplicate entry
    const existing = await getEntryByFid(params.tournamentId, params.fid);
    if (existing) return { success: false, error: "Already joined" };

    const rows = await db.insert(tournamentEntries).values({
      tournamentId: params.tournamentId,
      fid: params.fid,
      username: params.username,
      displayName: params.displayName,
      avatarUrl: params.avatarUrl ?? null,
      walletAddress: params.walletAddress,
      txHash: params.txHash ?? null,
      amountPaid: params.amountPaid,
      paymentStatus: params.txHash ? "confirmed" : "pending",
    }).returning({ id: tournamentEntries.id });

    // Update pool + count
    await db.update(tournaments)
      .set({
        totalPoolRaw: sql`total_pool_raw + ${params.amountPaid}`,
        participantCount: sql`participant_count + 1`,
        updatedAt: new Date(),
      })
      .where(eq(tournaments.id, params.tournamentId));

    return { success: true, id: rows[0]?.id };
  } catch (e) {
    console.error("createEntry:", e);
    return { success: false, error: "Failed to join tournament" };
  }
}

export async function recordSolve(params: {
  tournamentId: string;
  fid: number;
  elapsedMs: number;
  moves: number;
}): Promise<{ success: boolean }> {
  await ensureTables();
  try {
    await db.update(tournamentEntries)
      .set({ solvedAt: new Date(), elapsedMs: params.elapsedMs, moves: params.moves })
      .where(and(
        eq(tournamentEntries.tournamentId, params.tournamentId),
        eq(tournamentEntries.fid, params.fid),
        sql`solved_at IS NULL`
      ));
    return { success: true };
  } catch { return { success: false }; }
}

// ── Distribution: rank entries and compute prizes ────────────────────────────

export async function computeRanksAndPrizes(tournamentId: string): Promise<{
  ranked: Array<{ entry: TournamentEntry; rank: number; prize: string }>;
  totalPool: string;
}> {
  await ensureTables();
  const t = await getTournament(tournamentId);
  if (!t) return { ranked: [], totalPool: "0" };

  const entries = await getTournamentEntries(tournamentId);
  const confirmed = entries.filter((e) => e.paymentStatus === "confirmed");
  const totalPool = parseFloat(t.totalPool);

  // Sort solvers by elapsed time, then unsolved at end
  const solvers = confirmed
    .filter((e) => e.solvedAt && e.elapsedMs != null)
    .sort((a, b) => (a.elapsedMs ?? Infinity) - (b.elapsedMs ?? Infinity));
  const unsolved = confirmed.filter((e) => !e.solvedAt);

  const allRanked = [...solvers, ...unsolved];
  const splits = [t.splitRank1, t.splitRank2, t.splitRank3];

  const ranked = allRanked.map((entry, idx) => {
    const rank = idx + 1;
    const pct = rank <= 3 ? splits[rank - 1] : 0;
    const prize = ((totalPool * pct) / 100).toFixed(6);
    return { entry, rank, prize };
  });

  return { ranked, totalPool: t.totalPool };
}

export async function markDistributed(params: {
  tournamentId: string;
  txJson: string;
  rankedEntries: Array<{ fid: number; rank: number; prize: string; payoutTxHash?: string }>;
}): Promise<void> {
  await ensureTables();
  await db.update(tournaments)
    .set({ status: "distributed", distributedAt: new Date(), distributionTxJson: params.txJson, updatedAt: new Date() })
    .where(eq(tournaments.id, params.tournamentId));

  for (const e of params.rankedEntries) {
    await db.update(tournamentEntries)
      .set({
        rank: e.rank,
        prizeAmount: e.prize,
        payoutTxHash: e.payoutTxHash ?? null,
        payoutStatus: e.payoutTxHash ? "sent" : "pending",
      })
      .where(and(
        eq(tournamentEntries.tournamentId, params.tournamentId),
        eq(tournamentEntries.fid, e.fid)
      ));
  }
}
