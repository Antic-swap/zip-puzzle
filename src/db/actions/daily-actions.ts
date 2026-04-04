"use server";

import { db } from "@/neynar-db-sdk/db";
import { dailySolves, dailyStreaks } from "@/db/schema";
import { eq, and, desc, asc } from "drizzle-orm";

export interface SolveEntry {
  fid: number;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  dateKey: string;
  puzzleName: string;
  elapsedMs: number;
  moves: number;
  hintsUsed: number;
}

export interface LeaderboardRow {
  fid: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  elapsedMs: number;
  moves: number;
  hintsUsed: number;
  solvedAt: Date;
  rank: number;
}

export interface StreakInfo {
  currentStreak: number;
  bestStreak: number;
  lastDateKey: string;
}

/**
 * Check if a player has already solved today's daily puzzle.
 */
export async function hasSolvedToday(fid: number, dateKey: string): Promise<boolean> {
  try {
    const rows = await db
      .select({ fid: dailySolves.fid })
      .from(dailySolves)
      .where(and(eq(dailySolves.fid, fid), eq(dailySolves.dateKey, dateKey)))
      .limit(1);
    return rows.length > 0;
  } catch {
    return false;
  }
}

/**
 * Record a daily solve and update the player's streak.
 * Safe to call only once per (fid, dateKey) — enforced by hasSolvedToday check.
 */
export async function recordDailySolve(entry: SolveEntry): Promise<{ success: boolean; streak: number; bestStreak: number }> {
  try {
    // Insert solve record
    await db.insert(dailySolves).values({
      fid: entry.fid,
      username: entry.username,
      displayName: entry.displayName,
      avatarUrl: entry.avatarUrl ?? null,
      dateKey: entry.dateKey,
      puzzleName: entry.puzzleName,
      elapsedMs: entry.elapsedMs,
      moves: entry.moves,
      hintsUsed: entry.hintsUsed,
    });

    // Update streak
    const existing = await db
      .select()
      .from(dailyStreaks)
      .where(eq(dailyStreaks.fid, entry.fid))
      .limit(1);

    let newStreak = 1;
    let bestStreak = 1;

    if (existing.length > 0) {
      const prev = existing[0];
      // Check if yesterday was solved (consecutive day)
      const isConsecutive = isPreviousDay(prev.lastDateKey, entry.dateKey);
      newStreak = isConsecutive ? prev.currentStreak + 1 : 1;
      bestStreak = Math.max(newStreak, prev.bestStreak);

      await db
        .update(dailyStreaks)
        .set({
          username: entry.username,
          displayName: entry.displayName,
          avatarUrl: entry.avatarUrl ?? null,
          currentStreak: newStreak,
          bestStreak,
          lastDateKey: entry.dateKey,
          updatedAt: new Date(),
        })
        .where(eq(dailyStreaks.fid, entry.fid));
    } else {
      // First time
      await db.insert(dailyStreaks).values({
        fid: entry.fid,
        username: entry.username,
        displayName: entry.displayName,
        avatarUrl: entry.avatarUrl ?? null,
        currentStreak: 1,
        bestStreak: 1,
        lastDateKey: entry.dateKey,
        updatedAt: new Date(),
      });
    }

    return { success: true, streak: newStreak, bestStreak };
  } catch (error) {
    console.error("Failed to record daily solve:", error);
    return { success: false, streak: 1, bestStreak: 1 };
  }
}

/**
 * Get today's leaderboard sorted by time (fastest first).
 */
export async function getDailyLeaderboard(dateKey: string, limit = 20): Promise<LeaderboardRow[]> {
  try {
    const rows = await db
      .select()
      .from(dailySolves)
      .where(eq(dailySolves.dateKey, dateKey))
      .orderBy(asc(dailySolves.elapsedMs))
      .limit(limit);

    return rows.map((r, i) => ({
      fid: r.fid,
      username: r.username,
      displayName: r.displayName,
      avatarUrl: r.avatarUrl,
      elapsedMs: r.elapsedMs,
      moves: r.moves,
      hintsUsed: r.hintsUsed,
      solvedAt: r.solvedAt,
      rank: i + 1,
    }));
  } catch {
    return [];
  }
}

/**
 * Get a player's streak info.
 */
export async function getPlayerStreak(fid: number): Promise<StreakInfo | null> {
  try {
    const rows = await db
      .select()
      .from(dailyStreaks)
      .where(eq(dailyStreaks.fid, fid))
      .limit(1);
    if (rows.length === 0) return null;
    return {
      currentStreak: rows[0].currentStreak,
      bestStreak: rows[0].bestStreak,
      lastDateKey: rows[0].lastDateKey,
    };
  } catch {
    return null;
  }
}

/**
 * Get a player's solve for a specific date.
 */
export async function getPlayerSolve(fid: number, dateKey: string) {
  try {
    const rows = await db
      .select()
      .from(dailySolves)
      .where(and(eq(dailySolves.fid, fid), eq(dailySolves.dateKey, dateKey)))
      .limit(1);
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

// ---- helpers ----

/**
 * Returns true if `prev` is exactly one day before `next`.
 * Both are "YYYY-MM-DD" strings in UTC.
 */
function isPreviousDay(prev: string, next: string): boolean {
  const prevDate = new Date(`${prev}T00:00:00Z`);
  const nextDate = new Date(`${next}T00:00:00Z`);
  const diff = nextDate.getTime() - prevDate.getTime();
  return diff === 86_400_000; // exactly 1 day in ms
}

/**
 * Ensure tables exist (called on app init). Drizzle db:push handles this
 * at deploy time, but this is a fallback for dev.
 */
export async function ensureTablesExist(): Promise<void> {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS daily_solves (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        fid INTEGER NOT NULL,
        username TEXT NOT NULL,
        display_name TEXT NOT NULL,
        avatar_url TEXT,
        date_key TEXT NOT NULL,
        puzzle_name TEXT NOT NULL,
        elapsed_ms INTEGER NOT NULL,
        moves INTEGER NOT NULL,
        hints_used INTEGER NOT NULL DEFAULT 0,
        solved_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS daily_solves_fid_date ON daily_solves (fid, date_key);

      CREATE TABLE IF NOT EXISTS daily_streaks (
        fid INTEGER PRIMARY KEY,
        username TEXT NOT NULL,
        display_name TEXT NOT NULL,
        avatar_url TEXT,
        current_streak INTEGER NOT NULL DEFAULT 1,
        best_streak INTEGER NOT NULL DEFAULT 1,
        last_date_key TEXT NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
  } catch (error) {
    console.error("ensureTablesExist error:", error);
  }
}
