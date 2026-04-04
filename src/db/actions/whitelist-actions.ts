"use server";

import { db } from "@/neynar-db-sdk/db";
import { nftWhitelist, playerTasks, dailyStreaks, dailySolves } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

// Campaign tasks required for whitelist qualification
// Each task has an id and a point value — need ALL to qualify
export const WHITELIST_TASKS = [
  { id: "follow_x",         label: "Follow @anticswap on X",       points: 25 },
  { id: "follow_farcaster", label: "Follow @jhon90 on Farcaster",  points: 25 },
  { id: "join_telegram",    label: "Join Telegram group",           points: 20 },
  { id: "share_rank",       label: "Share ZIP on Farcaster",        points: 15 },
  { id: "play_3_days",      label: "Play 3 days in a row",          points: 15 },
] as const;

export type WhitelistTask = typeof WHITELIST_TASKS[number];

export type WhitelistStatus = {
  fid: number;
  completedTaskIds: string[];
  progress: number; // 0–100
  qualified: boolean;
  status: "pending" | "confirmed" | "minted";
  qualifiedAt: Date | null;
};

async function ensureWhitelistTable() {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS nft_whitelist (
        fid INTEGER PRIMARY KEY,
        username TEXT NOT NULL,
        display_name TEXT NOT NULL,
        avatar_url TEXT,
        completed_tasks TEXT NOT NULL DEFAULT '[]',
        qualified_at TIMESTAMP,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
  } catch { /* already exists */ }
}

export async function getWhitelistStatus(fid: number): Promise<WhitelistStatus> {
  await ensureWhitelistTable();
  try {
    // Get completed social tasks
    const taskRows = await db
      .select({ taskType: playerTasks.taskType })
      .from(playerTasks)
      .where(eq(playerTasks.fid, fid));
    const completedTaskIds = taskRows.map((r) => r.taskType);

    // Check streak for play_3_days
    const streakRow = await db
      .select({ currentStreak: dailyStreaks.currentStreak })
      .from(dailyStreaks)
      .where(eq(dailyStreaks.fid, fid))
      .limit(1);
    const streak = streakRow[0]?.currentStreak ?? 0;
    if (streak >= 3 && !completedTaskIds.includes("play_3_days")) {
      completedTaskIds.push("play_3_days");
    }

    const totalPoints = WHITELIST_TASKS.reduce((sum, t) => sum + t.points, 0);
    const earnedPoints = WHITELIST_TASKS
      .filter((t) => completedTaskIds.includes(t.id))
      .reduce((sum, t) => sum + t.points, 0);
    const progress = Math.round((earnedPoints / totalPoints) * 100);
    const qualified = progress >= 100;

    // Get DB row for status/qualifiedAt
    const row = await db
      .select()
      .from(nftWhitelist)
      .where(eq(nftWhitelist.fid, fid))
      .limit(1);

    return {
      fid,
      completedTaskIds,
      progress,
      qualified,
      status: (row[0]?.status as "pending" | "confirmed" | "minted") ?? "pending",
      qualifiedAt: row[0]?.qualifiedAt ?? null,
    };
  } catch {
    return { fid, completedTaskIds: [], progress: 0, qualified: false, status: "pending", qualifiedAt: null };
  }
}

export async function claimWhitelistSpot(params: {
  fid: number;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  completedTaskIds: string[];
}): Promise<{ success: boolean; message: string }> {
  await ensureWhitelistTable();
  try {
    const totalPoints = WHITELIST_TASKS.reduce((sum, t) => sum + t.points, 0);
    const earnedPoints = WHITELIST_TASKS
      .filter((t) => params.completedTaskIds.includes(t.id))
      .reduce((sum, t) => sum + t.points, 0);

    if (earnedPoints < totalPoints) {
      return { success: false, message: "Complete all campaign tasks first" };
    }

    await db
      .insert(nftWhitelist)
      .values({
        fid: params.fid,
        username: params.username,
        displayName: params.displayName,
        avatarUrl: params.avatarUrl ?? null,
        completedTasks: JSON.stringify(params.completedTaskIds),
        qualifiedAt: new Date(),
        status: "confirmed",
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: nftWhitelist.fid,
        set: {
          completedTasks: JSON.stringify(params.completedTaskIds),
          qualifiedAt: new Date(),
          status: "confirmed",
          updatedAt: new Date(),
        },
      });

    return { success: true, message: "You're whitelisted for the OG NFT mint!" };
  } catch (e) {
    console.error("whitelist-claim error:", e);
    return { success: false, message: "Something went wrong, try again" };
  }
}

export async function getWhitelistEntries(limit = 200) {
  await ensureWhitelistTable();
  try {
    return await db
      .select()
      .from(nftWhitelist)
      .orderBy(desc(nftWhitelist.qualifiedAt))
      .limit(limit);
  } catch { return []; }
}

export async function updateWhitelistStatus(fid: number, status: "pending" | "confirmed" | "minted") {
  await ensureWhitelistTable();
  await db
    .update(nftWhitelist)
    .set({ status, updatedAt: new Date() })
    .where(eq(nftWhitelist.fid, fid));
}
