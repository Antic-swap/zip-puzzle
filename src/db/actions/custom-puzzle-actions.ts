"use server";

import { db } from "@/neynar-db-sdk/db";
import { customPuzzles } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import type { DotCell } from "@/features/app/types";

export interface CustomPuzzle {
  id: string;
  name: string;
  gridSize: number;
  dots: DotCell[];
  isActive: boolean;
  publishedAt: Date;
  createdAt: Date;
}

async function ensureTable() {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS custom_puzzles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        grid_size INTEGER NOT NULL DEFAULT 7,
        dots_json TEXT NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT false,
        published_at TIMESTAMP NOT NULL DEFAULT NOW(),
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
  } catch { /* already exists */ }
}

function toCustomPuzzle(row: typeof customPuzzles.$inferSelect): CustomPuzzle {
  return {
    id: row.id,
    name: row.name,
    gridSize: row.gridSize,
    dots: JSON.parse(row.dotsJson) as DotCell[],
    isActive: row.isActive,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
  };
}

/** Get the currently active puzzle (null if none published yet) */
export async function getActivePuzzle(): Promise<CustomPuzzle | null> {
  await ensureTable();
  try {
    const rows = await db
      .select()
      .from(customPuzzles)
      .where(eq(customPuzzles.isActive, true))
      .orderBy(desc(customPuzzles.publishedAt))
      .limit(1);
    return rows[0] ? toCustomPuzzle(rows[0]) : null;
  } catch {
    return null;
  }
}

/** Publish a new puzzle — deactivates all others, sets this one as active */
export async function publishPuzzle(params: {
  name: string;
  gridSize: number;
  dots: DotCell[];
}): Promise<{ success: boolean; id?: string; error?: string }> {
  await ensureTable();
  try {
    // Deactivate all existing active puzzles
    await db
      .update(customPuzzles)
      .set({ isActive: false })
      .where(eq(customPuzzles.isActive, true));

    // Insert the new one as active
    const rows = await db
      .insert(customPuzzles)
      .values({
        name: params.name,
        gridSize: params.gridSize,
        dotsJson: JSON.stringify(params.dots),
        isActive: true,
        publishedAt: new Date(),
      })
      .returning({ id: customPuzzles.id });

    return { success: true, id: rows[0]?.id };
  } catch (e) {
    console.error("publishPuzzle error:", e);
    return { success: false, error: "Failed to publish puzzle" };
  }
}

/** Restore a past puzzle as the active one */
export async function restorePuzzle(id: string): Promise<{ success: boolean }> {
  await ensureTable();
  try {
    await db
      .update(customPuzzles)
      .set({ isActive: false })
      .where(eq(customPuzzles.isActive, true));

    await db
      .update(customPuzzles)
      .set({ isActive: true, publishedAt: new Date() })
      .where(eq(customPuzzles.id, id));

    return { success: true };
  } catch {
    return { success: false };
  }
}

/** Get the last N published puzzles (including active) */
export async function getPuzzleHistory(limit = 20): Promise<CustomPuzzle[]> {
  await ensureTable();
  try {
    const rows = await db
      .select()
      .from(customPuzzles)
      .orderBy(desc(customPuzzles.publishedAt))
      .limit(limit);
    return rows.map(toCustomPuzzle);
  } catch {
    return [];
  }
}

/** Delete a puzzle from history */
export async function deletePuzzle(id: string): Promise<{ success: boolean }> {
  await ensureTable();
  try {
    await db.delete(customPuzzles).where(eq(customPuzzles.id, id));
    return { success: true };
  } catch {
    return { success: false };
  }
}
