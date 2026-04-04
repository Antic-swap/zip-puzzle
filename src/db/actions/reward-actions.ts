"use server";

import { db } from "@/neynar-db-sdk/db";
import {
  rewardHistory,
  weeklyScores,
  playerTasks,
  appConfig,
  dailySolves,
  dailyStreaks,
} from "@/db/schema";
import { eq, and, desc, asc, sql } from "drizzle-orm";
import { SCORE_WEIGHTS, ZIP_REWARDS, getWeekKey } from "@/features/app/token-config";

// ─── App config helpers ──────────────────────────────────────────────────────

export async function getAppConfig(key: string): Promise<string | null> {
  try {
    const rows = await db.select().from(appConfig).where(eq(appConfig.key, key)).limit(1);
    return rows[0]?.value ?? null;
  } catch { return null; }
}

export async function setAppConfig(key: string, value: string): Promise<void> {
  await db
    .insert(appConfig)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: appConfig.key, set: { value, updatedAt: new Date() } });
}

export async function isZipDistributionActive(): Promise<boolean> {
  const val = await getAppConfig("zip_distribution_active");
  return val !== "false"; // default: active
}

// ─── Task completion ─────────────────────────────────────────────────────────

export async function getCompletedTasks(fid: number): Promise<string[]> {
  try {
    const rows = await db
      .select({ taskType: playerTasks.taskType })
      .from(playerTasks)
      .where(eq(playerTasks.fid, fid));
    return rows.map((r) => r.taskType);
  } catch { return []; }
}

export async function markTaskComplete(fid: number, taskType: string): Promise<void> {
  // Idempotent — only insert if not already there
  const existing = await db
    .select({ id: playerTasks.id })
    .from(playerTasks)
    .where(and(eq(playerTasks.fid, fid), eq(playerTasks.taskType, taskType)))
    .limit(1);
  if (existing.length === 0) {
    await db.insert(playerTasks).values({ fid, taskType });
  }
}

// ─── Weekly score computation ─────────────────────────────────────────────────

export async function computeWeeklyScore(fid: number, weekKey: string): Promise<number> {
  try {
    // Get streak
    const streakRows = await db
      .select({ currentStreak: dailyStreaks.currentStreak })
      .from(dailyStreaks)
      .where(eq(dailyStreaks.fid, fid))
      .limit(1);
    const streak = streakRows[0]?.currentStreak ?? 0;

    // Get avg solve time this week (from daily_solves in this week range)
    const solveRows = await db
      .select({ elapsedMs: dailySolves.elapsedMs })
      .from(dailySolves)
      .where(eq(dailySolves.fid, fid))
      .orderBy(desc(dailySolves.solvedAt))
      .limit(7);

    const avgElapsedMs =
      solveRows.length > 0
        ? Math.round(solveRows.reduce((s, r) => s + r.elapsedMs, 0) / solveRows.length)
        : 999999;

    // Speed bonus: faster = more points (max 500)
    const speedBonus = Math.max(0, SCORE_WEIGHTS.speedBonus - Math.floor(avgElapsedMs / 1000) * 5);

    // Task points
    const tasks = await getCompletedTasks(fid);
    const taskPoints =
      (tasks.includes("follow_x") ? SCORE_WEIGHTS.followX : 0) +
      (tasks.includes("follow_farcaster") ? SCORE_WEIGHTS.followFarcaster : 0) +
      (tasks.includes("join_telegram") ? SCORE_WEIGHTS.joinTelegram : 0);

    // Reputation (fetched separately client-side and stored)
    const repRow = await db
      .select({ reputationPoints: weeklyScores.reputationPoints })
      .from(weeklyScores)
      .where(and(eq(weeklyScores.fid, fid), eq(weeklyScores.weekKey, weekKey)))
      .limit(1);
    const reputationPoints = repRow[0]?.reputationPoints ?? 0;

    return streak * SCORE_WEIGHTS.streakPerDay + speedBonus + taskPoints + reputationPoints;
  } catch { return 0; }
}

export async function upsertWeeklyScore(params: {
  fid: number;
  weekKey: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  reputationPoints?: number;
}): Promise<void> {
  const score = await computeWeeklyScore(params.fid, params.weekKey);

  const streakRows = await db
    .select({ currentStreak: dailyStreaks.currentStreak })
    .from(dailyStreaks)
    .where(eq(dailyStreaks.fid, params.fid))
    .limit(1);

  const tasks = await getCompletedTasks(params.fid);
  const taskPoints =
    (tasks.includes("follow_x") ? SCORE_WEIGHTS.followX : 0) +
    (tasks.includes("follow_farcaster") ? SCORE_WEIGHTS.followFarcaster : 0) +
    (tasks.includes("join_telegram") ? SCORE_WEIGHTS.joinTelegram : 0);

  const solveRows = await db
    .select({ elapsedMs: dailySolves.elapsedMs })
    .from(dailySolves)
    .where(eq(dailySolves.fid, params.fid))
    .orderBy(desc(dailySolves.solvedAt))
    .limit(7);
  const avgElapsedMs =
    solveRows.length > 0
      ? Math.round(solveRows.reduce((s, r) => s + r.elapsedMs, 0) / solveRows.length)
      : 0;

  await db
    .insert(weeklyScores)
    .values({
      fid: params.fid,
      weekKey: params.weekKey,
      username: params.username,
      displayName: params.displayName,
      avatarUrl: params.avatarUrl ?? null,
      score,
      streakDays: streakRows[0]?.currentStreak ?? 0,
      avgElapsedMs,
      taskPoints,
      reputationPoints: params.reputationPoints ?? 0,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [weeklyScores.fid, weeklyScores.weekKey],
      set: {
        username: params.username,
        displayName: params.displayName,
        avatarUrl: params.avatarUrl ?? null,
        score,
        streakDays: streakRows[0]?.currentStreak ?? 0,
        avgElapsedMs,
        taskPoints,
        reputationPoints: params.reputationPoints ?? 0,
        updatedAt: new Date(),
      },
    });
}

// ─── Weekly leaderboard ───────────────────────────────────────────────────────

export async function getWeeklyLeaderboard(weekKey: string, limit = 20) {
  try {
    return await db
      .select()
      .from(weeklyScores)
      .where(eq(weeklyScores.weekKey, weekKey))
      .orderBy(desc(weeklyScores.score))
      .limit(limit);
  } catch { return []; }
}

// ─── Reward history ───────────────────────────────────────────────────────────

export async function logReward(params: {
  fid: number;
  username: string;
  displayName: string;
  rewardType: string;
  amount?: string;
  txHash?: string;
  weekKey?: string;
  dateKey?: string;
  note?: string;
  status?: string;
}): Promise<string> {
  const rows = await db
    .insert(rewardHistory)
    .values({
      fid: params.fid,
      username: params.username,
      displayName: params.displayName,
      rewardType: params.rewardType,
      amount: params.amount ?? null,
      txHash: params.txHash ?? null,
      weekKey: params.weekKey ?? null,
      dateKey: params.dateKey ?? null,
      note: params.note ?? null,
      status: params.status ?? "pending",
    })
    .returning({ id: rewardHistory.id });
  return rows[0].id;
}

export async function updateRewardStatus(id: string, status: string, txHash?: string): Promise<void> {
  await db
    .update(rewardHistory)
    .set({ status, txHash: txHash ?? null, sentAt: status === "sent" ? new Date() : null })
    .where(eq(rewardHistory.id, id));
}

export async function getRewardHistory(limit = 100) {
  try {
    return await db
      .select()
      .from(rewardHistory)
      .orderBy(desc(rewardHistory.createdAt))
      .limit(limit);
  } catch { return []; }
}

export async function getPlayerRewards(fid: number) {
  try {
    const [rewards, tasks, streak, weekScore] = await Promise.all([
      db
        .select()
        .from(rewardHistory)
        .where(eq(rewardHistory.fid, fid))
        .orderBy(desc(rewardHistory.createdAt))
        .limit(50),
      db
        .select({ taskType: playerTasks.taskType, completedAt: playerTasks.completedAt })
        .from(playerTasks)
        .where(eq(playerTasks.fid, fid)),
      db
        .select({ currentStreak: dailyStreaks.currentStreak, bestStreak: dailyStreaks.bestStreak })
        .from(dailyStreaks)
        .where(eq(dailyStreaks.fid, fid))
        .limit(1),
      db
        .select({ score: weeklyScores.score, streakDays: weeklyScores.streakDays, taskPoints: weeklyScores.taskPoints })
        .from(weeklyScores)
        .where(eq(weeklyScores.fid, fid))
        .orderBy(desc(weeklyScores.updatedAt))
        .limit(1),
    ]);

    const zipSent = rewards
      .filter((r) => r.rewardType.startsWith("zip") && r.status === "sent")
      .reduce((sum, r) => sum + (parseFloat(r.amount ?? "0") || 0), 0);

    const usdcSent = rewards
      .filter((r) => r.rewardType.startsWith("usdc") && r.status === "sent")
      .reduce((sum, r) => sum + (parseFloat(r.amount ?? "0") || 0), 0);

    const nftsReceived = rewards.filter(
      (r) => r.rewardType === "nft_weekly" && r.status === "sent"
    ).length;

    return {
      history: rewards,
      tasks: tasks.map((t) => t.taskType),
      streak: streak[0] ?? null,
      weekScore: weekScore[0] ?? null,
      totals: { zipSent, usdcSent, nftsReceived },
    };
  } catch {
    return { history: [], tasks: [], streak: null, weekScore: null, totals: { zipSent: 0, usdcSent: 0, nftsReceived: 0 } };
  }
}

export async function getAllPlayers(limit = 200) {
  try {
    // Return unique players with their latest stats
    return await db
      .select({
        fid: dailyStreaks.fid,
        username: dailyStreaks.username,
        displayName: dailyStreaks.displayName,
        avatarUrl: dailyStreaks.avatarUrl,
        currentStreak: dailyStreaks.currentStreak,
        bestStreak: dailyStreaks.bestStreak,
        lastDateKey: dailyStreaks.lastDateKey,
      })
      .from(dailyStreaks)
      .orderBy(desc(dailyStreaks.currentStreak))
      .limit(limit);
  } catch { return []; }
}
